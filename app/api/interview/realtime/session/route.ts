import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "@/lib/supabase";
import {
  buildStrictInterviewerPrompt,
  getAuthenticatedUser,
  validateRequestInput,
} from "@/lib/interview-helpers";

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const body = await parseBody(
      request,
      z
        .object({
          candidate_id: z.string().min(1),
          job_interview_id: z.coerce.number().int().positive(),
          job_application_id: z.coerce.number().int().positive(),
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

    const { candidate_id, job_interview_id, job_application_id } = body.data;

    const validationError = validateRequestInput(
      { candidate_id, job_interview_id, job_application_id },
      ["candidate_id", "job_interview_id", "job_application_id"],
    );
    if (validationError) {
      return jsonError(validationError, 400);
    }

    if (user.id !== candidate_id) {
      return jsonError("Forbidden", 403);
    }

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    const { data: attempt } = await supabase
      .from("interview_attempt")
      .select("id, status")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .eq("job_application_id", job_application_id)
      .maybeSingle();

    if (!attempt) {
      return jsonError("Interview attempt not found", 404);
    }

    if (!["started", "in_progress"].includes(attempt.status)) {
      return jsonError("Interview is not active", 400);
    }

    const { data: interview } = await supabase
      .from("job_interview")
      .select(
        `
          id,
          title,
          interview_type,
          difficulty_level,
          total_questions,
          job_posting (
            title,
            description,
            skills_required
          )
        `,
      )
      .eq("id", job_interview_id)
      .single();

    if (!interview) {
      return jsonError("Interview config not found", 404);
    }

    const posting: any = interview.job_posting || {};

    const instructions = buildStrictInterviewerPrompt({
      interviewTitle: interview.title,
      interviewType: interview.interview_type,
      difficulty: interview.difficulty_level,
      jobTitle: posting.title,
      description: posting.description,
      skillsRequired: posting.skills_required,
      totalQuestions: interview.total_questions,
      currentQuestion: 1,
    });

    const sessionPayload = {
      model: "gpt-4o-realtime-preview-2025-06-03",
      voice: "alloy",
      modalities: ["text", "audio"],
      input_audio_transcription: {
        model: "gpt-4o-mini-transcribe",
      },
      turn_detection: {
        type: "server_vad",
        silence_duration_ms: 220,
        create_response: false,
      },
      instructions,
    };

    let session: any = null;
    let lastErrorText = "";
    for (let i = 0; i < 3; i += 1) {
      try {
        const res = await fetch("https://api.openai.com/v1/realtime/sessions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify(sessionPayload),
        });

        if (res.ok) {
          session = await res.json();
          break;
        }
        lastErrorText = await res.text();
      } catch (err: any) {
        lastErrorText = err?.message || "Network error";
      }

      if (i < 2) {
        await new Promise((resolve) => setTimeout(resolve, 180 * (i + 1)));
      }
    }

    if (!session) {
      return jsonError(
        "Failed to create realtime session",
        500,
        lastErrorText || "Retry attempts exhausted",
      );
    }

    return jsonOk({
      client_secret: session.client_secret,
      session_id: session.id,
      instructions,
    });
  } catch (err: any) {
    return jsonError("Internal server error", 500, err.message);
  }
}
