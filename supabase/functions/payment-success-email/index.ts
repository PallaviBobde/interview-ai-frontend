import { supabaseAdmin } from "../_shared/supabase-admin.ts";
import { resend, senderFromEnv } from "../_shared/resend-client.ts";
import { renderPaymentSuccessEmail } from "../_shared/email-templates/payment-success.v1.ts";

const EVENT_TYPE = "payment_success";
const BATCH_SIZE = 50;

Deno.serve(async () => {
  const result = await processPaymentSuccessQueue();
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

/**
 * Payment Success lifecycle:
 * event -> trigger on payments.status=paid -> email_dispatch_queue -> this function -> email_logs
 *
 * Trigger condition: DB trigger inserts queue row when payments row transitions to "paid".
 * Recipient resolution: payments.user_id -> users.email (fallback auth user email).
 * Template: payment-success.v1
 * Why sent: confirms monetary transaction and credit top-up.
 * Idempotency: event_type + "payments:<payment_id>".
 * Logging: insert queued record, then update to sent/failed.
 * Error behavior: queue row marked failed; no crash for batch.
 */
async function processPaymentSuccessQueue() {
  const { data: queueRows, error: queueError } = await supabaseAdmin
    .from("email_dispatch_queue")
    .select("id, entity_id")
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
      const paymentId = Number(claimed.entity_id);
      if (!Number.isFinite(paymentId)) {
        throw new Error(`Invalid payment id: ${claimed.entity_id}`);
      }

      const { data: payment, error: paymentError } = await supabaseAdmin
        .from("payments")
        .select("id, user_id, plan_type, credits, amount, status, razorpay_payment_id")
        .eq("id", paymentId)
        .maybeSingle();

      if (paymentError || !payment || payment.status !== "paid") {
        throw new Error("Paid payment row not found");
      }

      const { data: userRow } = await supabaseAdmin
        .from("users")
        .select("id, email, display_name")
        .eq("id", payment.user_id)
        .maybeSingle();

      let recipientEmail = userRow?.email ?? null;
      if (!recipientEmail) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(
          payment.user_id,
        );
        recipientEmail = authUser?.user?.email ?? null;
      }
      if (!recipientEmail) {
        throw new Error("Recruiter email not found");
      }

      const email = renderPaymentSuccessEmail({
        recruiterName: userRow?.display_name || recipientEmail.split("@")[0] || "Recruiter",
        planType: payment.plan_type || "custom",
        credits: Number(payment.credits ?? 0),
        amount: Number(payment.amount ?? 0),
        currency: "INR",
        invoiceRef: payment.razorpay_payment_id || `payment-${payment.id}`,
      });

      const idempotencyKey = `payments:${payment.id}`;

      const { data: logInsert, error: logInsertError } = await supabaseAdmin
        .from("email_logs")
        .insert(
          {
            event_type: EVENT_TYPE,
            idempotency_key: idempotencyKey,
            recipient_user_id: payment.user_id,
            recipient_email: recipientEmail,
            status: "queued",
            template_version: email.templateVersion,
            subject: email.subject,
            metadata: {
              queue_id: claimed.id,
              payment_id: payment.id,
              plan_type: payment.plan_type,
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
