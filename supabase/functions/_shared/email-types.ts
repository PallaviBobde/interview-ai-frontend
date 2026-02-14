export type EmailStatus = "queued" | "sent" | "failed" | "skipped";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  templateVersion: string;
}

export interface CandidateShortlistedPayload {
  candidateName: string;
  jobTitle: string;
  companyName: string;
  interviewUrl: string;
}

export interface InterviewCompletedPayload {
  candidateName: string;
  interviewTitle: string;
  feedbackUrl: string;
}

export interface InterviewLinkReminderPayload {
  candidateName: string;
  jobTitle: string;
  companyName: string;
  interviewUrl: string;
  reminderStage: "24h" | "72h";
}

export interface PaymentSuccessPayload {
  recruiterName: string;
  planType: string;
  credits: number;
  amount: number;
  currency: string;
  invoiceRef: string;
}

export interface TrialEndingReminderPayload {
  recruiterName: string;
  trialEndsAtIso: string;
  daysRemaining: number;
  upgradeUrl: string;
}

export interface RecruiterOnboardingPayload {
  recruiterName: string;
  dayOffset: number;
  ctaUrl: string;
}
