import { supabaseAdmin } from "@/lib/supabase";
import crypto from "crypto";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;

    // 1️⃣ Verify Razorpay signature
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment" }, { status: 400 });
    }

    // 2️⃣ Fetch payment record
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpay_order_id)
      .single();

    if (paymentError || !payment) {
      return NextResponse.json(
        { error: "Payment record not found" },
        { status: 404 }
      );
    }

    // Prevent double credit
    if (payment.status === "paid") {
      return NextResponse.json({ success: true });
    }

    // 3️⃣ Mark payment as paid
    await supabaseAdmin
      .from("payments")
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: "paid",
        paid_at: new Date(),
      })
      .eq("id", payment.id);

    // 4️⃣ Fetch recruiter profile
    const { data: recruiter, error: recruiterError } = await supabaseAdmin
      .from("recruiter_profile")
      .select("credits_balance, total_credits_added")
      .eq("user_id", payment.user_id)
      .single();

    if (recruiterError || !recruiter) {
      return NextResponse.json(
        { error: "Recruiter profile not found" },
        { status: 404 }
      );
    }

    // 5️⃣ Increment credits correctly
    const { error: creditUpdateError } = await supabaseAdmin
      .from("recruiter_profile")
      .update({
        credits_balance:
          (recruiter.credits_balance || 0) + payment.credits,
        total_credits_added:
          (recruiter.total_credits_added || 0) + payment.credits,
        updated_at: new Date(),
      })
      .eq("user_id", payment.user_id);

    if (creditUpdateError) {
      console.error("Credit update failed:", creditUpdateError);
      return NextResponse.json(
        { error: "Failed to update credits" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("VERIFY ERROR:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
