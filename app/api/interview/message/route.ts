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
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

export async function POST(request: Request) {
  try {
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
          message: z.string().min(1),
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

    const { candidate_id, job_interview_id, message } = body.data;

    const validationError = validateRequestInput(
      { candidate_id, job_interview_id, message },
      ["candidate_id", "job_interview_id", "message"],
    );
    if (validationError) {
      return jsonError(validationError, 400);
    }

    if (user.id !== candidate_id) {
      return jsonError("Forbidden", 403);
    }

    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const supabase = createSupabaseClientWithAuth(token);

    // Get interview attempt
    const { data: attempt } = await supabase
      .from("interview_attempt")
      .select("id, status, job_interview_id")
      .eq("candidate_id", candidate_id)
      .eq("job_interview_id", job_interview_id)
      .single();

    if (!attempt || attempt.status !== "started") {
      return jsonError("Interview not active", 400);
    }

    // Get interview config
    const { data: interview } = await supabase
      .from("job_interview")
      .select(
        `
        *,
        job_posting (
          id,
          title,
          description,
          skills_required
        )
      `,
      )
      .eq("id", job_interview_id)
      .single();

    if (!interview) {
      return jsonError("Interview not found", 404);
    }

    // Get message history
    const { data: history } = await supabase
      .from("interview_message")
      .select("role, content, sequence_no")
      .eq("interview_attempt_id", attempt.id)
      .order("sequence_no");

    const nextSequence = (history?.length || 0) + 1;

    // Save candidate message
    await supabase.from("interview_message").insert({
      interview_attempt_id: attempt.id,
      role: "candidate",
      content: message,
      sequence_no: nextSequence,
    });

    // Check if interview should complete
    const aiMessageCount = history?.filter((m) => m.role === "ai").length || 0;
    const shouldComplete = aiMessageCount >= interview.total_questions;

    if (shouldComplete) {
      await supabase
        .from("interview_attempt")
        .update({ status: "completed", end_time: new Date() })
        .eq("id", attempt.id);

      return jsonOk({
        completed: true,
        reply: "Thank you for completing the interview.",
      });
    }

    // Build conversation history for OpenAI
    const messages = [
      {
        role: "system" as const,
        content: buildSystemPrompt(
          interview,
          aiMessageCount + 1,
          interview.job_posting,
        ),
      },
      ...(history?.map((m) => ({
        role: m.role === "ai" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      })) || []),
      {
        role: "user" as const,
        content: message,
      },
    ];

    // **STREAMING RESPONSE**
    const encoder = new TextEncoder();
    let fullReply = "";

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages,
            temperature: 0.7,
            max_tokens: 250,
            stream: true,
          });

          for await (const chunk of completion) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullReply += content;
              // Send chunk to frontend
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ chunk: content })}\n\n`,
                ),
              );
            }
          }

          // Validate complete response
          validateOpenAIResponse({ output_text: fullReply });
          validateInterviewerResponse(fullReply);

          // Save AI response to database
          await supabase.from("interview_message").insert({
            interview_attempt_id: attempt.id,
            role: "ai",
            content: fullReply,
            sequence_no: nextSequence + 1,
          });

          // Check again if we've now completed all questions
          const newAiCount = aiMessageCount + 1;
          const nowComplete = newAiCount >= interview.total_questions;

          // Send completion signal with completed status
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                done: true,
                fullReply,
                completed: nowComplete,
              })}\n\n`,
            ),
          );
          controller.close();
        } catch (error) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: error.message })}\n\n`,
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Message error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}

function validateInterviewerResponse(text: string): void {
  if (!text || typeof text !== "string") {
    throw new Error("Invalid interviewer response format");
  }

  const roboticPhrases = [
    "as an ai",
    "i cannot",
    "i'm just a",
    "my purpose is",
    "i am programmed",
    "i don't have personal",
    /question \d+ of \d+/i,
    /\d+\/\d+ questions?/i,
  ];

  const lowerText = text.toLowerCase();
  const hasRoboticLanguage = roboticPhrases.some((phrase) => {
    if (phrase instanceof RegExp) {
      return phrase.test(lowerText);
    }
    return lowerText.includes(phrase);
  });

  if (hasRoboticLanguage) {
    throw new Error("AI response contained robotic language");
  }

  if (!text.includes("?")) {
    throw new Error("AI response must contain a question");
  }
}
