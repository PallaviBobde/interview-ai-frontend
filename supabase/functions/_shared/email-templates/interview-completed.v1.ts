import type { InterviewCompletedPayload, RenderedEmail } from "../email-types.ts";

export const INTERVIEW_COMPLETED_TEMPLATE_VERSION = "interview-completed.v1";

export function renderInterviewCompletedEmail(
  payload: InterviewCompletedPayload,
): RenderedEmail {
  const subject = `Interview completed: ${payload.interviewTitle}`;
  const html = `
    <h2>Interview submitted successfully</h2>
    <p>Hi ${payload.candidateName}, your interview for <strong>${payload.interviewTitle}</strong> has been recorded.</p>
    <p>You can review updates here:</p>
    <p><a href="${payload.feedbackUrl}">View status</a></p>
  `;
  const text =
    `Hi ${payload.candidateName}, your interview for ${payload.interviewTitle} is complete. ` +
    `Track updates here: ${payload.feedbackUrl}`;

  return {
    subject,
    html,
    text,
    templateVersion: INTERVIEW_COMPLETED_TEMPLATE_VERSION,
  };
}
