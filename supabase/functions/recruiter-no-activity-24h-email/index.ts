import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_no_activity_24h",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const platformName = String(p.platformName || "TalenHire");
      const companyName = String(p.companyName || "your company");
      const setupJobUrl = String(p.setupJobUrl || "#");

      const subject = `${firstName}, ready to start your first AI interview?`;
      const { html, text } = renderBrandedEmail({
        preheader: "You are minutes away from automated screening.",
        title: "Quick reminder to launch your first role",
        greeting: `Hi ${firstName},`,
        paragraphs: [
          `We noticed you signed up for <strong>${platformName}</strong> but have not created a job yet.`,
          `If you are hiring at <strong>${companyName}</strong>, you are 2-3 minutes away from automating your first screening round.`,
        ],
        bullets: ["Create the job", "Enable AI interview", "Share the candidate link"],
        ctaLabel: "Set Up Your First Job",
        ctaUrl: setupJobUrl,
      });
      return { subject, html, text, templateVersion: "recruiter-no-activity-24h.v1" };
    },
  })
);
