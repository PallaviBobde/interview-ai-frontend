import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv, appBaseUrl } from "../_shared/resend-client.ts";
import { renderInterviewCompletedEmail } from "../_shared/email-templates/interview-completed.v1.ts";

const EVENT_TYPE = "interview_completed";
const BATCH_SIZE = 50;

Deno.serve(async () => {
  const result = await processInterviewCompletedQueue();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Interview Completed lifecycle:
 * event -> trigger on interview_attempt.status=completed -> email_dispatch_queue -> this function -> email_logs
 *
 * Trigger condition: DB trigger inserts queue row when interview_attempt transitions to completed.
 * Recipient resolution: candidate user id from interview_attempt -> users/auth email.
 * Template: interview-completed.v1
 * Why sent: confirms completion and sends candidate to feedback/status page.
 * Idempotency: event_type + "interview_attempt:<attempt_id>" in email_logs unique key.
 * Logging: queued insert before send, then sent/failed update.
 * Error handling: per-row fail, queue row marked failed, other rows continue.
 */
async function processInterviewCompletedQueue() {
  const { data: queueRows, error: queueError } = await supabaseAdmin
    .from("email_dispatch_queue")
    .select("id, entity_id, recipient_user_id")
    .eq("event_type", EVENT_TYPE)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(BATCH_SIZE);

  if (queueError) {
    return { ok: false, error: queueError.message, processed: 0 };
  }

  let processed = 0;
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of queueRows ?? []) {
    processed += 1;

    const { data: claimed } = await supabaseAdmin
      .from("email_dispatch_queue")
      .update({
        status: "processing",
        locked_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id, entity_id")
      .maybeSingle();

    if (!claimed) {
      continue;
    }

    try {
      const attemptId = Number(claimed.entity_id);
      if (!Number.isFinite(attemptId)) {
        throw new Error(`Invalid attempt id: ${claimed.entity_id}`);
      }

      const { data: attempt, error: attemptError } = await supabaseAdmin
        .from("interview_attempt")
        .select(
          `
          id,
          candidate_id,
          job_interview_id,
          job_application_id,
          status,
          job_interview (
            id,
            title
          )
        `,
        )
        .eq("id", attemptId)
        .maybeSingle();

      if (attemptError || !attempt || attempt.status !== "completed") {
        throw new Error("Completed interview attempt not found");
      }

      const { data: userRow } = await supabaseAdmin
        .from("users")
        .select("id, email, display_name")
        .eq("id", attempt.candidate_id)
        .maybeSingle();

      let recipientEmail = userRow?.email ?? null;
      if (!recipientEmail) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(
          attempt.candidate_id,
        );
        recipientEmail = authUser?.user?.email ?? null;
      }
      if (!recipientEmail) {
        throw new Error("Candidate email not found");
      }

      const interview = Array.isArray(attempt.job_interview)
        ? attempt.job_interview[0]
        : attempt.job_interview;

      const email = renderInterviewCompletedEmail({
        candidateName: userRow?.display_name || recipientEmail.split("@")[0] || "Candidate",
        interviewTitle: interview?.title ?? "Interview",
        feedbackUrl: `${appBaseUrl()}/interviews/${attempt.job_interview_id}/feedback?applicationId=${attempt.job_application_id}`,
      });

      const idempotencyKey = `interview_attempt:${attempt.id}`;

      const { data: logInsert, error: logInsertError } = await supabaseAdmin
        .from("email_logs")
        .insert(
          {
            event_type: EVENT_TYPE,
            idempotency_key: idempotencyKey,
            recipient_user_id: attempt.candidate_id,
            recipient_email: recipientEmail,
            status: "queued",
            template_version: email.templateVersion,
            subject: email.subject,
            metadata: {
              queue_id: claimed.id,
              attempt_id: attempt.id,
            },
          },
          {
            onConflict: "event_type,idempotency_key",
            ignoreDuplicates: true,
          },
        )
        .select("id");

      if (logInsertError) {
        throw new Error(`Failed to create email log: ${logInsertError.message}`);
      }

      if (!logInsert || logInsert.length === 0) {
        skipped += 1;
        await supabaseAdmin
          .from("email_dispatch_queue")
          .update({
            status: "processed",
            processed_at: new Date().toISOString(),
            last_error: null,
          })
          .eq("id", claimed.id);
        continue;
      }

      const resendResponse = await resend.emails.send({
        from: senderFromEnv(),
        to: [recipientEmail],
        subject: email.subject,
        html: email.html,
        text: email.text,
      });

      const providerMessageId =
        "id" in resendResponse ? resendResponse.id : undefined;

      await supabaseAdmin
        .from("email_logs")
        .update({
          status: "sent",
          provider_message_id: providerMessageId ?? null,
          attempted_at: new Date().toISOString(),
        })
        .eq("event_type", EVENT_TYPE)
        .eq("idempotency_key", idempotencyKey);

      await supabaseAdmin
        .from("email_dispatch_queue")
        .update({
          status: "processed",
          processed_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", claimed.id);

      sent += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failed += 1;

      await supabaseAdmin
        .from("email_dispatch_queue")
        .update({
          status: "failed",
          last_error: message,
          processed_at: new Date().toISOString(),
        })
        .eq("id", claimed.id);
    }
  }

  return { ok: true, processed, sent, skipped, failed };
}
