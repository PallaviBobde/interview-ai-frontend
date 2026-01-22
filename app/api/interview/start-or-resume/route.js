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
 * Returns:
 * - 200 (resume): { resumed: true, messages: <message_history> }
 * - 200 (new): { resumed: false, question: <first_question> }
 * - 404: { error: "Interview not found" }
 * - 500: { error: <error_message> }
 */

import { NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabaseClient";
import openai from "../../../../lib/openai";
import { buildSystemPrompt } from "../../../../lib/interview-helpers";

export async function POST(request) {
    try {
        const { candidate_id, job_interview_id, job_application_id } =
            await request.json();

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

        // Find or create attempt
        const { data: attempt } = await supabase
            .from("interview_attempt")
            .upsert(
                {
                    candidate_id,
                    job_interview_id,
                    job_application_id,
                    status: "started",
                    started_at: new Date(),
                },
                { onConflict: "candidate_id,job_interview_id" }
            )
            .select()
            .single();

        // Fetch history
        const { data: history } = await supabase
            .from("interview_message")
            .select("*")
            .eq("interview_attempt_id", attempt.id)
            .order("sequence_no");

        // Resume if already started
        if (history.length > 0) {
            return NextResponse.json({
                resumed: true,
                messages: history,
            });
        }

        // Start new interview
        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [{ role: "system", content: buildSystemPrompt(interview, 1) }],
        });

        const question = completion.choices[0].message.content;

        await supabase.from("interview_message").insert({
            interview_attempt_id: attempt.id,
            role: "ai",
            content: question,
            sequence_no: 1,
        });

        return NextResponse.json({
            resumed: false,
            question,
        });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
