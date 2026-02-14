import type { RecruiterOnboardingPayload, RenderedEmail } from "../email-types.ts";

export const RECRUITER_ONBOARDING_TEMPLATE_VERSION = "recruiter-onboarding.v1";

function getStepContent(dayOffset: number) {
  if (dayOffset <= 0) {
    return {
      subject: "Welcome to TalenHire: set up your first role",
      body: "Complete your profile and create your first job in minutes.",
      cta: "Set up profile",
    };
  }

  if (dayOffset <= 2) {
    return {
      subject: "Next step: shortlist candidates faster",
      body: "Review incoming applications and shortlist top candidates to unlock interview flow.",
      cta: "Review applications",
    };
  }

  return {
    subject: "Activate AI interviews for faster hiring",
    body: "Enable AI interviews and move candidates through screening with less manual effort.",
    cta: "Enable AI interviews",
  };
}

export function renderRecruiterOnboardingEmail(
  payload: RecruiterOnboardingPayload,
): RenderedEmail {
  const step = getStepContent(payload.dayOffset);
  const subject = step.subject;
  const html = `
    <h2>${step.subject}</h2>
    <p>Hi ${payload.recruiterName},</p>
    <p>${step.body}</p>
    <p><a href="${payload.ctaUrl}">${step.cta}</a></p>
  `;
  const text =
    `Hi ${payload.recruiterName}. ${step.body} Continue here: ${payload.ctaUrl}`;

  return {
    subject,
    html,
    text,
    templateVersion: RECRUITER_ONBOARDING_TEMPLATE_VERSION,
  };
}
