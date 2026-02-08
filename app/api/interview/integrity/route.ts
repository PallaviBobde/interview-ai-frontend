import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import {
  getAuthenticatedUser,
  validateRequestInput,
} from "../../../../lib/interview-helpers";

function calculateIntegrityScore({
  fullscreen_exits,
  tab_switches,
  mic_disabled_count,
  cam_disabled_count,
}: {
  fullscreen_exits: number;
  tab_switches: number;
  mic_disabled_count: number;
  cam_disabled_count: number;
}) {
  let score = 100;
  score -= fullscreen_exits * 20;
  score -= tab_switches * 10;
  score -= mic_disabled_count * 5;
  score -= cam_disabled_count * 5;
  return Math.max(score, 0);
}

export async function POST(request: Request) {
  try {
    /* ---------------- AUTH ---------------- */
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    /* ---------------- INPUT ---------------- */
    const body = await parseBody(
      request,
      z
        .object({
          candidate_id: z.union([z.string().min(1), z.number()]),
          job_interview_id: z.union([z.string().min(1), z.number()]),
          fullscreen_exits: z.coerce.number().int().min(0),
          tab_switches: z.coerce.number().int().min(0),
          mic_disabled_count: z.coerce.number().int().min(0),
          cam_disabled_count: z.coerce.number().int().min(0),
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

    const {
      candidate_id,
      job_interview_id,
      fullscreen_exits,
      tab_switches,
      mic_disabled_count,
      cam_disabled_count,
    } = body.data;

    const validationError = validateRequestInput(
      {
        candidate_id,
        job_interview_id,
        fullscreen_exits,
        tab_switches,
        mic_disabled_count,
        cam_disabled_count,
      },
      [
        "candidate_id",
        "job_interview_id",
        "fullscreen_exits",
        "tab_switches",
        "mic_disabled_count",
        "cam_disabled_count",
      ],
    );

    if (validationError) {
      return jsonError(validationError, 400);
    }

    /* ---------------- OWNERSHIP ---------------- */
    if (user.id !== candidate_id) {
      return jsonError("Forbidden", 403);
    }

    /* ---------------- SUPABASE (RLS) ---------------- */
    const token = request.headers
      .get("authorization")
      ?.replace("Bearer ", "");

    const supabase = createSupabaseClientWithAuth(token);

    /* ---------------- VERIFY ATTEMPT ---------------- */
    const { data: attempt } = await supabase
      .from("interview_attempt")
      .select("id")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .maybeSingle();

    if (!attempt) {
      return jsonError("Interview attempt not found", 404);
    }

    /* ---------------- CALCULATE SCORE ---------------- */
    const integrity_score = calculateIntegrityScore({
      fullscreen_exits,
      tab_switches,
      mic_disabled_count,
      cam_disabled_count,
    });

    /* ---------------- UPDATE ---------------- */
    const { error: updateError } = await supabase
      .from("interview_attempt")
      .update({
        fullscreen_exits,
        tab_switches,
        mic_disabled_count,
        cam_disabled_count,
        integrity_score,
        updated_at: new Date().toISOString(),
      })
      .eq("id", attempt.id);

    if (updateError) {
      throw updateError;
    }

    return jsonOk({
      success: true,
      integrity_score,
    });
  } catch (err: any) {
    console.error("Integrity update error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}
