// @ts-expect-error Deno edge functions use npm: specifiers that Next.js TypeScript cannot resolve.
import { createClient } from "npm:@supabase/supabase-js@2";

declare const Deno: {
  env: {
    get: (name: string) => string | undefined;
  };
};

type QueueRow = {
  id: number;
  entity_table: string;
  entity_id: string;
  recipient_user_id: string;
  payload: Record<string, unknown> | null;
  retry_count: number;
};

type UserRow = {
  email: string;
  display_name: string | null;
};

type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
  templateVersion: string;
};

type RenderFn = (args: {
  row: QueueRow;
  user: UserRow;
}) => Promise<RenderedEmail> | RenderedEmail;

type WorkerConfig = {
  eventType: string;
  render: RenderFn;
};

const MAX_BATCH = 20;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function getEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

function getUserName(user: UserRow): string {
  return user.display_name?.trim() || "there";
}

async function markRow(
  supabase: ReturnType<typeof createClient>,
  rowId: number,
  values: Record<string, unknown>,
) {
  await supabase
    .from("email_dispatch_queue")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", rowId);
}

async function writeLog(
  supabase: ReturnType<typeof createClient>,
  input: {
    eventType: string;
    rowId: number;
    userId: string;
    recipientEmail: string;
    status: "sent" | "failed";
    templateVersion: string;
    subject?: string;
    providerMessageId?: string;
    errorMessage?: string;
    metadata?: Record<string, unknown>;
  },
) {
  await supabase.from("email_logs").upsert(
    {
      event_type: input.eventType,
      idempotency_key: `${input.eventType}:${input.rowId}`,
      recipient_user_id: input.userId,
      recipient_email: input.recipientEmail,
      status: input.status,
      template_version: input.templateVersion,
      subject: input.subject ?? null,
      provider: "resend",
      provider_message_id: input.providerMessageId ?? null,
      error_message: input.errorMessage ?? null,
      metadata: input.metadata ?? {},
      attempted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "event_type,idempotency_key" },
  );
}

async function sendViaResend(
  apiKey: string,
  emailFrom: string,
  to: string,
  subject: string,
  html: string,
  text: string,
) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (body as { message?: string }).message || `Resend failed with ${res.status}`;
    throw new Error(msg);
  }
  return (body as { id?: string }).id || null;
}

export async function runEventWorker(req: Request, config: WorkerConfig) {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const serviceRoleKey = getEnv("SERVICE_ROLE_KEY").trim();
  const authHeader = (req.headers.get("Authorization") || "").trim();
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const apiKeyHeader = (req.headers.get("apikey") || "").trim();

  if (bearerToken !== serviceRoleKey && apiKeyHeader !== serviceRoleKey) {
    return json({ error: "Unauthorized" }, 401);
  }

  const supabaseUrl = getEnv("SUPABASE_URL");
  const resendApiKey = getEnv("RESEND_API_KEY");
  const emailFrom = getEnv("EMAIL_FROM");
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const { data: rows, error } = await supabase
    .from("email_dispatch_queue")
    .select("id, entity_table, entity_id, recipient_user_id, payload, retry_count")
    .eq("event_type", config.eventType)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(MAX_BATCH);

  if (error) return json({ error: error.message }, 500);
  if (!rows || rows.length === 0) return json({ ok: true, processed: 0 });

  let processed = 0;
  let failed = 0;

  for (const row of rows as QueueRow[]) {
    const { data: lockRow } = await supabase
      .from("email_dispatch_queue")
      .update({
        status: "processing",
        locked_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (!lockRow) continue;

    try {
      const { data: user, error: userError } = await supabase
        .from("users")
        .select("email, display_name")
        .eq("id", row.recipient_user_id)
        .single();

      if (userError || !user?.email) {
        throw new Error("Recipient user/email not found");
      }

      const rendered = await config.render({
        row,
        user: { email: user.email, display_name: getUserName(user) },
      });

      const providerMessageId = await sendViaResend(
        resendApiKey,
        emailFrom,
        user.email,
        rendered.subject,
        rendered.html,
        rendered.text,
      );

      await writeLog(supabase, {
        eventType: config.eventType,
        rowId: row.id,
        userId: row.recipient_user_id,
        recipientEmail: user.email,
        status: "sent",
        templateVersion: rendered.templateVersion,
        subject: rendered.subject,
        providerMessageId: providerMessageId ?? undefined,
      });

      await markRow(supabase, row.id, {
        status: "processed",
        processed_at: new Date().toISOString(),
        last_error: null,
      });
      processed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      const retryCount = (row.retry_count || 0) + 1;

      const { data: user } = await supabase
        .from("users")
        .select("email")
        .eq("id", row.recipient_user_id)
        .maybeSingle();

      await writeLog(supabase, {
        eventType: config.eventType,
        rowId: row.id,
        userId: row.recipient_user_id,
        recipientEmail: user?.email || "unknown@example.com",
        status: "failed",
        templateVersion: `${config.eventType}.v1`,
        errorMessage: message,
      });

      await markRow(supabase, row.id, {
        status: retryCount >= 5 ? "failed" : "pending",
        retry_count: retryCount,
        last_error: message,
        locked_at: null,
      });
      failed += 1;
    }
  }

  return json({ ok: true, processed, failed });
}
