import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import openai from "../../../../lib/openai";
import {
  safeJsonParse,
  getAuthenticatedUser,
  validateRequestInput,
  validateOpenAIResponse,
  validateEvaluationSchema,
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
          job_application_id: z.union([z.string().min(1), z.number()]),
          force_end: z.boolean().optional(),
        })
        .passthrough(),
    );

    if (body.success === false) {
      return jsonError(
        "Invalid request",
        400,
        JSON.stringify(body.error.flatten()),
      );
    }

    const {
      candidate_id,
      job_interview_id,
      job_application_id,
      force_end = false,
    } = body.data;
    const candidateId = String(candidate_id);
    const jobInterviewId = Number(job_interview_id);
    const jobApplicationId = Number(job_application_id);

    if (
      !candidateId ||
      !Number.isFinite(jobInterviewId) ||
      !Number.isFinite(jobApplicationId)
    ) {
      return jsonError("Invalid request identifiers", 400);
    }

    // Input validation
    const validationError = validateRequestInput(
      { candidate_id: candidateId, job_interview_id: jobInterviewId, job_application_id: jobApplicationId },
      ["candidate_id", "job_interview_id", "job_application_id"],
    );
    if (validationError) {
      return jsonError(validationError, 400);
    }

    // VERIFY OWNERSHIP
    if (user.id !== candidateId) {
      return jsonError("Forbidden", 403);
    }

    // CREATE REQUEST-SCOPED CLIENT WITH JWT (for RLS)
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    const { data: attempt, error } = await supabase
      .from("interview_attempt")
      .select("id, status, candidate_id")
      .eq("candidate_id", candidateId)
      .eq("job_interview_id", jobInterviewId)
      .eq("job_application_id", jobApplicationId)
      .maybeSingle();

    if (error || !attempt) {
      return jsonError("Interview attempt not found", 404);
    }

    // Verify ownership (defense in depth)
    if (attempt.candidate_id !== candidateId) {
      return jsonError("Forbidden", 403);
    }

    // 🔒 HARD STATE GUARD (prevents invalid ending states)
    const isActiveAttempt =
      attempt.status === "started" || attempt.status === "in_progress";
    if (!isActiveAttempt) {
      return jsonError("Interview not in a valid state to end", 400);
    }

    // 🔒 BLOCK ZERO-ANSWER INTERVIEWS
    const { data: answers } = await supabase
      .from("interview_message")
      .select("id")
      .eq("interview_attempt_id", attempt.id)
      .eq("role", "candidate");

    if ((!answers || answers.length === 0) && !force_end) {
      return jsonError("Interview has no answers", 400);
    }

    if (!answers || answers.length === 0) {
      const { error: completeError } = await supabase
        .from("interview_attempt")
        .update({
          status: "completed",
          end_time: new Date(),
          updated_at: new Date(),
        })
        .eq("id", attempt.id);

      if (completeError) {
        throw completeError;
      }

      return jsonOk({
        success: true,
        ended_without_answers: true,
      });
    }

    // EVALUATION IDEMPOTENCY
    const { data: existingEval } = await supabase
      .from("interview_evaluation")
      .select("*")
      .eq("interview_attempt_id", attempt.id)
      .maybeSingle();

    if (existingEval) {
      return jsonOk({
        success: true,
        evaluation: existingEval,
      });
    }

    const { data: transcript } = await supabase
      .from("interview_message")
      .select("role, content")
      .eq("interview_attempt_id", attempt.id)
      .order("sequence_no");

    if (!transcript || transcript.length === 0) {
      return jsonError(
        "Transcript is empty. Cannot evaluate interview without transcript",
        400,
      );
    }

    // OpenAI API with proper input format
    let evaluationText;
    let retryCount = 0;
    const maxRetries = 1;
    let model = "gpt-4o-mini";

    const systemPrompt = `You are an interview evaluator.
You MUST return ONLY valid JSON.
NO explanations. NO markdown. NO text outside JSON.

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
}`;

    const MAX_TRANSCRIPT_CHARS = 12000;
    let transcriptText = "";
    let currentChars = 0;
    for (let i = transcript.length - 1; i >= 0; i -= 1) {
      const line = `${transcript[i].role}: ${transcript[i].content}`;
      const nextLen = line.length + (transcriptText ? 2 : 0);
      if (currentChars + nextLen > MAX_TRANSCRIPT_CHARS) {
        break;
      }
      transcriptText = transcriptText ? `${line}\n\n${transcriptText}` : line;
      currentChars += nextLen;
    }

    while (retryCount <= maxRetries) {
      try {
        const completion = await openai.chat.completions.create(
          {
            model,
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: `Evaluate this interview transcript:\n\n${transcriptText}`,
              },
            ],
            max_tokens: 1200,
          },
          {
            signal: AbortSignal.timeout(20000),
          },
        );

        evaluationText = completion.choices[0].message.content;
        validateOpenAIResponse({ output_text: evaluationText });
        break;
      } catch (err) {
        retryCount++;
        if (retryCount > maxRetries) {
          throw new Error(`Evaluation failed: ${err.message}`);
        }
        model = "gpt-4o-mini";
      }
    }

    // HARDENED JSON PARSING with retry & COMPLETE schema validation
    let result;
    try {
      result = safeJsonParse(evaluationText, "evaluation");
      validateEvaluationSchema(result);
    } catch (parseError) {
      // Retry once with stricter prompt
      try {
        const retryPrompt = `PREVIOUS ATTEMPT FAILED. Return ONLY valid JSON. No extra text.\n\nEvaluate this interview transcript:\n\n${transcriptText}`;

        const retryCompletion = await openai.chat.completions.create(
          {
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: retryPrompt,
              },
            ],
            max_tokens: 1200,
          },
          {
            signal: AbortSignal.timeout(20000),
          },
        );

        const retryText = retryCompletion.choices[0].message.content;
        validateOpenAIResponse({ output_text: retryText });
        result = safeJsonParse(retryText, "evaluation retry");
        validateEvaluationSchema(result);
      } catch (retryError) {
        throw new Error(
          `Evaluation parsing failed after retry: ${retryError.message}`,
        );
      }
    }

    const rawDecision =
      typeof result.ai_decision === "string"
        ? result.ai_decision.toLowerCase().trim()
        : null;
    const normalizedDecision =
      rawDecision === "hire" || rawDecision === "hold" || rawDecision === "reject"
        ? rawDecision
        : null;

    const normalized = {
      score: Math.round(result.score),
      recommendation: result.recommendation,
      strengths: result.strengths,
      weaknesses: result.weaknesses,
      communication_notes: result.communication_notes ?? null,
      technical_notes: result.technical_notes ?? null,
      final_summary: result.final_summary,
      hire_confidence: result.hire_confidence ?? null,
      ai_decision: normalizedDecision,
    };

    await supabase
      .from("interview_attempt")
      .update({
        status: "completed",
        end_time: new Date(),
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
        { onConflict: "interview_attempt_id" },
      );

    if (evalError) {
      console.error("Evaluation insert error:", evalError);
    }

    return jsonOk({ success: true, evaluation: normalized });
  } catch (err) {
    console.error("End interview error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}
