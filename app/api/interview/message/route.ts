import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import openai from "../../../../lib/openai";
import {
    buildSystemPrompt,
    getAuthenticatedUser,
    validateRequestInput,
    validateOpenAIResponse
} from "../../../../lib/interview-helpers";

export async function POST(request: Request) {
    try {
        // ENFORCE REAL AUTHENTICATION
        const user = await getAuthenticatedUser(request);
        if (!user) {
            return jsonError("Unauthorized", 401);
        }

        const body = await parseBody(
            request,
            z
                .object({
                    candidate_id: z.union([z.string().min(1), z.number()]),
                    job_interview_id: z.union([z.string().min(1), z.number()]),
                    message: z.string(),
                })
                .passthrough(),
        );

        if (!body.success) {
            return jsonError(
                "Invalid request",
                400,
                JSON.stringify(body.error.flatten()),
            );
        }

        const { candidate_id, job_interview_id, message } = body.data;

        // Enhanced input validation
        const validationError = validateRequestInput(
            { candidate_id, job_interview_id, message },
            ["candidate_id", "job_interview_id", "message"]
        );
        if (validationError) {
            return jsonError(validationError, 400);
        }

        if (message.length > 2000) {
            return jsonError("Message too long (max 2000 chars)", 400);
        }

        // VERIFY OWNERSHIP
        if (user.id !== candidate_id) {
            return jsonError("Forbidden", 403);
        }

        // CREATE REQUEST-SCOPED CLIENT WITH JWT (for RLS)
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        const supabase = createSupabaseClientWithAuth(token);

        const { data: attempt } = await supabase
            .from("interview_attempt")
            .select("id, status, candidate_id")
            .eq("candidate_id", candidate_id)
            .eq("job_interview_id", job_interview_id)
            .maybeSingle();

        if (!attempt) {
            return jsonError("Interview not started", 404);
        }

        // Verify ownership (defense in depth)
        if (attempt.candidate_id !== candidate_id) {
            return jsonError("Forbidden", 403);
        }

        // 🔒 HARD STATE GUARD
        if (attempt.status !== "started") {
            return jsonError("Interview not active", 400);
        }

        const { data: interview } = await supabase
            .from("job_interview")
            .select("ai_persona, interview_type, difficulty_level, total_questions")
            .eq("id", job_interview_id)
            .single();

        if (!interview) {
            return jsonError("Interview not found", 404);
        }

        const { data: historyDesc } = await supabase
            .from("interview_message")
            .select("id, role, content, sequence_no")
            .eq("interview_attempt_id", attempt.id)
            .order("sequence_no", { ascending: false })
            .limit(12);

        const history = (historyDesc || []).reverse();

        const { count: answeredCount } = await supabase
            .from("interview_message")
            .select("id", { count: "exact", head: true })
            .eq("interview_attempt_id", attempt.id)
            .eq("role", "candidate");

        // MESSAGE IDEMPOTENCY CHECK
        const lastCandidateMessage = history
            .filter(m => m.role === "candidate")
            .pop();

        if (lastCandidateMessage && lastCandidateMessage.content === message) {
            const nextSeq = lastCandidateMessage.sequence_no + 1;
            const existingReply = history.find(
                m => m.sequence_no === nextSeq && m.role === "ai"
            );

            if (existingReply) {
                return jsonOk({ reply: existingReply.content });
            }
        }

        // ✅ CRITICAL FIX: count candidate answers, not AI messages
        const totalAnswered = answeredCount ?? 0;

        if (totalAnswered >= interview.total_questions) {
            return jsonOk({
                reply: "Thank you. This concludes the interview.",
                completed: true,
            });
        }

        // FIXED HISTORY BOUNDING: Preserve message pairs
        const boundedHistory = history.slice(-12);

        // Build conversation for OpenAI
        const conversationMessages = boundedHistory.map((m) => ({
            role: m.role === "candidate" ? "user" : "assistant",
            content: m.content,
        }));

        // Add current user message
        conversationMessages.push({ role: "user", content: message });

        const systemPrompt = buildSystemPrompt(interview, totalAnswered + 1);

        // OpenAI API with proper input format
        let reply;
        let retryCount = 0;
        const maxRetries = 1;
        let model = "gpt-4o-mini";

        while (retryCount <= maxRetries) {
            try {
                const completion = await openai.chat.completions.create({
                    model,
                    messages: [
                        { role: "system", content: systemPrompt },
                        ...conversationMessages
                    ],
                    max_tokens: 350,
                }, {
                    signal: AbortSignal.timeout(15000),
                });

                reply = completion.choices[0].message.content;
                validateOpenAIResponse({ output_text: reply });
                break;
            } catch (err) {
                retryCount++;
                if (retryCount > maxRetries) {
                    throw new Error(`OpenAI failed: ${err.message}`);
                }
                model = "gpt-3.5-turbo";
            }
        }

        // TRANSACTIONAL INSERT using SQL function
        const { error: insertError } = await supabase
            .rpc('insert_interview_messages_safe', {
                p_attempt_id: attempt.id,
                p_candidate_message: message,
                p_ai_message: reply
            });

        if (insertError) {
            if (insertError.code === "23505") {
                const { data: latestHistory } = await supabase
                    .from("interview_message")
                    .select("id, role, content, sequence_no")
                    .eq("interview_attempt_id", attempt.id)
                    .order("sequence_no", { ascending: false })
                    .limit(1);

                if (
                    latestHistory &&
                    latestHistory.length > 0 &&
                    latestHistory[0].role === "ai"
                ) {
                    return jsonOk({ reply: latestHistory[0].content });
                }
            }
            throw insertError;
        }

        return jsonOk({ reply });
    } catch (err) {
        console.error("Message error:", err);
        return jsonError("Internal server error", 500, err.message);
    }
}
