import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_job_created",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const companyName = String(p.companyName || "your company");
      const jobTitle = String(p.jobTitle || p.job_title || "your role");
      const enableInterviewUrl = String(p.enableInterviewUrl || "#");

      const subject = `${firstName}, your job ${jobTitle} is ready`;
      const { html, text } = renderBrandedEmail({
        preheader: "Next step: enable AI interview for this role.",
        title: "Job created successfully",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `Your job posting for "<strong>${jobTitle}</strong>" at <strong>${companyName}</strong> has been created.`,
          "Enable AI interview now so candidates can start first-round screening instantly.",
        ],
        bullets: ["Candidates can apply", "You can shortlist quickly", "AI handles structured first-round evaluation"],
        ctaLabel: "Enable AI Interview",
        ctaUrl: enableInterviewUrl,
      });
      return { subject, html, text, templateVersion: "recruiter-job-created.v1" };
    },
  })
);
