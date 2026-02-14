import { NextResponse } from "next/server";
import { createSupabaseClientWithAuth } from "@/lib/supabase";
import { getAuthenticatedUser } from "@/lib/interview-helpers";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { application_id } = await req.json();
    if (!application_id) {
      return NextResponse.json(
        { error: "Missing application_id" },
        { status: 400 },
      );
    }

    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    // 🔍 Load application
    const { data: application } = await supabase
      .from("job_application")
      .select(
        `
    id,
    application_status,
    job_posting (
      id,
      created_by_recruiter_id,
      ai_interview_enabled
    )
  `,
      )
      .eq("id", application_id)
      .single();

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 },
      );
    }

    // ❌ Not recruiter’s job
    const jobPosting = application.job_posting?.[0];

    if (!jobPosting || jobPosting.created_by_recruiter_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // ❌ Already shortlisted → no-op
    if (application.application_status === "shortlisted") {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const aiEnabled = jobPosting.ai_interview_enabled;

    // 🔵 CASE 1: AI interview ENABLED → deduct credit
    if (aiEnabled) {
      // 🔍 Check credits ONLY in this case
      const { data: recruiter } = await supabase
        .from("recruiter_profile")
        .select("credits_balance")
        .eq("user_id", user.id)
        .single();

      if (!recruiter || recruiter.credits_balance < 1) {
        return NextResponse.json(
          { error: "Insufficient credits" },
          { status: 402 },
        );
      }

      // 🔒 Atomic: shortlist + deduct credit
      const { error } = await supabase.rpc(
        "shortlist_candidate_and_deduct_credit",
        {
          p_application_id: application_id,
          p_recruiter_id: user.id,
        },
      );

      if (error) {
        throw error;
      }
    }
    // 🟡 CASE 2: AI interview DISABLED → just shortlist
    else {
      const { error } = await supabase
        .from("job_application")
        .update({
          application_status: "shortlisted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", application_id);

      if (error) {
        throw error;
      }
    }

    return NextResponse.json({
      ok: true,
      credit_deducted: aiEnabled,
    });
  } catch (err: any) {
    console.error("Shortlist error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
