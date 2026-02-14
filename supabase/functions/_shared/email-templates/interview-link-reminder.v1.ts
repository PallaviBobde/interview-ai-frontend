import type { InterviewLinkReminderPayload, RenderedEmail } from "../email-types.ts";

export const INTERVIEW_LINK_REMINDER_TEMPLATE_VERSION = "interview-link-reminder.v1";

export function renderInterviewLinkReminderEmail(
  payload: InterviewLinkReminderPayload,
): RenderedEmail {
  const subjectPrefix = payload.reminderStage === "24h" ? "Reminder" : "Final reminder";
  const subject = `${subjectPrefix}: complete your ${payload.jobTitle} interview`;
  const html = `
    <h2>${subjectPrefix}: your interview is waiting</h2>
    <p>Hi ${payload.candidateName},</p>
    <p>Your interview for <strong>${payload.jobTitle}</strong> at <strong>${payload.companyName}</strong> is still pending.</p>
    <p><a href="${payload.interviewUrl}">Continue to interview</a></p>
  `;
  const text =
    `${subjectPrefix}: ${payload.candidateName}, your ${payload.jobTitle} interview at ${payload.companyName} is still pending. ` +
    `Open link: ${payload.interviewUrl}`;

  return {
    subject,
    html,
    text,
    templateVersion: INTERVIEW_LINK_REMINDER_TEMPLATE_VERSION,
  };
}
