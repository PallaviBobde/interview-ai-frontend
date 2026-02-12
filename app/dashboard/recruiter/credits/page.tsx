"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Button from "../../../components/ui/Button";
import Loader from "../../../components/common/Loader";
import {
  SparklesIcon,
  CheckCircleIcon,
  XCircleIcon,
  FireIcon,
  CreditCardIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  ClockIcon,
  ChevronRightIcon,
  BanknotesIcon,
  ReceiptRefundIcon,
  GiftIcon,
  DocumentCheckIcon,
} from "@heroicons/react/24/outline";
import { CreditCardIcon as CreditCardSolid } from "@heroicons/react/24/solid";

/* ---------------- CONFIG ---------------- */
const PRICE_PER_CREDIT = 150;
const MIN_CUSTOM_CREDITS = 35;

/* ---------------- PRESET PLANS ---------------- */
const CREDIT_PLANS = [
  {
    id: "starter",
    title: "Starter",
    credits: 10,
    price: 2000,
    description: "Occasional hiring",
    popular: false,
  },
  {
    id: "pro",
    title: "Pro",
    credits: 30,
    price: 5000,
    description: "Active hiring teams",
    popular: true,
  },
  {
    id: "business",
    title: "Business",
    credits: 100,
    price: 15000,
    description: "High-volume recruitment",
    popular: false,
  },
];

type Payment = {
  id: string;
  amount: number;
  credits: number;
  status: string;
  created_at: string;
  plan_type?: string;
};

