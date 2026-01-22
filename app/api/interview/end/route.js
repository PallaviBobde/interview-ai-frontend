/**
 * POST /api/interview/end
 * 
 * Ends an interview and generates an AI evaluation
 * 
 * Request Body:
 * - candidate_id: ID of the candidate
 * - job_interview_id: ID of the job interview
 * 
 * Returns:
 * - 200: { success: true, evaluation: <evaluation_object> }
 * - 400: { error: "Interview already completed" } or { error: "Transcript is empty..." }
 * - 404: { error: "Interview attempt not found" }
 * - 500: { error: <error_message> }
 */

import { NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabaseClient";
import openai from "../../../../lib/openai";
import { safeJsonParse } from "../../../../lib/interview-helpers";

export async function POST(request) {
    try {
        const { candidate_id, job_interview_id } = await request.json();

        const { data: attempt, error } = await supabase
            .from("interview_attempt")
            .select("id, status")
            .eq("candidate_id", candidate_id)
            .eq("job_interview_id", job_interview_id)
            .single();

        if (error || !attempt) {
            return NextResponse.json(
                { error: "Interview attempt not found" },
                { status: 404 }
            );
        }

        if (attempt.status === "completed") {
            return NextResponse.json(
                { error: "Interview already completed" },
                { status: 400 }
            );
        }

        const { data: transcript } = await supabase
            .from("interview_message")
            .select("role, content")
            .eq("interview_attempt_id", attempt.id)
            .order("sequence_no");

        if (!transcript || transcript.length === 0) {
            return NextResponse.json(
                {
                    error:
                        "Transcript is empty. Cannot evaluate interview without transcript",
                },
                { status: 400 }
            );
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                {
                    role: "system",
                    content: `
You are an interview evaluator.
You MUST return ONLY valid JSON.
NO explanations.
NO markdown.
NO text outside JSON.

  JSON schema:
{
  "score": integer (1-10),
  "recommendation": string,
  "strengths": string,
  "weaknesses": string,
  "communication_notes": string,
  "technical_notes": string,
  "final_summary": string,
  "hire_confidence": number (0-100),
  "ai_decision": string ("hire" | "hold" | "reject")
}
      `,
                },
                {
                    role: "user",
                    content: JSON.stringify(transcript),
                },
            ],
        });

        const result = safeJsonParse(completion.choices[0].message.content);

        const normalized = {
            score: Math.round(result.score),
            recommendation: result.recommendation,
            strengths: result.strengths,
            weaknesses: result.weaknesses,
            communication_notes: result.communication_notes ?? null,
            technical_notes: result.technical_notes ?? null,
            final_summary: result.final_summary,
            hire_confidence: result.hire_confidence ?? null,
            ai_decision: result.ai_decision ?? null,
        };

        await supabase
            .from("interview_attempt")
            .update({
                status: "completed",
                ended_at: new Date(),
                overall_score: normalized.score,
                updated_at: new Date(),
            })
            .eq("id", attempt.id);

        const { error: evalError } = await supabase
            .from("interview_evaluation")
            .upsert(
                {
                    interview_attempt_id: attempt.id,
                    ...normalized,
                },
                { onConflict: "interview_attempt_id" }
            );

        if (evalError) {
            console.error("Evaluation insert error:", evalError);
        }

        return NextResponse.json({ success: true, evaluation: normalized });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
