import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_low_credits_alert",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const companyName = String(p.companyName || "your company");
      const creditsRemaining = Number(p.creditsRemaining ?? p.credits_remaining ?? 0);
      const rechargeUrl = String(p.rechargeUrl || "#");

      const subject = `${firstName}, only ${creditsRemaining} credits left`;
      const { html, text } = renderBrandedEmail({
        preheader: "Avoid interview interruptions due to low balance.",
        title: "Low credits alert",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `You currently have <strong>${creditsRemaining}</strong> credits remaining for <strong>${companyName}</strong>.`,
          "If credits run out, candidates cannot start new interview attempts.",
        ],
        ctaLabel: "Recharge Credits",
        ctaUrl: rechargeUrl,
      });
      return { subject, html, text, templateVersion: "recruiter-low-credits-alert.v1" };
    },
  })
);
