import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: Request) {
  try {
    console.log("STEP 1: handler hit");

    const body = await req.json();
    console.log("STEP 2: body", body);

    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    console.log("STEP 3: token exists?", !!token);

    const { data: userData, error: userError } =
      await supabaseAdmin.auth.getUser(token);

    console.log("STEP 4: userData", userData);
    console.log("STEP 4b: userError", userError);

    const userId = userData?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("STEP 5: userId", userId);

    const { planType, credits } = body;

    let amount = 0;
    if (planType === "starter") amount = 2000;
    else if (planType === "pro") amount = 5000;
    else if (planType === "custom") amount = credits * 150;
    else {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    console.log("STEP 6: amount", amount);

    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `cr_${userId.slice(0, 8)}_${Date.now()}`,
    });

    console.log("STEP 7: order", order.id);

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

    console.log("STEP 8: insertError", insertError);

    if (insertError) throw insertError;

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    console.error("🔥 CREATE ORDER ERROR:", err);
    return NextResponse.json(
      { error: "Internal Server Error", details: String(err) },
      { status: 500 }
    );
  }
}
