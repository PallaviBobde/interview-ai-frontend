import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { runEventWorker } from "../_shared/email-worker.ts";
import { renderBrandedEmail } from "../_shared/email-layout.ts";

serve((req) =>
  runEventWorker(req, {
    eventType: "recruiter_weekly_summary",
    render: ({ row, user }) => {
      const p = row.payload || {};
      const firstName = String(p.firstName || user.display_name || "there");
      const companyName = String(p.companyName || "your company");
      const interviewsCount = Number(p.interviewsCount ?? 0);
      const shortlistedCount = Number(p.shortlistedCount ?? 0);
      const creditsUsed = Number(p.creditsUsed ?? 0);
      const creditsRemaining = Number(p.creditsRemaining ?? 0);
      const dashboardUrl = String(p.dashboardUrl || "#");

      const subject = `${firstName}, here is your weekly hiring summary`;
      const { html, text } = renderBrandedEmail({
        preheader: "Your weekly hiring metrics at a glance.",
        title: "Weekly hiring summary",
        greeting: `Hi ${firstName},`,
        paragraphs: [`Here is what happened at <strong>${companyName}</strong> this week:`],
        bullets: [
          `Interviews Conducted: ${interviewsCount}`,
          `Candidates Shortlisted: ${shortlistedCount}`,
          `Credits Used: ${creditsUsed}`,
          `Credits Remaining: ${creditsRemaining}`,
        ],
        ctaLabel: "Go to Dashboard",
        ctaUrl: dashboardUrl,
      });
      return { subject, html, text, templateVersion: "recruiter-weekly-summary.v1" };
    },
  })
);
