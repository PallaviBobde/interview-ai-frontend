import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "@/lib/supabase";
import {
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
      .select("id, status, start_time")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .eq("job_application_id", job_application_id)
      .maybeSingle();

    if (!attempt) {
      return jsonError("Interview attempt not found", 404);
    }

    const { data: interview } = await supabase
      .from("job_interview")
      .select("time_limit_min, total_questions")
      .eq("id", job_interview_id)
      .single();

    if (!interview) {
      return jsonError("Interview config not found", 404);
    }

    let startTime = attempt.start_time;
    let repairedStartTime = false;

    if (!startTime && ["started", "in_progress"].includes(attempt.status)) {
      startTime = new Date().toISOString();
      repairedStartTime = true;
      await supabase
        .from("interview_attempt")
        .update({
          start_time: startTime,
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
    }

    const { data: counts } = await supabase
      .from("interview_message")
      .select("role")
      .eq("interview_attempt_id", attempt.id);

    const aiCount = counts?.filter((m) => m.role === "ai").length || 0;
    const candidateCount = counts?.filter((m) => m.role === "candidate").length || 0;
    const mainAiCount = Math.min(aiCount, candidateCount + 1);

    const limitMs = (interview.time_limit_min || 15) * 60 * 1000;
    const expiresAt = startTime
      ? new Date(new Date(startTime).getTime() + limitMs).toISOString()
      : null;
    const isExpired = expiresAt ? Date.now() > new Date(expiresAt).getTime() : false;

    let status = attempt.status;
    if (isExpired && ["started", "in_progress"].includes(status)) {
      status = "completed";
      await supabase
        .from("interview_attempt")
        .update({
          status: "completed",
          end_time: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
    }

    const questionTarget = Math.max(1, Number(interview.total_questions || 1));
    const questionLimitReached =
      mainAiCount >= questionTarget && candidateCount >= mainAiCount;
    const shouldComplete = status === "completed" || isExpired || questionLimitReached;

    return jsonOk({
      attempt_id: attempt.id,
      status,
      start_time: startTime,
      repaired_start_time: repairedStartTime,
      is_expired: isExpired,
      expires_at: expiresAt,
      ai_count: aiCount,
      main_ai_count: mainAiCount,
      candidate_count: candidateCount,
      total_questions: questionTarget,
      time_limit_min: Number(interview.time_limit_min || 15),
      question_limit_reached: questionLimitReached,
      should_complete: shouldComplete,
    });
  } catch (err: any) {
    return jsonError("Internal server error", 500, err.message);
  }
}
