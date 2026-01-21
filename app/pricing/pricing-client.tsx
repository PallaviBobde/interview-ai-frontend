"use client";

import { useRouter } from "next/navigation";

const PRICING_PLANS = [
  {
    title: "Starter",
    price: "₹2,000",
    credits: 10,
    features: [
      "10 interview credits",
      "AI-generated questions",
      "AI evaluation & scoring",
      "Integrity tracking included",
      "Credits never expire",
    ],
  },
  {
    title: "Pro",
    price: "₹5,000",
    credits: 30,
    highlighted: true,
    features: [
      "30 interview credits",
      "AI-generated questions",
      "Detailed AI evaluation",
      "Integrity & behavior analysis",
      "Priority support",
      "Credits never expire",
    ],
  },
  {
    title: "Custom",
    price: "Custom",
    isCustom: true,
    features: [
      "100+ interview credits",
      "Volume-based pricing",
      "Dedicated onboarding",
      "Priority support",
    ],
  },
];

export default function PricingClient() {
  const router = useRouter();

  const handleBuyCredits = async (credits?: number) => {
    if (!credits) {
      router.push("/contact");
      return;
    }

    const res = await fetch("/api/recruiter/add-credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits }),
    });

    if (res.status === 401) {
      router.push("/auth/login?role=recruiter");
      return;
    }

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Something went wrong");
      return;
    }

    router.push("/recruiter/dashboard");
  };

  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-6xl mx-auto text-center mb-16">
        <h1 className="text-5xl font-bold mb-4">Simple, Transparent Pricing</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Pay only when you interview a candidate. No subscriptions. No
          contracts.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {PRICING_PLANS.map((plan, i) => (
          <PricingCard
            key={i}
            {...plan}
            onBuy={handleBuyCredits}
          />
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-gray-500">
        1 interview = 1 credit • Credits never expire
      </p>
    </div>
  );
}

function PricingCard({
  title,
  price,
  features,
  highlighted,
  isCustom,
  credits,
  onBuy,
}: any) {
  return (
    <div
      className={`p-8 rounded-sm border bg-white text-left ${
        highlighted
          ? "border-blue-600 shadow-xl scale-[1.03]"
          : "border-gray-200"
      }`}
    >
      <h3 className="text-2xl font-bold mb-2">{title}</h3>
      <div className="text-4xl font-bold mb-6 text-blue-600">{price}</div>

      <ul className="space-y-3 text-gray-600 mb-8">
        {features.map((f: string, i: number) => (
          <li key={i}>✓ {f}</li>
        ))}
      </ul>

      <button
        onClick={() => onBuy(credits)}
        className={`w-full py-3 font-semibold rounded-sm transition ${
          highlighted
            ? "bg-blue-600 text-white hover:bg-blue-700"
            : "bg-gray-900 text-white hover:bg-gray-800"
        }`}
      >
        {isCustom ? "Contact Sales" : "Buy Credits"}
      </button>
    </div>
  );
}
