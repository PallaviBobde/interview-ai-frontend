import { NextResponse } from "next/server";
import { createSupabaseClientWithAuth } from "@/lib/supabase";

const ALLOWED_PLANS = {
  starter: 10,
  pro: 30,
};

const MIN_CUSTOM_CREDITS = 35;

export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const token = authHeader.replace("Bearer ", "");

  const supabase = createSupabaseClientWithAuth(token);

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { credits, planType } = await req.json();

  // plan validation
  if (planType === "custom") {
    if (credits < MIN_CUSTOM_CREDITS) {
      return NextResponse.json(
        { error: "Custom plan requires minimum 35 credits" },
        { status: 400 }
      );
    }
  } else {
    if (ALLOWED_PLANS[planType] !== credits) {
      return NextResponse.json(
        { error: "Invalid plan credits" },
        { status: 400 }
      );
    }
  }

  const { error } = await supabase.rpc("add_recruiter_credits", {
    p_credits: credits,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
