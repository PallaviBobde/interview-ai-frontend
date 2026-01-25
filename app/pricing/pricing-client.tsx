"use client";

import { useRouter } from "next/navigation";
import {
  CheckCircleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import Button from "../components/ui/Button";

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

    router.push("/dashboard/recruiter");
  };

  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      {/* Heading */}
      <div className="max-w-6xl mx-auto text-center mb-20">
        <h1 className="text-5xl font-bold mb-6 text-gray-900">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Pay only when you interview a candidate. No subscriptions. No long-term
          contracts.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {PRICING_PLANS.map((plan, i) => (
          <PricingCard key={i} {...plan} onBuy={handleBuyCredits} />
        ))}
      </div>

      {/* Footer Note */}
      <p className="mt-12 text-center text-sm text-gray-500">
        1 interview = 1 credit • Credits never expire
      </p>
    </div>
  );
}

/* ---------------- CARD ---------------- */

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
      className={`relative p-8 rounded-2xl bg-white text-left transition-all ${
        highlighted
          ? "border-2 border-[#39b7fb] shadow-xl scale-[1.03]"
          : "border border-gray-200 shadow-sm hover:shadow-lg"
      }`}
    >
      {/* Highlight Badge */}
      {highlighted && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#39b7fb] text-white px-4 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <SparklesIcon className="w-4 h-4" />
          Most Popular
        </div>
      )}

      {/* Title */}
      <h3 className="text-2xl font-bold mb-2 text-gray-900">{title}</h3>

      {/* Price */}
      <div className="text-4xl font-bold mb-6 text-[#39b7fb]">
        {price}
      </div>

      {/* Features */}
      <ul className="space-y-3 text-gray-600 mb-8">
        {features.map((f: string, i: number) => (
          <li key={i} className="flex items-start gap-2">
            <CheckCircleIcon className="w-5 h-5 text-[#39b7fb] mt-0.5" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {/* CTA */}
      <Button  onClick={() => onBuy(credits)}
        className={`w-full py-3 font-semibold rounded-xl transition ${
          highlighted
            ? "bg-[#39b7fb] text-white hover:bg-[#2aaae9]"
            : "bg-gray-900 text-white hover:bg-gray-800"
        }`}>{isCustom ? "Contact Sales" : "Buy Credits"}</Button>
    </div>
  );
}
