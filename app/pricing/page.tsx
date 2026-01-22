import PricingClient from "./pricing-client";

export const metadata = {
  title: "Pricing | TalenHire",
  description:
    "Simple, pay-per-interview pricing. Buy interview credits with no subscriptions.",
};

export default function PricingPage() {
  return <PricingClient />;
}
