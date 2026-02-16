import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_credits_exhausted",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const companyName = String(p.companyName || "your company");
      const buyCreditsUrl = String(p.buyCreditsUrl || "#");

      const subject = "Interviews paused - No credits remaining";
      const { html, text } = renderBrandedEmail({
        preheader: "New candidate interviews are paused until recharge.",
        title: "No credits remaining",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `Your interview credits for <strong>${companyName}</strong> are exhausted.`,
          "New candidates will not be able to start interviews until you recharge.",
        ],
        ctaLabel: "Buy More Credits",
        ctaUrl: buyCreditsUrl,
      });
      return {
        subject,
        html,
        text,
        templateVersion: "recruiter-credits-exhausted.v1",
      };
    },
  })
);
