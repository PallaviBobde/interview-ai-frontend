import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_interview_completed",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const candidateName = String(p.candidateName || "Candidate");
      const jobTitle = String(p.jobTitle || "the role");
      const score = p.score as number | undefined;
      const creditsRemaining = p.creditsRemaining as number | undefined;
      const reportUrl = String(p.reportUrl || "#");

      const subject = `${candidateName} completed the AI interview`;
      const metrics: string[] = [];
      if (score !== undefined) metrics.push(`AI Score: ${score}/100`);
      if (creditsRemaining !== undefined) metrics.push(`Remaining Credits: ${creditsRemaining}`);
      const { html, text } = renderBrandedEmail({
        preheader: `${candidateName} completed the interview for ${jobTitle}.`,
        title: "Interview completed",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `${candidateName} has completed the AI interview for <strong>${jobTitle}</strong>.`,
          "You can now review skill analysis, communication insights, and summary.",
        ],
        bullets: metrics,
        ctaLabel: "View Full Report",
        ctaUrl: reportUrl,
      });
      return {
        subject,
        html,
        text,
        templateVersion: "recruiter-interview-completed.v1",
      };
    },
  })
);
