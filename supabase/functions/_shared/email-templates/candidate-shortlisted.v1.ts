import type { CandidateShortlistedPayload, RenderedEmail } from "../email-types.ts";

export const CANDIDATE_SHORTLISTED_TEMPLATE_VERSION = "candidate-shortlisted.v1";

export function renderCandidateShortlistedEmail(
  payload: CandidateShortlistedPayload,
): RenderedEmail {
  const subject = `You're shortlisted for ${payload.jobTitle}`;
  const html = `
    <h2>Great news, ${payload.candidateName}!</h2>
    <p>You have been shortlisted for <strong>${payload.jobTitle}</strong> at <strong>${payload.companyName}</strong>.</p>
    <p>Your next step is the AI interview. Use the link below to start when you are ready.</p>
    <p><a href="${payload.interviewUrl}">Start interview</a></p>
  `;
  const text =
    `Great news, ${payload.candidateName}! ` +
    `You are shortlisted for ${payload.jobTitle} at ${payload.companyName}. ` +
    `Start your AI interview: ${payload.interviewUrl}`;

  return {
    subject,
    html,
    text,
    templateVersion: CANDIDATE_SHORTLISTED_TEMPLATE_VERSION,
  };
}
