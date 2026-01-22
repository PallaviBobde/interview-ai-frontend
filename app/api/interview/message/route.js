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
 * Returns:
 * - 200: { reply: <ai_response> } or { reply: <conclusion_message>, completed: true }
 * - 400: { error: "Invalid message" } or { error: "Interview already completed" }
 * - 404: { error: "Interview not started" }
 * - 500: { error: <error_message> }
 */

import { NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabaseClient";
import openai from "../../../../lib/openai";
import { buildSystemPrompt } from "../../../../lib/interview-helpers";

export async function POST(request) {
    try {
        const { candidate_id, job_interview_id, message } = await request.json();

        if (!message || message.length > 2000) {
            return NextResponse.json(
                { error: "Invalid message" },
                { status: 400 }
            );
        }

        const { data: attempt } = await supabase
            .from("interview_attempt")
            .select("id, status")
            .eq("candidate_id", candidate_id)
            .eq("job_interview_id", job_interview_id)
            .single();

        if (!attempt) {
            return NextResponse.json(
                { error: "Interview not started" },
                { status: 404 }
            );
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

        const messages = history.map((m) => ({
            role: m.role === "candidate" ? "user" : "assistant",
            content: m.content,
        }));

        messages.unshift({
            role: "system",
            content: buildSystemPrompt(interview, aiCount + 1),
        });

        messages.push({ role: "user", content: message });

        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages,
        });

        const reply = completion.choices[0].message.content;
        const seq = history.length + 1;

        await supabase.from("interview_message").insert([
            {
                interview_attempt_id: attempt.id,
                role: "candidate",
                content: message,
                sequence_no: seq,
            },
            {
                interview_attempt_id: attempt.id,
                role: "ai",
                content: reply,
                sequence_no: seq + 1,
            },
        ]);

        return NextResponse.json({ reply });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
