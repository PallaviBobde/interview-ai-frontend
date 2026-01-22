/**
 * POST /api/interview/start-or-resume
 * 
 * Starts a new interview or resumes an existing one
 * 
 * Request Body:
 * - candidate_id: ID of the candidate taking the interview
 * - job_interview_id: ID of the job interview configuration
 * - job_application_id: ID of the job application
 * 
 * Headers:
 * - Authorization: Bearer <supabase_jwt_token>
 * 
 * Returns:
 * - 200 (resume): { resumed: true, messages: <message_history> }
 * - 200 (new): { resumed: false, question: <first_question> }
 * - 401: { error: "Unauthorized" }
 * - 403: { error: "Forbidden" }
 * - 404: { error: "Interview not found" }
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

        const { candidate_id, job_interview_id, job_application_id } =
            await request.json();

        // Input validation
        const validationError = validateRequestInput(
            { candidate_id, job_interview_id, job_application_id },
            ["candidate_id", "job_interview_id", "job_application_id"]
        );
        if (validationError) {
            return NextResponse.json({ error: validationError }, { status: 400 });
        }

        // VERIFY OWNERSHIP
        if (user.id !== candidate_id) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // CREATE REQUEST-SCOPED CLIENT WITH JWT (for RLS)
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        const supabase = createSupabaseClientWithAuth(token);

        const { data: interview } = await supabase
            .from("job_interview")
            .select("*")
            .eq("id", job_interview_id)
            .single();

        if (!interview) {
            return NextResponse.json(
                { error: "Interview not found" },
                { status: 404 }
            );
        }

        // Check if attempt already exists
        const { data: existingAttempt } = await supabase
            .from("interview_attempt")
            .select("id, status")
            .eq("candidate_id", candidate_id)
            .eq("job_interview_id", job_interview_id)
            .eq("job_application_id", job_application_id)
            .maybeSingle();

        let attempt;
        if (existingAttempt) {
            // PRESERVE EXISTING STATUS - don't overwrite completed/pending_evaluation
            attempt = existingAttempt;
        } else {
            // Create new attempt
            const { data: newAttempt } = await supabase
                .from("interview_attempt")
                .insert({
                    candidate_id,
                    job_interview_id,
                    job_application_id,
                    status: "started",
                    started_at: new Date(),
                })
                .select()
                .single();
            attempt = newAttempt;
        }

        // DB-FIRST GUARD: Check if first question already exists
        const { data: existingFirstMessage } = await supabase
            .from("interview_message")
            .select("id")
            .eq("interview_attempt_id", attempt.id)
            .eq("sequence_no", 1)
            .maybeSingle();

        if (existingFirstMessage) {
            // Resume flow - question already generated
            const { data: history } = await supabase
                .from("interview_message")
                .select("*")
                .eq("interview_attempt_id", attempt.id)
                .order("sequence_no");

            return NextResponse.json({ resumed: true, messages: history });
        }

        // Generate first question with OpenAI
        let question;
        let retryCount = 0;
        const maxRetries = 1;
        let model = "gpt-4.1-mini";

        while (retryCount <= maxRetries) {
            try {
                const systemPrompt = buildSystemPrompt(interview, 1);

                const completion = await openai.responses.create({
                    model,
                    input: [
                        {
                            role: "user",
                            content: systemPrompt
                        }
                    ],
                }, {
                    signal: AbortSignal.timeout(15000),
                });

                question = completion.output_text;
                validateOpenAIResponse({ output_text: question });
                break;
            } catch (err) {
                retryCount++;
                if (retryCount > maxRetries) {
                    throw new Error(`OpenAI failed after ${maxRetries + 1} attempts: ${err.message}`);
                }
                model = "gpt-4.1-nano";
            }
        }

        // TRANSACTIONAL INSERT using SQL function
        // This runs advisory lock + insert in SAME transaction
        const { data: result, error: insertError } = await supabase
            .rpc('insert_first_interview_message_safe', {
                p_attempt_id: attempt.id,
                p_content: question
            });

        if (insertError) {
            throw insertError;
        }

        // Check if message already existed (race condition)
        if (result && result.length > 0 && result[0].already_exists) {
            const { data: history } = await supabase
                .from("interview_message")
                .select("*")
                .eq("interview_attempt_id", attempt.id)
                .order("sequence_no");

            return NextResponse.json({ resumed: true, messages: history });
        }

        return NextResponse.json({
            resumed: false,
            question,
        });
    } catch (err) {
        console.error("Start/resume error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
