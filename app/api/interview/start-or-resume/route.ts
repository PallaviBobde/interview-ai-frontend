import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "../../../../lib/supabase";
import openai from "../../../../lib/openai";
import {
  buildSystemPrompt,
  getAuthenticatedUser,
  validateInterviewerResponse,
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
          mode: z.enum(["start", "preview"]).optional(),
          seed_question: z.string().max(600).optional(),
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

    const {
      candidate_id,
      job_interview_id,
      job_application_id,
      mode = "start",
      seed_question,
    } = body.data;
    const candidateId = String(candidate_id);
    const jobInterviewId = Number(job_interview_id);
    const jobApplicationId = Number(job_application_id);

    if (
      !candidateId ||
      !Number.isFinite(jobInterviewId) ||
      !Number.isFinite(jobApplicationId)
    ) {
      return jsonError("Invalid request identifiers", 400);
    }

    // Input validation
    const validationError = validateRequestInput(
      {
        candidate_id: candidateId,
        job_interview_id: jobInterviewId,
        job_application_id: jobApplicationId,
      },
      ["candidate_id", "job_interview_id", "job_application_id"],
    );
    if (validationError) {
      return jsonError(validationError, 400);
    }

    // VERIFY OWNERSHIP
    if (user.id !== candidateId) {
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
          id,
          title,
          description,
          skills_required,
          job_interview ( id )
        )
      `,
      )
      .eq("id", jobApplicationId)
      .single();

    if (applicationError || !application) {
      return jsonError("Job application not found", 404);
    }

    // ❌ Ownership check (extra safety)
    if (application.candidate_id !== candidateId) {
      return jsonError("Unauthorized application access", 403);
    }

    // ❌ Interview mismatch
    const postingRaw = application.job_posting;
    const jobPosting = Array.isArray(postingRaw) ? postingRaw[0] : postingRaw;
    // @ts-ignore
    const interviewIdFromApplication = jobPosting?.job_interview?.id;

    if (Number(interviewIdFromApplication) !== jobInterviewId) {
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
      .select(
        "id,title,interview_type,difficulty_level,total_questions,time_limit_min",
      )
      .eq("id", jobInterviewId)
      .single();

    if (!interview) {
      return jsonError("Interview not found", 404);
    }

    // 🔒 HARD CONFIG GUARD (prevents instant completion)
    if (!interview.total_questions || interview.total_questions < 1) {
      return jsonError("Invalid total_questions configuration", 500);
    }

    const generateFirstQuestion = async () => {
      let question;
      let retryCount = 0;
      const maxRetries = 1;
      let model = "gpt-4o-mini";

      while (retryCount <= maxRetries) {
        try {
          const systemPrompt = buildSystemPrompt(
            interview,
            1,
            jobPosting,
          );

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
              temperature: 0.7,
              max_tokens: 250,
            },
            {
              // signal: AbortSignal.timeout(12000),
              signal: AbortSignal.timeout(8000),
            },
          );

          question = completion.choices[0].message.content;
          validateOpenAIResponse({ output_text: question });
          validateInterviewerResponse(question);
          return question;
        } catch (err) {
          retryCount++;
          if (retryCount > maxRetries) {
            throw new Error(
              `OpenAI failed after ${maxRetries + 1} attempts: ${err.message}`,
            );
          }
          model = "gpt-4o-mini";
        }
      }
    };

    if (mode === "preview") {
      const { data: existingAttempt } = await supabase
        .from("interview_attempt")
        .select("id, status, start_time")
        .eq("candidate_id", candidateId)
        .eq("job_interview_id", jobInterviewId)
        .eq("job_application_id", jobApplicationId)
        .maybeSingle();

      if (existingAttempt) {
        const { data: history } = await supabase
          .from("interview_message")
          .select("id, role, content, sequence_no, created_at")
          .eq("interview_attempt_id", existingAttempt.id)
          .order("sequence_no");

        const firstAi = history?.find((m) => m.role === "ai");
        if (firstAi?.content) {
          return jsonOk({
            preview: true,
            resumed: true,
            question: firstAi.content,
          });
        }
      }

      const previewQuestion = await generateFirstQuestion();
      return jsonOk({
        preview: true,
        resumed: false,
        question: previewQuestion,
      });
    }

    // Check if attempt already exists
    const { data: existingAttempt } = await supabase
      .from("interview_attempt")
      .select("id, status, start_time")
      .eq("candidate_id", candidateId)
      .eq("job_interview_id", jobInterviewId)
      .eq("job_application_id", jobApplicationId)
      .maybeSingle();

    let attempt;
    if (existingAttempt) {
      let startTime = existingAttempt.start_time;
      if (!startTime && ["started", "in_progress"].includes(existingAttempt.status)) {
        startTime = new Date().toISOString();
        await supabase
          .from("interview_attempt")
          .update({
            start_time: startTime,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingAttempt.id);
      }

      if (startTime && Number(interview.time_limit_min) > 0) {
        const expiryTs =
          new Date(startTime).getTime() + Number(interview.time_limit_min) * 60 * 1000;
        if (
          Number.isFinite(expiryTs) &&
          Date.now() > expiryTs &&
          ["started", "in_progress"].includes(existingAttempt.status)
        ) {
          await supabase
            .from("interview_attempt")
            .update({
              status: "completed",
              end_time: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("id", existingAttempt.id);
          return jsonError("Interview attempt has expired", 409);
        }
      }

      if (existingAttempt.status === "completed") {
        return jsonError("Interview already completed", 409);
      }
      attempt = { ...existingAttempt, start_time: startTime };
    } else {
      const { data: newAttempt } = await supabase
        .from("interview_attempt")
        .insert({
          candidate_id: candidateId,
          job_interview_id: jobInterviewId,
          job_application_id: jobApplicationId,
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

    // Generate first question with OpenAI unless a prefetched seed is provided
    let question = seed_question?.trim();
    if (question) {
      validateOpenAIResponse({ output_text: question });
      validateInterviewerResponse(question);
    } else {
      question = await generateFirstQuestion();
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
