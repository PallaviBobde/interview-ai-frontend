"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CheckCircleIcon, SparklesIcon } from "@heroicons/react/24/outline";
import Button from "../components/ui/Button";
import { supabase } from "../../lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabase";

/* ---------------- CONFIG ---------------- */

const PRICE_PER_CREDIT = 150;
const MIN_CUSTOM_CREDITS = 35;
const MIN_CUSTOM_AMOUNT = MIN_CUSTOM_CREDITS * PRICE_PER_CREDIT; // ₹5250

/* ---------------- DATA ---------------- */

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

/* ---------------- PAGE ---------------- */

export default function PricingClient() {
  const router = useRouter();

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const handleBuyCredits = async (credits, planType) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/auth/login?role=recruiter");
      return;
    }

    const amount =
      planType === "starter" ? 2000 : planType === "pro" ? 5000 : credits * 150;

    const res = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
       },
      body: JSON.stringify({ planType, credits }),
    });

    const order = await res.json();

    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: "INR",
      name: "TalenHire " + planType,
      description: "Interview Credits",
      order_id: order.orderId,
      handler: async function (response) {
        await fetch("/api/payments/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            ...response,
            credits,
            planType,
          }),
        });

        router.push("/dashboard/recruiter");
      },
      theme: { color: "#39b7fb" },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-24 px-4 text-gray-700">
      <div className="max-w-6xl mx-auto text-center mb-20">
        <h1 className="text-5xl font-bold mb-6 text-gray-900">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Pay only when you interview a candidate. No subscriptions. No
          long-term contracts.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {PRICING_PLANS.map((plan, i) => (
          <PricingCard key={i} {...plan} onBuy={handleBuyCredits} />
        ))}
      </div>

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
  const [customCredits, setCustomCredits] = useState<number | "">("");

  const calculatedPrice = useMemo(() => {
    if (!isCustom || !customCredits) return null;
    if (customCredits < MIN_CUSTOM_CREDITS) return null;
    return customCredits * PRICE_PER_CREDIT;
  }, [customCredits, isCustom]);

  const isCustomInvalid =
    isCustom && (!customCredits || customCredits < MIN_CUSTOM_CREDITS);

  return (
    <div
      className={`relative p-8 rounded-2xl bg-white ${
        highlighted
          ? "border-2 border-[#39b7fb] shadow-xl scale-[1.03]"
          : "border border-gray-200 shadow-sm hover:shadow-lg"
      }`}
    >
      {highlighted && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#39b7fb] text-white px-4 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <SparklesIcon className="w-4 h-4" />
          Most Popular
        </div>
      )}

      <h3 className="text-2xl font-bold mb-2 text-gray-900">{title}</h3>

      <div className="text-4xl font-bold mb-6 text-[#39b7fb]">
        {isCustom ? (calculatedPrice ? `₹${calculatedPrice}` : "—") : price}
      </div>

      {isCustom && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-600 mb-2">
            Number of interview credits
          </label>

          <input
            type="number"
            min={MIN_CUSTOM_CREDITS}
            placeholder={`Minimum ${MIN_CUSTOM_CREDITS} interview credits required`}
            value={customCredits}
            onChange={(e) =>
              setCustomCredits(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
            className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-[#39b7fb]"
          />

          {calculatedPrice && (
            <p className="mt-2 text-sm text-gray-500">
              You’ll get <span className="font-semibold">{customCredits}</span>{" "}
              interview credits
            </p>
          )}

          {customCredits && customCredits < MIN_CUSTOM_CREDITS && (
            <p className="mt-2 text-sm text-red-500">
              Minimum {MIN_CUSTOM_CREDITS} interview credits required
            </p>
          )}
        </div>
      )}

      <ul className="space-y-3 text-gray-600 mb-8">
        {features.map((f: string, i: number) => (
          <li key={i} className="flex gap-2">
            <CheckCircleIcon className="w-5 h-5 text-[#39b7fb]" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      <Button
        disabled={isCustomInvalid}
        onClick={() =>
          isCustom
            ? onBuy(customCredits, "custom")
            : title === "Starter"
              ? onBuy(credits, "starter")
              : onBuy(credits, "pro")
        }
        className={`w-full py-3 font-semibold ${
          highlighted
            ? "bg-[#39b7fb] text-white hover:bg-[#2aaae9]"
            : "bg-gray-900 text-white hover:bg-gray-800"
        } disabled:opacity-50`}
      >
        {isCustom ? "Buy Custom Credits" : "Buy Credits"}
      </Button>
    </div>
  );
}
