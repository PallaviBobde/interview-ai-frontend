import { NextResponse } from "next/server";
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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    /* ---------------- INPUT ---------------- */
    const {
      candidate_id,
      job_interview_id,
      fullscreen_exits,
      tab_switches,
      mic_disabled_count,
      cam_disabled_count,
    } = await request.json();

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
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    /* ---------------- OWNERSHIP ---------------- */
    if (user.id !== candidate_id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
      return NextResponse.json(
        { error: "Interview attempt not found" },
        { status: 404 },
      );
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

    return NextResponse.json({
      success: true,
      integrity_score,
    });
  } catch (err: any) {
    console.error("Integrity update error:", err);
    return NextResponse.json(
      { error: err.message || "Internal server error" },
      { status: 500 },
    );
  }
}
