import { Resend } from "npm:resend@4.0.0";

const apiKey = Deno.env.get("RESEND_API_KEY");

if (!apiKey) {
  throw new Error("Missing RESEND_API_KEY");
}

export const resend = new Resend(apiKey);

export function senderFromEnv() {
  const sender = Deno.env.get("EMAIL_FROM");
  if (!sender) {
    throw new Error("Missing EMAIL_FROM");
  }
  return sender;
}

export function appBaseUrl() {
  return Deno.env.get("APP_BASE_URL") ?? "http://localhost:3000";
}
