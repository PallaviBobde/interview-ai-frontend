import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv, appBaseUrl } from "../_shared/resend-client.ts";
import { renderRecruiterOnboardingEmail } from "../_shared/email-templates/recruiter-onboarding.v1.ts";

const EVENT_TYPE = "recruiter_onboarding";
const MAX_ROWS = 250;
const STEP_DAYS = [0, 2, 5] as const;

Deno.serve(async () => {
  const result = await sendRecruiterOnboardingSequence();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Recruiter Onboarding Sequence lifecycle:
 * event -> cron schedule -> recruiter_profile onboarding state query -> this function -> email_logs
 *
 * Trigger condition: cron executes daily/hourly, selecting recruiter profiles with onboarding_started_at.
 * Recipient resolution: recruiter_profile.user_id -> users/auth email.
 * Template: recruiter-onboarding.v1
 * Why sent: multi-step onboarding nudges improve activation and retention.
 * Idempotency: event_type + "recruiter:<user_id>:day<step_day>".
 * Logging: queued before send, sent/failed update afterwards.
 * Error handling: per-recipient failures logged, batch continues.
 */
async function sendRecruiterOnboardingSequence() {
  const now = new Date();

  const { data: recruiters, error: queryError } = await supabaseAdmin
    .from("recruiter_profile")
    .select("user_id, full_name, onboarding_started_at, onboarding_completed_at, company_id")
    .not("onboarding_started_at", "is", null)
    .is("onboarding_completed_at", null)
    .order("onboarding_started_at", { ascending: true })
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
      const startedAt = recruiter.onboarding_started_at
        ? new Date(recruiter.onboarding_started_at)
        : null;
      if (!startedAt || Number.isNaN(startedAt.getTime())) {
        skipped += 1;
        continue;
      }

      const daysSinceStart = Math.floor(
        (now.getTime() - startedAt.getTime()) / (1000 * 60 * 60 * 24),
      );

      const matchedStep = STEP_DAYS.find((stepDay) => daysSinceStart === stepDay);
      if (matchedStep === undefined) {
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

      const ctaPath =
        matchedStep === 0
          ? "/dashboard/recruiter/profile"
          : matchedStep === 2
            ? "/dashboard/recruiter/applications"
            : "/dashboard/recruiter/jobs";

      const email = renderRecruiterOnboardingEmail({
        recruiterName:
          recruiter.full_name || userRow?.display_name || recipientEmail.split("@")[0] || "Recruiter",
        dayOffset: matchedStep,
        ctaUrl: `${appBaseUrl()}${ctaPath}`,
      });

      const idempotencyKey = `recruiter:${recruiter.user_id}:day${matchedStep}`;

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
              day_offset: matchedStep,
              onboarding_started_at: recruiter.onboarding_started_at,
              has_company_id: Boolean(recruiter.company_id),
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
      console.error("Onboarding email send failed", {
        user_id: recruiter.user_id,
        error: message,
      });
    }
  }

  return { ok: true, processed, sent, skipped, failed };
}
