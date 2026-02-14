import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv, appBaseUrl } from "../_shared/resend-client.ts";
import { renderInterviewLinkReminderEmail } from "../_shared/email-templates/interview-link-reminder.v1.ts";

const EVENT_TYPE = "interview_link_reminder";
const MAX_ROWS = 200;

Deno.serve(async () => {
  const result = await sendInterviewLinkReminders();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Interview Link Reminder lifecycle:
 * event -> cron schedule -> shortlisted pending interviews query -> this function -> email_logs
 *
 * Trigger condition: cron executes this function; query selects real shortlisted applications
 *   where shortlisted_at age matches reminder windows.
 * Recipient resolution: job_application.candidate_id -> users/auth email.
 * Template: interview-link-reminder.v1
 * Why sent: candidates who were shortlisted but did not start interview need nudges.
 * Idempotency: event_type + "job_application:<id>:<24h|72h>".
 * Logging: queued row in email_logs before send, then sent/failed update.
 * Fail-safe: each row handled independently; errors logged and processing continues.
 */
async function sendInterviewLinkReminders() {
  const now = new Date();

  const { data: applications, error: queryError } = await supabaseAdmin
    .from("job_application")
    .select(
      `
      id,
      candidate_id,
      shortlisted_at,
      application_status,
      job_posting (
        id,
        title,
        companies ( name ),
        job_interview (
          id,
          status
        )
      ),
      interview_attempt!left (
        id,
        status
      )
    `,
    )
    .eq("application_status", "shortlisted")
    .not("shortlisted_at", "is", null)
    .order("shortlisted_at", { ascending: true })
    .limit(MAX_ROWS);

  if (queryError) {
    return { ok: false, error: queryError.message, processed: 0 };
  }

  let processed = 0;
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const application of applications ?? []) {
    processed += 1;

    try {
      const shortlistedAt = application.shortlisted_at
        ? new Date(application.shortlisted_at)
        : null;
      if (!shortlistedAt || Number.isNaN(shortlistedAt.getTime())) {
        skipped += 1;
        continue;
      }

      const hoursSinceShortlisted =
        (now.getTime() - shortlistedAt.getTime()) / (1000 * 60 * 60);

      let reminderStage: "24h" | "72h" | null = null;
      if (hoursSinceShortlisted >= 24 && hoursSinceShortlisted < 48) {
        reminderStage = "24h";
      } else if (hoursSinceShortlisted >= 72 && hoursSinceShortlisted < 96) {
        reminderStage = "72h";
      }

      if (!reminderStage) {
        skipped += 1;
        continue;
      }

      const jobPosting = Array.isArray(application.job_posting)
        ? application.job_posting[0]
        : application.job_posting;

      const interview = Array.isArray(jobPosting?.job_interview)
        ? jobPosting?.job_interview[0]
        : jobPosting?.job_interview;

      if (!interview?.id || interview.status !== "active") {
        skipped += 1;
        continue;
      }

      const attempts = Array.isArray(application.interview_attempt)
        ? application.interview_attempt
        : application.interview_attempt
          ? [application.interview_attempt]
          : [];

      const hasStarted = attempts.some((a) =>
        ["started", "in_progress", "completed"].includes(a?.status),
      );

      if (hasStarted) {
        skipped += 1;
        continue;
      }

      const { data: userRow } = await supabaseAdmin
        .from("users")
        .select("id, email, display_name")
        .eq("id", application.candidate_id)
        .maybeSingle();

      let recipientEmail = userRow?.email ?? null;
      if (!recipientEmail) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(
          application.candidate_id,
        );
        recipientEmail = authUser?.user?.email ?? null;
      }

      if (!recipientEmail) {
        throw new Error("Candidate email not found");
      }

      const company = Array.isArray(jobPosting?.companies)
        ? jobPosting?.companies[0]
        : jobPosting?.companies;

      const email = renderInterviewLinkReminderEmail({
        candidateName: userRow?.display_name || recipientEmail.split("@")[0] || "Candidate",
        jobTitle: jobPosting?.title ?? "the role",
        companyName: company?.name ?? "the hiring company",
        interviewUrl: `${appBaseUrl()}/interviews/${interview.id}?applicationId=${application.id}`,
        reminderStage,
      });

      const idempotencyKey = `job_application:${application.id}:${reminderStage}`;

      const { data: logInsert, error: logInsertError } = await supabaseAdmin
        .from("email_logs")
        .insert(
          {
            event_type: EVENT_TYPE,
            idempotency_key: idempotencyKey,
            recipient_user_id: application.candidate_id,
            recipient_email: recipientEmail,
            status: "queued",
            template_version: email.templateVersion,
            subject: email.subject,
            metadata: {
              application_id: application.id,
              reminder_stage: reminderStage,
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

      sent += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failed += 1;
      console.error("Interview reminder send failed", {
        application_id: application.id,
        error: message,
      });
    }
  }

  return { ok: true, processed, sent, skipped, failed };
}
