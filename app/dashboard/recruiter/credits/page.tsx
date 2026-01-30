"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Button from "../../../components/ui/Button";
import Loader from "../../../components/common/Loader";
import {
  SparklesIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

/* ---------------- CONFIG ---------------- */

const PRICE_PER_CREDIT = 150;
const MIN_CUSTOM_CREDITS = 35;

/* ---------------- PRESET PLANS ---------------- */

const CREDIT_PLANS = [
  {
    title: "Starter",
    credits: 10,
    price: "₹2,000",
    description: "Occasional hiring",
  },
  {
    title: "Pro",
    credits: 30,
    price: "₹5,000",
    description: "Active hiring teams",
  },
];

/* ---------------- PAGE ---------------- */

export default function RecruiterCreditsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [creditsBalance, setCreditsBalance] = useState(0);
  const [totalCreditsAdded, setTotalCreditsAdded] = useState(0);
  const [customCredits, setCustomCredits] = useState<number | "">("");
  const [loading, setLoading] = useState(true);

  /* -------- FETCH CREDITS -------- */

  useEffect(() => {
    if (!user) return;

    const fetchCredits = async () => {
      const { data } = await supabase
        .from("recruiter_profile")
        .select("credits_balance, total_credits_added")
        .eq("user_id", user.id)
        .single();

      setCreditsBalance(data?.credits_balance || 0);
      setTotalCreditsAdded(data?.total_credits_added || 0);
      setLoading(false);
    };

    fetchCredits();
  }, [user]);

  /* -------- BUY CREDITS -------- */

  const buyCredits = async (
    credits: number,
    planType: "starter" | "pro" | "custom",
  ) => {
    const res = await fetch("/api/recruiter/add-credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits, planType }),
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

    router.refresh();
  };

  const customPrice = useMemo(() => {
    if (!customCredits || customCredits < MIN_CUSTOM_CREDITS) return null;
    return customCredits * PRICE_PER_CREDIT;
  }, [customCredits]);

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading credits..." />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-12">
      {/* HEADER */}
      <div>
        <h1 className="text-xl font-semibold text-gray-900">
          Manage Credits
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Credits are used for AI interview attempts across all your jobs.
        </p>
      </div>

      {/* CREDIT STATUS */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="mt-1 text-3xl font-semibold text-[#39b7fb]">
              {creditsBalance} credits
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Available for AI interview attempts
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-gray-500">Lifetime purchased</p>
            <p className="text-sm font-medium text-gray-700">
              {totalCreditsAdded} credits
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-gray-100 pt-4 text-sm text-gray-500">
          1 interview attempt consumes 1 credit. Credits never expire.
        </div>
      </div>

      {/* PURCHASE SECTION */}
      <div className="space-y-8">
        <h2 className="text-base font-semibold text-gray-900">
          Purchase Credits
        </h2>

        {/* 🔥 CUSTOM — PRIMARY */}
        <div className="relative bg-white border-2 border-[#39b7fb] rounded-3xl p-8 shadow-lg">
          <div className="absolute -top-4 left-6 bg-[#39b7fb] text-white px-4 py-1 rounded-full text-xs font-medium flex items-center gap-1">
            <SparklesIcon className="w-4 h-4" />
            Recommended for most teams
          </div>

          <h3 className="text-xl font-semibold text-gray-900">
            Custom Credits
          </h3>

          <p className="mt-1 text-sm text-gray-500 max-w-2xl">
            Choose exactly how many interviews you need. Ideal for growing
            teams, ongoing hiring, or unpredictable volumes.
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">
                Number of interview credits
              </label>

              <input
                type="number"
                min={MIN_CUSTOM_CREDITS}
                placeholder={`Minimum ${MIN_CUSTOM_CREDITS} credits`}
                value={customCredits}
                onChange={(e) =>
                  setCustomCredits(
                    e.target.value === "" ? "" : Number(e.target.value),
                  )
                }
                className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:ring-2 focus:ring-[#39b7fb] text-gray-700"
              />

              <p className="mt-2 text-xs text-gray-400">
                Minimum purchase: {MIN_CUSTOM_CREDITS} credits
              </p>
            </div>

            <div>
              {customPrice ? (
                <>
                  <p className="text-sm text-gray-500 mb-1">
                    Total payable
                  </p>
                  <p className="text-4xl font-bold text-[#39b7fb]">
                    ₹{customPrice}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-500">
                  Enter credits to see pricing
                </p>
              )}
            </div>
          </div>

          <Button
            disabled={!customCredits || customCredits < MIN_CUSTOM_CREDITS}
            onClick={() =>
              buyCredits(customCredits as number, "custom")
            }
            className="mt-8 w-full md:w-auto px-10 py-3 bg-[#39b7fb] text-white hover:bg-[#2aaae9] disabled:opacity-50"
          >
            Purchase Custom Credits
          </Button>
        </div>

        {/* PRESET PLANS — SECONDARY */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CREDIT_PLANS.map((plan) => (
            <div
              key={plan.title}
              className="bg-white border border-gray-200 rounded-2xl p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900">
                {plan.title}
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {plan.description}
              </p>

              <div className="mt-4 text-2xl font-bold text-gray-900">
                {plan.price}
              </div>

              <p className="mt-1 text-sm text-gray-500">
                {plan.credits} interview credits
              </p>

              <ul className="mt-4 space-y-2 text-sm text-gray-600">
                <li className="flex gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-[#39b7fb]" />
                  Credits never expire
                </li>
                <li className="flex gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-[#39b7fb]" />
                  AI-powered evaluation
                </li>
              </ul>

              <Button
                onClick={() =>
                  buyCredits(
                    plan.credits,
                    plan.title.toLowerCase() as "starter" | "pro",
                  )
                }
                className="w-full mt-6 bg-gray-900 text-white hover:bg-gray-800"
              >
                Purchase
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* REASSURANCE */}
      <div className="bg-gray-50 rounded-xl p-5 text-sm text-gray-600">
        <p className="font-medium text-gray-700 mb-1">
          What happens after purchase?
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Credits are added instantly to your account</li>
          <li>You can start interviews immediately</li>
          <li>Unused credits remain available indefinitely</li>
        </ul>
      </div>
    </div>
  );
}
