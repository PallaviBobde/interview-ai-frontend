import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "@/lib/supabase";

const ALLOWED_PLANS = {
  starter: 10,
  pro: 30,
};

const MIN_CUSTOM_CREDITS = 35;
const ADMIN_SECRET_HEADER = "x-admin-credit-secret";

export async function POST(req: Request) {
  try {
    const configuredSecret = process.env.ADMIN_CREDIT_GRANT_SECRET;
    const providedSecret = req.headers.get(ADMIN_SECRET_HEADER);

    if (!configuredSecret || providedSecret !== configuredSecret) {
      return jsonError("Forbidden", 403);
    }

    const authHeader = req.headers.get("authorization");

    if (!authHeader) {
      return jsonError("Unauthorized", 401);
    }

    const token = authHeader.replace("Bearer ", "");

    const supabase = createSupabaseClientWithAuth(token);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonError("Unauthorized", 401);
    }

    const body = await parseBody(
      req,
      z
        .object({
          credits: z.coerce.number().int().positive(),
          planType: z.string(),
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

    const { credits, planType } = body.data;

    if (!Number.isInteger(credits) || credits <= 0 || credits > 1000) {
      return jsonError("Invalid credits", 400);
    }

    if (typeof planType !== "string") {
      return jsonError("Invalid plan type", 400);
    }

    // plan validation
    if (planType === "custom") {
      if (credits < MIN_CUSTOM_CREDITS) {
        return jsonError("Custom plan requires minimum 35 credits", 400);
      }
    } else {
      if (ALLOWED_PLANS[planType] !== credits) {
        return jsonError("Invalid plan credits", 400);
      }
    }

    const { error } = await supabase.rpc("add_recruiter_credits", {
      p_credits: credits,
    });

    if (error) {
      console.error("Add credits rpc error:", error);
      return jsonError("Failed to add credits", 500);
    }

    return jsonOk({ success: true });
  } catch (err: any) {
    console.error("Add credits error:", err);
    return jsonError("Internal server error", 500);
  }
}
