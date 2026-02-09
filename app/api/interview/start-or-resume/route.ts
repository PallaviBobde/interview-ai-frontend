import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import openai from "../../../../lib/openai";
import {
  buildSystemPrompt,
  getAuthenticatedUser,
  validateRequestInput,
  validateOpenAIResponse,
} from "../../../../lib/interview-helpers";

export async function POST(request: Request) {
  try {
    // ENFORCE REAL AUTHENTICATION
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const body = await parseBody(
      request,
      z
        .object({
          candidate_id: z.union([z.string().min(1), z.number()]),
          job_interview_id: z.union([z.string().min(1), z.number()]),
          job_application_id: z.union([z.string().min(1), z.number()]),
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

    const { candidate_id, job_interview_id, job_application_id } = body.data;

    // Input validation
    const validationError = validateRequestInput(
      { candidate_id, job_interview_id, job_application_id },
      ["candidate_id", "job_interview_id", "job_application_id"],
    );
    if (validationError) {
      return jsonError(validationError, 400);
    }

    // VERIFY OWNERSHIP
    if (user.id !== candidate_id) {
      return jsonError("Forbidden", 403);
    }

    // CREATE REQUEST-SCOPED CLIENT WITH JWT (for RLS)
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    // 🔐 ENFORCE SHORTLIST STATUS
    const { data: application, error: applicationError } = await supabase
      .from("job_application")
      .select(
        `
    id,
    application_status,
    candidate_id,
    job_posting (
      job_interview ( id )
    )
    `,
      )
      .eq("id", job_application_id)
      .single();

    if (applicationError || !application) {
      return jsonError("Job application not found", 404);
    }

    // ❌ Ownership check (extra safety)
    if (application.candidate_id !== candidate_id) {
      return jsonError("Unauthorized application access", 403);
    }

    // ❌ Interview mismatch
    const jobPosting = application.job_posting?.[0];
    const interviewIdFromApplication = jobPosting?.job_interview?.[0]?.id;

    if (interviewIdFromApplication !== job_interview_id) {
      return jsonError("Interview does not belong to this application", 403);
    }

    // ❌ NOT SHORTLISTED → HARD STOP
    if (application.application_status !== "shortlisted") {
      return jsonError(
        "Interview is locked. Application must be shortlisted before attempting.",
        403,
      );
    }

    const { data: interview } = await supabase
      .from("job_interview")
      .select("*")
      .eq("id", job_interview_id)
      .single();

    if (!interview) {
      return jsonError("Interview not found", 404);
    }

    // 🔒 HARD CONFIG GUARD (prevents instant completion)
    if (!interview.total_questions || interview.total_questions < 1) {
      return jsonError("Invalid total_questions configuration", 500);
    }

    // Check if attempt already exists
    const { data: existingAttempt } = await supabase
      .from("interview_attempt")
      .select("id, status, start_time")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .eq("job_application_id", job_application_id)
      .maybeSingle();

    let attempt;
    if (existingAttempt) {
      attempt = existingAttempt;
    } else {
      const { data: newAttempt } = await supabase
        .from("interview_attempt")
        .insert({
          candidate_id,
          job_interview_id,
          job_application_id,
          status: "started",
          start_time: new Date(),
        })
        .select()
        .single();

      attempt = newAttempt;
    }

    // DB-FIRST GUARD: Check if first question already exists
    const { data: existingFirstMessage } = await supabase
      .from("interview_message")
      .select("id")
      .eq("interview_attempt_id", attempt.id)
      .eq("sequence_no", 1)
      .maybeSingle();

    if (existingFirstMessage) {
      const { data: history } = await supabase
        .from("interview_message")
        .select("id, role, content, sequence_no, created_at")
        .eq("interview_attempt_id", attempt.id)
        .order("sequence_no");

      return jsonOk({
        resumed: true,
        messages: history,
        start_time: attempt.start_time,
      });
    }

    // Generate first question with OpenAI
    let question;
    let retryCount = 0;
    const maxRetries = 1;
    // Use standard OpenAI model names
    let model = "gpt-4o-mini";

    while (retryCount <= maxRetries) {
      try {
        const systemPrompt = buildSystemPrompt(interview, 1);

        const completion = await openai.chat.completions.create(
          {
            model,
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
              {
                role: "user",
                content: "Start the interview by asking the first question.",
              },
            ],
            max_tokens: 250,
          },
          {
            signal: AbortSignal.timeout(15000),
          },
        );

        question = completion.choices[0].message.content;
        validateOpenAIResponse({ output_text: question });
        break;
      } catch (err) {
        retryCount++;
        if (retryCount > maxRetries) {
          throw new Error(
            `OpenAI failed after ${maxRetries + 1} attempts: ${err.message}`,
          );
        }
        // Fallback explanation: usually 4o-mini is best effectively,
        // but we can try 3.5-turbo if 4o-mini fails
        model = "gpt-3.5-turbo";
      }
    }

    // TRANSACTIONAL INSERT using SQL function
    const { data: result, error: insertError } = await supabase.rpc(
      "insert_first_interview_message_safe",
      {
        p_attempt_id: attempt.id,
        p_content: question,
      },
    );

    if (insertError) {
      throw insertError;
    }

    // Check if message already existed (race condition)
    if (result && result.length > 0 && result[0].already_exists) {
      const { data: history } = await supabase
        .from("interview_message")
        .select("*")
        .eq("interview_attempt_id", attempt.id)
        .order("sequence_no");

      return jsonOk({
        resumed: true,
        messages: history,
        start_time: attempt.start_time,
      });
    }

    return jsonOk({
      resumed: false,
      question,
      start_time: attempt.start_time,
    });
  } catch (err) {
    console.error("Start/resume error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}
