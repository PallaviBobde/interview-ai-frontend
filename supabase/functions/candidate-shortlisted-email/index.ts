import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv, appBaseUrl } from "../_shared/resend-client.ts";
import { renderCandidateShortlistedEmail } from "../_shared/email-templates/candidate-shortlisted.v1.ts";

const EVENT_TYPE = "candidate_shortlisted";
const BATCH_SIZE = 50;

Deno.serve(async () => {
  const result = await processCandidateShortlistedQueue();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Candidate Shortlisted lifecycle:
 * event -> trigger on job_application.application_status -> email_dispatch_queue row -> this function -> email_logs
 *
 * Trigger condition: DB trigger inserts queue row when job_application status becomes "shortlisted".
 * Recipient resolution: queue.recipient_user_id -> users.email (fallback auth user email).
 * Template: candidate-shortlisted.v1
 * Why sent: candidate must receive interview access immediately after shortlist.
 * Idempotency: event_type + "job_application:<application_id>" unique in email_logs.
 * Logging: insert queued log, then update to sent/failed.
 * Fail-safe: queue row marked failed with error, no exception breaks other rows.
 */
async function processCandidateShortlistedQueue() {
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
        retry_count: 1,
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id, entity_id, recipient_user_id")
      .maybeSingle();

    if (!claimed) {
      continue;
    }

    try {
      const applicationId = Number(claimed.entity_id);
      if (!Number.isFinite(applicationId)) {
        throw new Error(`Invalid application id: ${claimed.entity_id}`);
      }

      const { data: application, error: appError } = await supabaseAdmin
        .from("job_application")
        .select(
          `
          id,
          candidate_id,
          job_posting (
            id,
            title,
            companies ( name )
          )
        `,
        )
        .eq("id", applicationId)
        .maybeSingle();

      if (appError || !application) {
        throw new Error("Shortlisted application not found");
      }

      const jobPosting = Array.isArray(application.job_posting)
        ? application.job_posting[0]
        : application.job_posting;

      const { data: interview } = await supabaseAdmin
        .from("job_interview")
        .select("id, status")
        .eq("job_posting_id", jobPosting?.id)
        .maybeSingle();

      if (!interview?.id || interview.status !== "active") {
        throw new Error("Active interview not found for shortlisted application");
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

      const { data: profile } = await supabaseAdmin
        .from("candidate_profile")
        .select("first_name, last_name")
        .eq("user_id", application.candidate_id)
        .maybeSingle();

      const candidateName =
        [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
        userRow?.display_name ||
        recipientEmail.split("@")[0] ||
        "Candidate";

      const company = Array.isArray(jobPosting?.companies)
        ? jobPosting?.companies[0]
        : jobPosting?.companies;

      const email = renderCandidateShortlistedEmail({
        candidateName,
        jobTitle: jobPosting?.title ?? "your role",
        companyName: company?.name ?? "the hiring company",
        interviewUrl: `${appBaseUrl()}/interviews/${interview.id}?applicationId=${application.id}`,
      });

      const idempotencyKey = `job_application:${application.id}`;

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
              queue_id: claimed.id,
              application_id: application.id,
              interview_id: interview.id,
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
