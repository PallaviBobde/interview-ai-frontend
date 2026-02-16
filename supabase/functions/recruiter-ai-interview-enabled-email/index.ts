import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_ai_interview_enabled",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const companyName = String(p.companyName || "your company");
      const jobTitle = String(p.jobTitle || p.job_title || "your role");
      const interviewLink = String(p.interviewLink || "#");
      const dashboardUrl = String(p.dashboardUrl || "#");

      const subject = `AI interview is live for ${jobTitle}`;
      const { html, text } = renderBrandedEmail({
        preheader: "Your AI interview is active and shareable.",
        title: "AI interview is now live",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `Your AI interview for "<strong>${jobTitle}</strong>" at <strong>${companyName}</strong> is active.`,
          `Share this candidate link: <a href="${interviewLink}">${interviewLink}</a>`,
          "You will receive updates as soon as candidates complete their interview.",
        ],
        ctaLabel: "View Dashboard",
        ctaUrl: dashboardUrl,
      });
      return {
        subject,
        html,
        text,
        templateVersion: "recruiter-ai-interview-enabled.v1",
      };
    },
  })
);
