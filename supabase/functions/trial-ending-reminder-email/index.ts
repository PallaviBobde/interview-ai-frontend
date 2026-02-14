import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv, appBaseUrl } from "../_shared/resend-client.ts";
import { renderTrialEndingReminderEmail } from "../_shared/email-templates/trial-ending-reminder.v1.ts";

const EVENT_TYPE = "trial_ending_reminder";
const MAX_ROWS = 200;

Deno.serve(async () => {
  const result = await sendTrialEndingReminders();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Trial Ending Reminder lifecycle:
 * event -> cron schedule -> recruiter_profile.trial_ends_at query -> this function -> email_logs
 *
 * Trigger condition: cron executes this function; rows selected by trial_ends_at and day window.
 * Recipient resolution: recruiter_profile.user_id -> users/auth email.
 * Template: trial-ending-reminder.v1
 * Why sent: reminds recruiters before trial expiry to reduce churn.
 * Idempotency: event_type + "recruiter:<user_id>:<days_remaining>".
 * Logging: queued then sent/failed in email_logs.
 * Error behavior: row-level handling only; one failure does not abort batch.
 */
async function sendTrialEndingReminders() {
  const now = new Date();
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() + 8);

  const { data: recruiters, error: queryError } = await supabaseAdmin
    .from("recruiter_profile")
    .select("user_id, full_name, trial_ends_at")
    .not("trial_ends_at", "is", null)
    .gte("trial_ends_at", now.toISOString())
    .lte("trial_ends_at", maxDate.toISOString())
    .order("trial_ends_at", { ascending: true })
    .limit(MAX_ROWS);

  if (queryError) {
    return { ok: false, error: queryError.message, processed: 0 };
  }

  let processed = 0;
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const recruiter of recruiters ?? []) {
    processed += 1;

    try {
      const trialEnd = recruiter.trial_ends_at
        ? new Date(recruiter.trial_ends_at)
        : null;
      if (!trialEnd || Number.isNaN(trialEnd.getTime())) {
        skipped += 1;
        continue;
      }

      const msUntilExpiry = trialEnd.getTime() - now.getTime();
      const daysRemaining = Math.ceil(msUntilExpiry / (1000 * 60 * 60 * 24));

      if (![7, 3, 1].includes(daysRemaining)) {
        skipped += 1;
        continue;
      }

      const { data: userRow } = await supabaseAdmin
        .from("users")
        .select("id, email, display_name")
        .eq("id", recruiter.user_id)
        .maybeSingle();

      let recipientEmail = userRow?.email ?? null;
      if (!recipientEmail) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(
          recruiter.user_id,
        );
        recipientEmail = authUser?.user?.email ?? null;
      }

      if (!recipientEmail) {
        throw new Error("Recruiter email not found");
      }

      const email = renderTrialEndingReminderEmail({
        recruiterName:
          recruiter.full_name || userRow?.display_name || recipientEmail.split("@")[0] || "Recruiter",
        trialEndsAtIso: trialEnd.toISOString(),
        daysRemaining,
        upgradeUrl: `${appBaseUrl()}/pricing`,
      });

      const idempotencyKey = `recruiter:${recruiter.user_id}:${daysRemaining}`;

      const { data: logInsert, error: logInsertError } = await supabaseAdmin
        .from("email_logs")
        .insert(
          {
            event_type: EVENT_TYPE,
            idempotency_key: idempotencyKey,
            recipient_user_id: recruiter.user_id,
            recipient_email: recipientEmail,
            status: "queued",
            template_version: email.templateVersion,
            subject: email.subject,
            metadata: {
              trial_ends_at: recruiter.trial_ends_at,
              days_remaining: daysRemaining,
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
      console.error("Trial reminder send failed", {
        user_id: recruiter.user_id,
        error: message,
      });
    }
  }

  return { ok: true, processed, sent, skipped, failed };
}
