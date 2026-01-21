import { NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabaseClient";

export async function POST(req: Request) {
  const { credits } = await req.json();

  if (!credits || credits <= 0) {
    return NextResponse.json(
      { error: "Invalid credits" }, 
      { status: 400 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Fetch recruiter profile
  const { data: recruiter, error: recruiterError } = await supabase
    .from("recruiter_profile")
    .select("id, credits_balance, total_credits_added")
    .eq("user_id", user.id)
    .single();

  if (recruiterError || !recruiter) {
    return NextResponse.json(
      { error: "Recruiter profile not found" },
      { status: 404 }
    );
  }

  const { error: updateError } = await supabase
    .from("recruiter_profile")
    .update({
      credits_balance: recruiter.credits_balance + credits,
      total_credits_added: recruiter.total_credits_added + credits,
    })
    .eq("id", recruiter.id);

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to add credits" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    added: credits,
    newBalance: recruiter.credits_balance + credits,
  });
}
