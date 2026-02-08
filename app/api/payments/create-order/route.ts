import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";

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
          planType: z.string(),
          credits: z.coerce.number().optional(),
        })
        .passthrough(),
    );

    if (!bodyResult.success) {
      return jsonError(
        "Invalid request",
        400,
        JSON.stringify(bodyResult.error.flatten()),
      );
    }

    const body = bodyResult.data;
    const token = req.headers.get("authorization")?.replace("Bearer ", "");

    const { data: userData, error: userError } =
      await supabaseAdmin.auth.getUser(token);

    const userId = userData?.user?.id;
    if (!userId) {
      return jsonError("Unauthorized", 401);
    }

    const { planType, credits } = body;
    if (typeof planType !== "string") {
      return jsonError("Invalid plan", 400);
    }

    if (
      planType === "custom" &&
      (!Number.isInteger(credits) || credits <= 0 || credits > 1000)
    ) {
      return jsonError("Invalid custom credits", 400);
    }

    let amount = 0;
    if (planType === "starter") amount = 2000;
    else if (planType === "pro") amount = 5000;
    else if (planType === "custom") amount = credits * 150;
    else {
      return jsonError("Invalid plan", 400);
    }

    const razorpay = await getRazorpay();
    if (!razorpay) {
      return jsonError("Payments are temporarily unavailable", 503);
    }
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `cr_${userId.slice(0, 8)}_${Date.now()}`,
    });

    const { error: insertError } = await supabaseAdmin
      .from("payments")
      .insert({
        user_id: userId,
        plan_type: planType,
        credits,
        amount,
        razorpay_order_id: order.id,
        status: "created",
      });

    if (insertError) throw insertError;

    return jsonOk({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    console.error("🔥 CREATE ORDER ERROR:", err);
    return jsonError("Internal Server Error", 500, String(err));
  }
}