/* ---------------- STAT CARD ---------------- */
const StatCard = ({ icon: Icon, label, value, subtitle, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-[#39b7fb]/10 text-[#39b7fb]",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    gray: "bg-gray-50 text-gray-600",
  };

  return (
    <div
      className={`
        bg-white border border-gray-200 rounded-xl p-6
        transition-all duration-200
        ${colorClasses[color] || colorClasses.gray}
      `}
    >
      <div className="flex items-start justify-between">
        <div>
          {/* <p className="text-sm text-gray-500 mb-1">{label}</p> */}
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
        <div className="p-3 rounded-xl bg-white border border-gray-100">
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

/* ---------------- PLAN CARD ---------------- */
const PlanCard = ({ plan, onSelect, isPopular = false }) => {
  const pricePerCredit = (plan.price / plan.credits).toFixed(0);

  return (
    <div
      className={`
        relative bg-white border rounded-xl p-6
        transition-all duration-200 hover:-translate-y-1
        ${isPopular ? "border-2 border-[#39b7fb]" : "border-gray-200"}
      `}
    >
      {isPopular && (
        <div className="absolute -top-3 left-6 bg-[#39b7fb] text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
          <SparklesIcon className="w-3.5 h-3.5" />
          Most Popular
        </div>
      )}

      <div className="mb-5">
        <h3 className="text-lg font-bold text-gray-900 mb-1">{plan.title}</h3>
        <p className="text-sm text-gray-500">{plan.description}</p>
      </div>

      <div className="mb-4">
        <span className="text-3xl font-bold text-gray-900">₹{plan.price}</span>
        <span className="text-sm text-gray-500 ml-2">
          (₹{pricePerCredit}/credit)
        </span>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
          <CheckCircleIcon className="w-5 h-5 text-[#39b7fb]" />
          <span>{plan.credits} interview credits</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
          <CheckCircleIcon className="w-5 h-5 text-[#39b7fb]" />
          <span>Credits never expire</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-700">
          <CheckCircleIcon className="w-5 h-5 text-[#39b7fb]" />
          <span>AI-powered evaluation</span>
        </div>
      </div>

      <Button
        onClick={() => onSelect(plan.credits, plan.id)}
        className={`w-full ${
          isPopular
            ? "bg-[#39b7fb] text-white hover:bg-[#2aaae9]"
            : "bg-gray-900 text-white hover:bg-gray-800"
        }`}
      >
        Purchase {plan.title}
      </Button>
    </div>
  );
};

/* ---------------- CUSTOM PLAN CARD ---------------- */
const CustomPlanCard = ({
  customCredits,
  setCustomCredits,
  onSelect,
}) => {
  const customPrice = useMemo(() => {
    if (!customCredits || customCredits < MIN_CUSTOM_CREDITS) return null;
    return customCredits * PRICE_PER_CREDIT;
  }, [customCredits]);

  const savings = useMemo(() => {
    if (!customCredits || customCredits < 50) return null;
    const standardPrice = customCredits * 200; // Assuming standard price
    const discount = (
      ((standardPrice - customPrice) / standardPrice) *
      100
    ).toFixed(0);
    return discount;
  }, [customCredits, customPrice]);

  return (
    <div className="bg-gradient-to-br from-gray-50 to-white border-2 border-[#39b7fb]/30 rounded-xl p-6">
      <div className="flex items-start gap-4 mb-6">
        <div className="p-3 rounded-xl bg-[#39b7fb]/10">
          <GiftIcon className="w-6 h-6 text-[#39b7fb]" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">
            Custom Credits
          </h3>
          <p className="text-sm text-gray-600">
            Choose exactly how many interviews you need. Perfect for growing
            teams and custom requirements.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Number of credits
          </label>
          <div className="relative">
            <input
              type="number"
              min={MIN_CUSTOM_CREDITS}
              placeholder={`Min. ${MIN_CUSTOM_CREDITS} credits`}
              value={customCredits}
              onChange={(e) =>
                setCustomCredits(
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
              className="w-full px-4 py-3 text-lg text-gray-700 border border-gray-200 rounded-xl
                focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]"
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            ₹{PRICE_PER_CREDIT} per credit • Min. {MIN_CUSTOM_CREDITS} credits
          </p>
        </div>

        <div className="flex flex-col">
          {customPrice ? (
            <>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold text-gray-900">
                  ₹{customPrice.toLocaleString()}
                </span>
                <span className="text-sm text-gray-500">total</span>
              </div>
              {savings && (
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full inline-block w-fit">
                  Save {savings}% vs standard pricing
                </span>
              )}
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
        onClick={() => onSelect(customCredits as number, "custom")}
        className="w-full md:w-auto px-8 py-3 bg-[#39b7fb] text-white 
          hover:bg-[#2aaae9] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Purchase Custom Credits
      </Button>
    </div>
  );
};

/* ---------------- PAYMENT HISTORY TABLE ---------------- */
const PaymentHistoryTable = ({ payments }) => {
  if (payments.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
        <div className="flex flex-col items-center max-w-sm mx-auto">
          <div className="p-3 bg-gray-50 rounded-full mb-4">
            <ReceiptRefundIcon className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No payment history yet
          </h3>
          <p className="text-sm text-gray-500 mb-6">
            Your credit purchases and transaction history will appear here
          </p>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <ShieldCheckIcon className="w-4 h-4" />
            <span>Secure payments powered by Razorpay</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Plan
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Credits
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Receipt
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((payment) => (
              <tr
                key={payment.id}
                className="hover:bg-gray-50 transition-colors group"
              >
                <td className="px-6 py-4 text-gray-700 whitespace-nowrap">
                  {new Date(payment.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td className="px-6 py-4">
                  <span className="capitalize font-medium text-gray-900">
                    {payment.plan_type || "Custom"}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#39b7fb]/10 text-[#39b7fb]">
                    {payment.credits} credits
                  </span>
                </td>
                <td className="px-6 py-4 font-medium text-gray-900">
                  ₹{payment.amount.toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium
                      ${
                        payment.status === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : payment.status === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-rose-100 text-rose-700"
                      }`}
                  >
                    {payment.status === "paid" && (
                      <CheckCircleIcon className="w-3 h-3 mr-1" />
                    )}
                    {payment.status.charAt(0).toUpperCase() +
                      payment.status.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    className="text-[#39b7fb] hover:text-[#2aaae9] text-xs font-medium inline-flex items-center gap-1"
                    onClick={() =>
                      window.open(
                        `/dashboard/recruiter/credits/receipt/${payment.id}`,
                        "_blank",
                      )
                    }
                  >
                    Download
                    <ChevronRightIcon className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- CREDIT WARNING BANNER ---------------- */
const CreditWarningBanner = ({ balance }) => {
  if (balance > 5) return null;

  const isLow = balance <= 5 && balance > 0;
  const isOut = balance === 0;

  if (isOut) {
    return (
      <div className="bg-gradient-to-r from-rose-50 to-red-50 border border-rose-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-rose-100 rounded-lg flex-shrink-0">
            <XCircleIcon className="w-5 h-5 text-rose-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-rose-900 mb-1">
              No interview credits available
            </p>
            <p className="text-sm text-rose-700">
              Purchase credits to enable AI-powered candidate screening and
              interviews. Credits never expire.
            </p>
          </div>
          <Link
            href="#purchase"
            className="flex-shrink-0 px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition text-sm font-medium"
          >
            Buy Credits
          </Link>
        </div>
      </div>
    );
  }

  if (isLow) {
    return (
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-100 rounded-lg flex-shrink-0">
            <FireIcon className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-amber-900 mb-1">
              Running low on interview credits
            </p>
            <p className="text-sm text-amber-700">
              You have {balance} credit{balance !== 1 ? "s" : ""} left. Top up
              now to keep your AI interviews running smoothly.
            </p>
          </div>
          <Link
            href="#purchase"
            className="flex-shrink-0 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition text-sm font-medium"
          >
            Top Up
          </Link>
        </div>
      </div>
    );
  }
};

/* ---------------- MAIN PAGE ---------------- */
export default function RecruiterCreditsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [creditsBalance, setCreditsBalance] = useState(0);
  const [totalCreditsAdded, setTotalCreditsAdded] = useState(0);
  const [customCredits, setCustomCredits] = useState<number | "">("");
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [purchasing, setPurchasing] = useState(false);

  /* -------- FETCH DATA -------- */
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
        .select("id, amount, credits, status, created_at, plan_type")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setPayments(paymentData || []);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  /* -------- RAZORPAY SCRIPT -------- */
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  /* -------- BUY CREDITS -------- */
  const handleBuyCredits = async (
    credits: number,
    planType: "starter" | "pro" | "business" | "custom",
  ) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.push("/auth/login?role=recruiter");
      return;
    }

    setPurchasing(true);

    try {
      // Create Razorpay order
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
        throw new Error(order.error || "Failed to create order");
      }

      // Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: "INR",
        name: "TalenHire",
        description: `${credits} Interview Credits - ${planType} Plan`,
        order_id: order.orderId,
        handler: async function (response: any) {
          // Verify payment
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

          // Refresh data
          const { data: profile } = await supabase
            .from("recruiter_profile")
            .select("credits_balance, total_credits_added")
            .eq("user_id", user.id)
            .single();

          setCreditsBalance(profile?.credits_balance || 0);
          setTotalCreditsAdded(profile?.total_credits_added || 0);

          // Fetch updated payments
          const { data: paymentData } = await supabase
            .from("payments")
            .select("id, amount, credits, status, created_at, plan_type")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });

          setPayments(paymentData || []);
          setCustomCredits("");
          setPurchasing(false);
        },
        theme: { color: "#39b7fb" },
        modal: {
          ondismiss: () => setPurchasing(false),
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error("Payment error:", error);
      setPurchasing(false);
    }
  };

  if (loading) {
    return <Loader fullScreen text="Loading credits..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
      <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Credits & Billing
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your interview credits and view payment history
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl">
              <ShieldCheckIcon className="w-5 h-5 text-emerald-600" />
              <span className="text-sm text-gray-600">Secure payments</span>
            </div>
          </div>
        </div>

        {/* CREDIT WARNING BANNER */}
        <CreditWarningBanner balance={creditsBalance} />

        {/* CREDIT OVERVIEW STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <StatCard
            icon={CreditCardIcon}
            label="Available Credits"
            value={creditsBalance}
            subtitle="Ready to use for AI interviews"
            color="blue"
          />
          <StatCard
            icon={ArrowPathIcon}
            label="Lifetime Purchased"
            value={totalCreditsAdded}
            subtitle={`Since ${new Date().getFullYear()}`}
            color="purple"
          />
        </div>

        <div className="mt-2">
          <HowCreditsWork />
        </div>

        {/* PURCHASE SECTION */}
        <div id="purchase" className="space-y-6 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              Purchase Credits
            </h2>
            <span className="text-xs text-gray-500 bg-white px-3 py-1.5 rounded-full border border-gray-200">
              ₹{PRICE_PER_CREDIT} per credit
            </span>
          </div>

          {/* CUSTOM PLAN - HIGHLIGHTED */}
          <CustomPlanCard
            customCredits={customCredits}
            setCustomCredits={setCustomCredits}
            onSelect={handleBuyCredits}
            pricePerCredit={PRICE_PER_CREDIT}
          />

          {/* PRESET PLANS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CREDIT_PLANS.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onSelect={handleBuyCredits}
                isPopular={plan.popular}
              />
            ))}
          </div>

          {/* PURCHASE REASSURANCE */}
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm">
              <div className="flex items-center gap-2 text-gray-700">
                <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
                <span className="font-medium">Instant credit addition</span>
              </div>
              <div className="hidden sm:block text-gray-300">•</div>
              <div className="flex items-center gap-2 text-gray-700">
                <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
                <span className="font-medium">Credits never expire</span>
              </div>
              <div className="hidden sm:block text-gray-300">•</div>
              {/* <div className="flex items-center gap-2 text-gray-700">
                <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
                <span className="font-medium">GST invoices included</span>
              </div> */}
            </div>
          </div>
        </div>

        {/* PAYMENT HISTORY */}
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Payment History
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                View all your past credit purchases and transactions
              </p>
            </div>
          </div>

          <PaymentHistoryTable payments={payments} />
        </div>

        {/* FAQ SECTION */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 mt-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                How do credits work?
              </h4>
              <p className="text-sm text-gray-600">
                1 credit = 1 AI interview attempt. Credits are deducted when a
                candidate starts an AI interview. Unused credits stay in your
                account forever.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                Can I get a refund?
              </h4>
              <p className="text-sm text-gray-600">
                We don't offer refunds for purchased credits, but credits never
                expire so you can use them anytime for future interviews.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                Will I receive an invoice?
              </h4>
              <p className="text-sm text-gray-600">
                Yes, you can download GST invoices for all successful payments
                from your payment history table above.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                What payment methods are accepted?
              </h4>
              <p className="text-sm text-gray-600">
                We accept all major credit cards, debit cards, UPI, net banking,
                and popular wallets through Razorpay.
              </p>
            </div>
          </div>

          {/* <div className="mt-6 pt-4 border-t border-gray-100 flex justify-center">
            <Link
              href="/support"
              className="text-sm text-[#39b7fb] hover:text-[#2aaae9] font-medium inline-flex items-center gap-1"
            >
              Need more help? Contact support
              <ChevronRightIcon className="w-4 h-4" />
            </Link>
          </div> */}
        </div>
      </div>
    </div>
  );
}

/* ---------------- HOW CREDITS WORK ---------------- */
/* ---------------- HOW CREDITS WORK - COMPACT ---------------- */
const HowCreditsWork = () => {
  return (
    <div className="bg-gradient-to-r from-[#39b7fb]/5 to-purple-500/5 border border-[#39b7fb]/20 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white border border-gray-200">
            <SparklesIcon className="w-5 h-5 text-[#39b7fb]" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">
              How credits work
            </h3>
            <p className="text-xs text-gray-500">Simple pay-per-interview</p>
          </div>
        </div>

        <div className="flex-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <div className="flex items-center gap-1.5">
            <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
            <span className="text-gray-700">1 credit = 1 interview</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ClockIcon className="w-4 h-4 text-amber-500" />
            <span className="text-gray-700">Never expire</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ArrowPathIcon className="w-4 h-4 text-blue-500" />
            <span className="text-gray-700">Instant addition</span>
          </div>
        </div>
      </div>
    </div>
  );
};
