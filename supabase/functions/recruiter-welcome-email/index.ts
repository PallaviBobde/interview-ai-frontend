import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_welcome",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const platformName = String(p.platformName || "TalenHire");
      const companyName = String(p.companyName || "your company");
      const createJobUrl = String(p.createJobUrl || "#");

      const subject = `Welcome ${firstName} - Let us set up your first AI interview`;
      const { html, text } = renderBrandedEmail({
        preheader: "Set up your first AI interview in minutes.",
        title: `Welcome ${firstName}`,
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `Great to have you on board at <strong>${platformName}</strong>.`,
          `You can now start screening candidates at <strong>${companyName}</strong> using AI-powered interviews without scheduling overhead.`,
          `Most teams complete first setup in under 3 minutes. 1 credit = 1 candidate interview attempt.`,
        ],
        bullets: [
          "Create a job",
          "Enable AI interview",
          "Shortlist candidates",
          "Receive structured evaluation reports",
        ],
        ctaLabel: "Create Your First Job",
        ctaUrl: createJobUrl,
      });
      return { subject, html, text, templateVersion: "recruiter-welcome.v1" };
    },
  })
);
