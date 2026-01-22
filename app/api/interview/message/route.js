/**
 * POST /api/interview/message
 * 
 * Continues an interview by sending the candidate's answer and receiving the AI's next question
 * 
 * Request Body:
 * - candidate_id: ID of the candidate
 * - job_interview_id: ID of the job interview
 * - message: Candidate's answer (max 2000 characters)
 * 
 * Headers:
 * - Authorization: Bearer <supabase_jwt_token>
 * 
 * Returns:
 * - 200: { reply: <ai_response> } or { reply: <conclusion_message>, completed: true }
 * - 400: { error: "Invalid message" } or { error: "Interview already completed" }
 * - 401: { error: "Unauthorized" }
 * - 403: { error: "Forbidden" }
 * - 404: { error: "Interview not started" }
 * - 500: { error: <error_message> }
 */

import { NextResponse } from "next/server";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import openai from "../../../../lib/openai";
import {
    buildSystemPrompt,
    getAuthenticatedUser,
    validateRequestInput,
    validateOpenAIResponse
} from "../../../../lib/interview-helpers";

export async function POST(request) {
    try {
        // ENFORCE REAL AUTHENTICATION
        const user = await getAuthenticatedUser(request);
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { candidate_id, job_interview_id, message } = await request.json();

        // Enhanced input validation
        const validationError = validateRequestInput(
            { candidate_id, job_interview_id, message },
            ["candidate_id", "job_interview_id", "message"]
        );
        if (validationError) {
            return NextResponse.json({ error: validationError }, { status: 400 });
        }

        if (message.length > 2000) {
            return NextResponse.json(
                { error: "Message too long (max 2000 chars)" },
                { status: 400 }
            );
        }

        // VERIFY OWNERSHIP
        if (user.id !== candidate_id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // CREATE REQUEST-SCOPED CLIENT WITH JWT (for RLS)
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        const supabase = createSupabaseClientWithAuth(token);

        const { data: attempt } = await supabase
            .from("interview_attempt")
            .select("id, status, candidate_id")
            .eq("candidate_id", candidate_id)
            .eq("job_interview_id", job_interview_id)
            .single();

        if (!attempt) {
            return NextResponse.json(
                { error: "Interview not started" },
                { status: 404 }
            );
        }

        // Verify ownership (defense in depth)
        if (attempt.candidate_id !== candidate_id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        if (attempt.status === "completed") {
            return NextResponse.json(
                { error: "Interview already completed" },
                { status: 400 }
            );
        }

        const { data: interview } = await supabase
            .from("job_interview")
            .select("ai_persona, interview_type, difficulty_level, total_questions")
            .eq("id", job_interview_id)
            .single();

        const { data: history } = await supabase
            .from("interview_message")
            .select("*")
            .eq("interview_attempt_id", attempt.id)
            .order("sequence_no");

        // MESSAGE IDEMPOTENCY CHECK
        const lastCandidateMessage = history
            .filter(m => m.role === "candidate")
            .pop();

        if (lastCandidateMessage && lastCandidateMessage.content === message) {
            const nextSeq = lastCandidateMessage.sequence_no + 1;
            const existingReply = history.find(m => m.sequence_no === nextSeq && m.role === "ai");

            if (existingReply) {
                return NextResponse.json({ reply: existingReply.content });
            }
        }

        const aiCount = history.filter((m) => m.role === "ai").length;

        if (aiCount >= interview.total_questions) {
            await supabase
                .from("interview_attempt")
                .update({ status: "pending_evaluation" })
                .eq("id", attempt.id);

            return NextResponse.json({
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

        conversationMessages.push({ role: "user", content: message });

        // Build input text for OpenAI
        const systemPrompt = buildSystemPrompt(interview, aiCount + 1);
        const conversationText = conversationMessages
            .map(m => `${m.role}: ${m.content}`)
            .join("\n\n");
        const fullPrompt = `${systemPrompt}\n\n${conversationText}`;

        // OpenAI API with proper input format
        let reply;
        let retryCount = 0;
        const maxRetries = 1;
        let model = "gpt-4.1-mini";

        while (retryCount <= maxRetries) {
            try {
                const completion = await openai.responses.create({
                    model,
                    input: [
                        {
                            role: "user",
                            content: fullPrompt
                        }
                    ],
                }, {
                    signal: AbortSignal.timeout(15000),
                });

                reply = completion.output_text;
                validateOpenAIResponse({ output_text: reply });
                break;
            } catch (err) {
                retryCount++;
                if (retryCount > maxRetries) {
                    throw new Error(`OpenAI failed: ${err.message}`);
                }
                model = "gpt-4.1-nano";
            }
        }

        // TRANSACTIONAL INSERT using SQL function
        // This runs advisory lock + insert in SAME transaction
        const { error: insertError } = await supabase
            .rpc('insert_interview_messages_safe', {
                p_attempt_id: attempt.id,
                p_candidate_message: message,
                p_ai_message: reply
            });

        if (insertError) {
            // If duplicate key error, refetch and return existing reply
            if (insertError.code === "23505") {
                const { data: latestHistory } = await supabase
                    .from("interview_message")
                    .select("*")
                    .eq("interview_attempt_id", attempt.id)
                    .order("sequence_no", { ascending: false })
                    .limit(1);

                if (latestHistory && latestHistory.length > 0 && latestHistory[0].role === "ai") {
                    return NextResponse.json({ reply: latestHistory[0].content });
                }
            }
            throw insertError;
        }

        return NextResponse.json({ reply });
    } catch (err) {
        console.error("Message error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
