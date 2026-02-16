import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_candidate_shortlisted",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const candidateName = String(p.candidateName || "Candidate");
      const jobTitle = String(p.jobTitle || "the role");
      const companyName = String(p.companyName || "your company");
      const candidateStatusUrl = String(p.candidateStatusUrl || "#");

      const subject = `${candidateName} invited for ${jobTitle} interview`;
      const { html, text } = renderBrandedEmail({
        preheader: `${candidateName} has been invited to interview.`,
        title: "Candidate shortlisted",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `You shortlisted <strong>${candidateName}</strong> for <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`,
          "An AI interview invitation has been sent. You will be notified once it is completed.",
        ],
        ctaLabel: "Track Candidate Status",
        ctaUrl: candidateStatusUrl,
      });
      return {
        subject,
        html,
        text,
        templateVersion: "recruiter-candidate-shortlisted.v1",
      };
    },
  })
);
