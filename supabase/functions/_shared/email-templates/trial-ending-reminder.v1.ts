import type { TrialEndingReminderPayload, RenderedEmail } from "../email-types.ts";

export const TRIAL_ENDING_TEMPLATE_VERSION = "trial-ending-reminder.v1";

export function renderTrialEndingReminderEmail(
  payload: TrialEndingReminderPayload,
): RenderedEmail {
  const subject = `Your trial ends in ${payload.daysRemaining} day(s)`;
  const html = `
    <h2>Your trial is ending soon</h2>
    <p>Hi ${payload.recruiterName}, your trial ends on <strong>${payload.trialEndsAtIso}</strong>.</p>
    <p>Upgrade to keep posting jobs, shortlisting candidates, and running AI interviews without interruption.</p>
    <p><a href="${payload.upgradeUrl}">Upgrade now</a></p>
  `;
  const text =
    `Hi ${payload.recruiterName}, your trial ends on ${payload.trialEndsAtIso}. ` +
    `Upgrade here: ${payload.upgradeUrl}`;

  return {
    subject,
    html,
    text,
    templateVersion: TRIAL_ENDING_TEMPLATE_VERSION,
  };
}
