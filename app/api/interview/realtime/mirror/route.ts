import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "@/lib/supabase";
import {
  getAuthenticatedUser,
  validateRequestInput,
} from "@/lib/interview-helpers";

const mirrorSchema = z
  .object({
    candidate_id: z.string().min(1),
    job_interview_id: z.coerce.number().int().positive(),
    job_application_id: z.coerce.number().int().positive(),
    role: z.enum(["candidate", "ai"]),
    content: z.string().min(1).max(4000),
    sequence_no: z.coerce.number().int().min(1),
  })
  .passthrough();

function normalizeContent(input: string): string {
  return input.replace(/\0/g, "").replace(/\s+/g, " ").trim();
}

function hasSqlInjectionPattern(input: string): boolean {
  const lower = input.toLowerCase();
  const patterns = [
    /;\s*--/,
    /\bunion\s+select\b/,
    /\bdrop\s+table\b/,
    /\bdelete\s+from\b/,
    /\binsert\s+into\b/,
    /\bupdate\s+\w+\s+set\b/,
    /\balter\s+table\b/,
    /\bxp_cmdshell\b/,
  ];
  return patterns.some((p) => p.test(lower));
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const body = await parseBody(request, mirrorSchema);
    if (body.success === false) {
      return jsonError(
        "Invalid request",
        400,
        JSON.stringify(body.error.flatten()),
      );
    }

    const {
      candidate_id,
      job_interview_id,
      job_application_id,
      role,
      content,
      sequence_no,
    } = body.data;

    const normalizedContent = normalizeContent(content);
    if (!normalizedContent) {
      return jsonError("Empty content", 400);
    }
    if (hasSqlInjectionPattern(normalizedContent)) {
      return jsonError("Suspicious input blocked", 400);
    }

    const validationError = validateRequestInput(
      {
        candidate_id,
        job_interview_id,
        job_application_id,
        role,
        content: normalizedContent,
        sequence_no,
      },
      [
        "candidate_id",
        "job_interview_id",
        "job_application_id",
        "role",
        "content",
        "sequence_no",
      ],
    );

    if (validationError) {
      return jsonError(validationError, 400);
    }

    if (user.id !== candidate_id) {
      return jsonError("Forbidden", 403);
    }

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    const { data: attempt } = await supabase
      .from("interview_attempt")
      .select("id, status")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .eq("job_application_id", job_application_id)
      .maybeSingle();

    if (!attempt) {
      return jsonError("Interview attempt not found", 404);
    }

    const { data: existing } = await supabase
      .from("interview_message")
      .select("id, role, content")
      .eq("interview_attempt_id", attempt.id)
      .eq("sequence_no", sequence_no)
      .maybeSingle();

    if (existing) {
      if (existing.role === role && existing.content === normalizedContent) {
        return jsonOk({ success: true, idempotent: true, message_id: existing.id });
      }

      const { error: updateError } = await supabase
        .from("interview_message")
        .update({
          role,
          content: normalizedContent,
        })
        .eq("id", existing.id);

      if (updateError) throw updateError;

      return jsonOk({ success: true, updated: true, message_id: existing.id });
    }

    const { data: inserted, error: insertError } = await supabase
      .from("interview_message")
      .insert({
        interview_attempt_id: attempt.id,
        role,
        content: normalizedContent,
        sequence_no,
      })
      .select("id")
      .single();

    if (insertError) throw insertError;

    if (attempt.status === "started") {
      await supabase
        .from("interview_attempt")
        .update({
          status: "in_progress",
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
    }

    return jsonOk({ success: true, message_id: inserted.id });
  } catch (err: any) {
    return jsonError("Internal server error", 500, err.message);
  }
}
