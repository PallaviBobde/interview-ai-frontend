import { supabaseAdmin } from "@/lib/supabase";
import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import crypto from "crypto";

async function getRazorpay() {
  try {
    // Avoid static bundler resolution when SDK isn't installed
    const req = eval("require") as NodeRequire;
    const mod = req("razorpay");
    const Razorpay = mod.default ?? mod;
    return new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });
  } catch (err) {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const bodyResult = await parseBody(
      req,
      z
        .object({
          razorpay_order_id: z.string(),
          razorpay_payment_id: z.string(),
          razorpay_signature: z.string(),
        })
        .passthrough(),
    );

    if (bodyResult.success === false) {
      return jsonError(
        "Invalid request",
        400,
        JSON.stringify(bodyResult.error.flatten()),
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      bodyResult.data;

    // 1️⃣ Verify Razorpay signature
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      return jsonError("Invalid payment", 400);
    }

    // 2️⃣ Fetch payment record
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpay_order_id)
      .single();

    if (paymentError || !payment) {
      return jsonError("Payment record not found", 404);
    }

    // 2b️⃣ Validate payment metadata consistency (defense-in-depth)
    const expectedAmount =
      payment.plan_type === "starter"
        ? 2000
        : payment.plan_type === "pro"
          ? 5000
          : payment.plan_type === "custom"
            ? (payment.credits || 0) * 150
            : null;

    if (
      expectedAmount === null ||
      payment.amount !== expectedAmount ||
      !payment.credits ||
      payment.credits <= 0
    ) {
      return jsonError("Payment metadata invalid", 400);
    }

    // 2c️⃣ Verify with Razorpay API
    const razorpay = await getRazorpay();
    if (!razorpay) {
      return jsonError("Payments are temporarily unavailable", 503);
    }
    const order = await razorpay.orders.fetch(razorpay_order_id);
    if (order.amount !== payment.amount * 100 || order.currency !== "INR") {
      return jsonError("Payment metadata invalid", 400);
    }

    const paymentInfo = await razorpay.payments.fetch(razorpay_payment_id);
    if (
      paymentInfo.order_id !== razorpay_order_id ||
      paymentInfo.amount !== order.amount ||
      paymentInfo.currency !== order.currency ||
      paymentInfo.status !== "captured"
    ) {
      return jsonError("Payment verification failed", 400);
    }

    const creditsToAdd = Number(payment.credits);
    if (!Number.isInteger(creditsToAdd) || creditsToAdd <= 0) {
      return jsonError("Payment metadata invalid", 400);
    }

    // 3️⃣ Mark payment as paid atomically.
    // Only one request can transition status from non-paid -> paid.
    const { data: paidRow, error: paidUpdateError } = await supabaseAdmin
      .from("payments")
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: "paid",
        paid_at: new Date().toISOString(),
      })
      .eq("id", payment.id)
      .neq("status", "paid")
      .select("id, user_id, credits")
      .maybeSingle();

    if (paidUpdateError) {
      console.error("Payment update failed:", paidUpdateError);
      return jsonError("Failed to update payment", 500);
    }

    // Another request has already processed this payment.
    if (!paidRow) {
      return jsonOk({ success: true });
    }

    // 4️⃣ Fetch recruiter profile
    const { data: recruiter, error: recruiterError } = await supabaseAdmin
      .from("recruiter_profile")
      .select("credits_balance, total_credits_added")
      .eq("user_id", paidRow.user_id)
      .single();

    if (recruiterError || !recruiter) {
      return jsonError("Recruiter profile not found", 404);
    }

    // 5️⃣ Increment credits correctly
    const { error: creditUpdateError } = await supabaseAdmin
      .from("recruiter_profile")
      .update({
        credits_balance: (recruiter.credits_balance || 0) + creditsToAdd,
        total_credits_added:
          (recruiter.total_credits_added || 0) + creditsToAdd,
        updated_at: new Date(),
      })
      .eq("user_id", paidRow.user_id);

    if (creditUpdateError) {
      console.error("Credit update failed:", creditUpdateError);
      return jsonError("Failed to update credits", 500);
    }

    return jsonOk({ success: true });
  } catch (err) {
    console.error("VERIFY ERROR:", err);
    return jsonError("Internal server error", 500);
  }
}
