"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Button from "../../../components/ui/Button";
import Loader from "../../../components/common/Loader";
import { SparklesIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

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

type Payment = {
  id: string;
  amount: number;
  credits: number;
  status: string;
  created_at: string;
};

/* ---------------- PAGE ---------------- */

export default function RecruiterCreditsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [creditsBalance, setCreditsBalance] = useState(0);
  const [totalCreditsAdded, setTotalCreditsAdded] = useState(0);
  const [customCredits, setCustomCredits] = useState<number | "">("");
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);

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

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);

      // Fetch credits
      const { data: profile } = await supabase
        .from("recruiter_profile")
        .select("credits_balance, total_credits_added")
        .eq("user_id", user.id)
        .single();

      setCreditsBalance(profile?.credits_balance || 0);
      setTotalCreditsAdded(profile?.total_credits_added || 0);

      // Fetch payment history
      const { data: paymentData } = await supabase
        .from("payments")
        .select("id, amount, credits, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setPayments(paymentData || []);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  /* -------- BUY CREDITS -------- */

  const handleBuyCredits = async (
    credits: number,
    planType: "starter" | "pro" | "custom",
  ) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/auth/login?role=recruiter");
      return;
    }

    // 1️⃣ Create Razorpay order
    const res = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ planType, credits }),
    });

    const order = await res.json();

    if (!res.ok) {
      alert(order.error || "Failed to create order");
      return;
    }

    // 2️⃣ Open Razorpay checkout
    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: "INR",
      name: `TalenHire – ${planType}`,
      description: "Interview Credits",
      order_id: order.orderId,
      handler: async function (response: any) {
        // 3️⃣ Verify payment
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

        // 4️⃣ Refresh credits + history
        router.refresh();
      },
      theme: { color: "#39b7fb" },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.open();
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Credits & Billing
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage interview credits and view payment history
          </p>
        </div>
      </div>

      {/* CREDIT OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <p className="text-sm text-gray-500">Available Credits</p>
          <p className="mt-2 text-4xl font-bold text-[#39b7fb]">
            {creditsBalance}
          </p>
          <p className="mt-1 text-xs text-gray-400">Can be used immediately</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <p className="text-sm text-gray-500">Lifetime Purchased</p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {totalCreditsAdded}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Total credits bought so far
          </p>
        </div>

        <div className="bg-gradient-to-br from-[#39b7fb]/10 to-white border border-[#39b7fb]/30 rounded-2xl p-6">
          <p className="text-sm text-gray-600 font-medium">How credits work</p>
          <p className="mt-2 text-sm text-gray-500 leading-relaxed">
            1 interview attempt = 1 credit. Credits never expire.
          </p>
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
                  <p className="text-sm text-gray-500 mb-1">Total payable</p>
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
            // onClick={() => buyCredits(customCredits as number, "custom")}
            onClick={() => handleBuyCredits(customCredits as number, "custom")}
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

              <p className="mt-1 text-sm text-gray-500">{plan.description}</p>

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
                  handleBuyCredits(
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

      {/* PAYMENT HISTORY */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-gray-900">
          Payment History
        </h2>

        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          {payments.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">
              No payments yet. Your purchases will appear here.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-6 py-3 font-medium">Date</th>
                  <th className="text-left px-6 py-3 font-medium">Credits</th>
                  <th className="text-left px-6 py-3 font-medium">Amount</th>
                  <th className="text-left px-6 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-6 py-4 text-gray-700">
                      {new Date(payment.created_at).toLocaleDateString()}
                    </td>

                    <td className="px-6 py-4 text-gray-700">
                      {payment.credits}
                    </td>

                    <td className="px-6 py-4 text-gray-700">
                      ₹{payment.amount}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          payment.status === "paid"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
