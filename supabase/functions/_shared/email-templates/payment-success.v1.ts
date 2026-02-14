import type { PaymentSuccessPayload, RenderedEmail } from "../email-types.ts";

export const PAYMENT_SUCCESS_TEMPLATE_VERSION = "payment-success.v1";

export function renderPaymentSuccessEmail(
  payload: PaymentSuccessPayload,
): RenderedEmail {
  const subject = `Payment received: ${payload.credits} credits added`;
  const html = `
    <h2>Payment successful</h2>
    <p>Hi ${payload.recruiterName},</p>
    <p>We received your payment for the <strong>${payload.planType}</strong> plan.</p>
    <ul>
      <li>Credits added: <strong>${payload.credits}</strong></li>
      <li>Amount: <strong>${payload.currency} ${payload.amount}</strong></li>
      <li>Reference: <strong>${payload.invoiceRef}</strong></li>
    </ul>
  `;
  const text =
    `Payment successful. ${payload.credits} credits were added to your account. ` +
    `Amount: ${payload.currency} ${payload.amount}. Reference: ${payload.invoiceRef}.`;

  return {
    subject,
    html,
    text,
    templateVersion: PAYMENT_SUCCESS_TEMPLATE_VERSION,
  };
}
