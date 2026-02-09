"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  BoltIcon,
  ShieldCheckIcon,
  PlayCircleIcon,
  CurrencyDollarIcon,
  ArrowUpRightIcon,
} from "@heroicons/react/24/outline";
import {
  FEATURE_ITEMS,
  FAQ_ITEMS,
  SECURITY_CARD_ITEMS,
  STAT_CARD_ITEMS,
  STEP_CARD_ITEMS,
  USE_CASE_ITEMS,
} from "./landing/landingData";
import {
  FeatureCard,
  FAQItem,
  SecurityCard,
  StatCard,
  StepCard,
  UseCaseCard,
} from "./landing/LandingCards";


export default function LandingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const roleParam = searchParams.get("role");
  const [localRole, setLocalRole] = useState(roleParam || "recruiter");
  const activeRole = roleParam || localRole;

  const handleRoleSwitch = (role) => {
    setLocalRole(role);
    router.push(`/?role=${role}`, { scroll: false });
  };

  const handleSignup = () => {
    router.push(`/auth/signup?role=${activeRole}`);
  };

  const handleDemo = () => {
    if (activeRole === "recruiter") {
      router.push("/book-demo");
    } else {
      router.push("/try-interview");
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="relative overflow-hidden pt-24 pb-28 px-4">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#b9e5ff]/40 via-white to-[#39b7fb]/20" />

        <div className="relative max-w-7xl mx-auto flex flex-col items-center text-center">
          {/* Role Toggle */}
          <div className="inline-flex bg-[#b9e5ff]/40 rounded-full p-1 mb-10 shadow-sm">
            <button
              onClick={() => handleRoleSwitch("recruiter")}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                activeRole === "recruiter"
                  ? "bg-white shadow text-[#39b7fb]"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              For Recruiters
            </button>
            <button
              onClick={() => handleRoleSwitch("candidate")}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                activeRole === "candidate"
                  ? "bg-white shadow text-[#39b7fb]"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              For Candidates
            </button>
          </div>

          {/* Headline */}
          <div className="max-w-3xl">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
              <span className="block text-gray-900">
                {activeRole === "recruiter" ? "Hire with" : "Interview with"}
              </span>
              <span className="bg-gradient-to-r from-[#39b7fb] to-[#1e9fe6] bg-clip-text text-transparent">
                {activeRole === "recruiter"
                  ? "Precision & Speed"
                  : "Confidence & Ease"}
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-lg md:text-xl text-gray-600 mb-10 leading-relaxed">
              {activeRole === "recruiter"
                ? "AI-powered interviews to screen candidates faster with structured, bias-free insights. Pay only for interviews you run."
                : "Stress-free AI interviews that let you showcase real skills—no scheduling, no pressure, just fair evaluation."}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-10">
              <button
                onClick={handleSignup}
                className="group px-10 py-4 rounded-xl font-semibold text-lg bg-[#39b7fb] text-white transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#39b7fb]/30"
              >
                Get Started
                <ArrowUpRightIcon className="w-5 h-5 ml-2 inline transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </button>

              <button
                onClick={handleDemo}
                className="px-10 py-4 rounded-xl font-semibold text-lg border border-[#39b7fb]/40 text-[#39b7fb] hover:bg-[#b9e5ff]/40 transition-all"
              >
                <PlayCircleIcon className="w-5 h-5 inline mr-2" />
                {activeRole === "recruiter"
                  ? "Book Demo"
                  : "Try Sample Interview"}
              </button>
            </div>

            {/* Trust Signals */}
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <BoltIcon className="w-4 h-4 text-[#39b7fb]" />
                No setup required
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheckIcon className="w-4 h-4 text-[#39b7fb]" />
                GDPR compliant
              </span>
              <span className="flex items-center gap-1">
                <CurrencyDollarIcon className="w-4 h-4 text-[#39b7fb]" />
                Credits never expire
              </span>
            </div>
          </div>
        </div>
      </section>

      <section
        className="py-24 px-4 bg-gradient-to-b from-white to-[#b9e5ff]/20"
        id="features"
      >
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">
              {activeRole === "recruiter"
                ? "Transform Your Hiring Workflow"
                : "A Better Interview Experience"}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "Everything you need to hire faster, fairly, and with confidence."
                : "Everything you need to showcase real skills—without stress."}
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {(activeRole === "recruiter"
              ? FEATURE_ITEMS.recruiter
              : FEATURE_ITEMS.candidate
            ).map((item, index) => (
              <FeatureCard
                key={index}
                icon={item.icon}
                title={item.title}
                description={item.description}
                highlighted={index === 0}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-b from-[#b9e5ff]/20 to-white">
        <div className="max-w-7xl mx-auto px-4">
          {/* Heading */}
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Built For Teams Like Yours
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "TalenHire adapts seamlessly to your hiring scale and workflow."
                : "Designed to support candidates at every stage of their career."}
            </p>
          </div>

          {/* Use Cases Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(activeRole === "recruiter"
              ? USE_CASE_ITEMS.recruiter
              : USE_CASE_ITEMS.candidate
            ).map((item, index) => (
              <UseCaseCard
                key={index}
                title={item.title}
                desc={item.desc}
                index={index}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className="py-24 px-4 bg-gradient-to-b from-[#b9e5ff]/20 to-white"
        id="how-it-works"
      >
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">
              How It Works
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "A simple three-step process to go from interview setup to hiring."
                : "A clear, step-by-step path to completing your interview with confidence."}
            </p>
          </div>

          {/* Steps */}
          <div className="relative">
            {/* Progress Line */}
            <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-[2px] bg-[#b9e5ff] -translate-y-1/2" />

            <div className="grid lg:grid-cols-3 gap-12 lg:gap-8 relative">
              {(activeRole === "recruiter"
                ? STEP_CARD_ITEMS.recruiter
                : STEP_CARD_ITEMS.candidate
              ).map((item, index) => (
                <StepCard
                  key={index}
                  number={item.number}
                  title={item.title}
                  description={item.description}
                  icon={item.icon}
                  isActive={index === 0}
                  isCompleted={index < 1}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          {/* Heading */}
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              {activeRole === "recruiter"
                ? "Proven Hiring Impact"
                : "A Better Interview Experience, Backed by Data"}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "Companies using TalenHire see measurable improvements from day one."
                : "Candidates consistently report lower stress and better interview clarity."}
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {(activeRole === "recruiter"
              ? STAT_CARD_ITEMS.recruiter
              : STAT_CARD_ITEMS.candidate
            ).map((item, index) => (
              <StatCard
                key={index}
                value={item.value}
                label={item.label}
                description={item.description}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Security & Compliance */}
      <section className="py-24 bg-gradient-to-b from-white to-[#b9e5ff]/20">
        <div className="max-w-7xl mx-auto px-4">
          {/* Heading */}
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Enterprise-Grade Security & Compliance
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              We treat your hiring data with the same care as financial systems.
            </p>
          </div>

          {/* Security Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {SECURITY_CARD_ITEMS.map((item, index) => (
              <SecurityCard key={index} icon={item.icon} title={item.title} />
            ))}
          </div>

          {/* Assurance Line */}
          <div className="mt-16 text-center text-sm text-gray-500">
            Trusted by growing startups and enterprise hiring teams worldwide
          </div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-b from-white to-[#b9e5ff]/20 text-gray-700">
        <div className="max-w-3xl mx-auto px-4">
          {/* Heading */}
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-6 text-gray-900">
            Frequently Asked Questions
          </h2>

          <p className="text-lg text-gray-600 text-center mb-16">
            Quick answers to the most common questions about using TalenHire.
          </p>

          {/* FAQ List */}
          <div className="space-y-6">
            {FAQ_ITEMS.map((item, index) => (
              <FAQItem key={index} q={item.q} a={item.a} />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#39b7fb] to-[#1ea4e8] text-white">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-15">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
                  backgroundSize: "36px 36px",
                }}
              />
            </div>

            <div className="relative px-8 py-20 text-center">
              {/* Headline */}
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                {activeRole === "recruiter"
                  ? "Start Hiring Smarter Today"
                  : "Your Next Interview Starts Here"}
              </h2>

              {/* Subtext */}
              <p className="text-lg md:text-xl mb-12 max-w-2xl mx-auto opacity-95">
                {activeRole === "recruiter"
                  ? "Set up AI interviews in minutes and pay only when candidates apply."
                  : "Complete interviews on your time and get evaluated fairly—no pressure, no surprises."}
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleSignup}
                  className="px-10 py-4 bg-white text-[#39b7fb] font-semibold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                >
                  {activeRole === "recruiter"
                    ? "Get Started Free"
                    : "Start Interview"}
                </button>

                <button
                  onClick={handleDemo}
                  className="px-10 py-4 border border-white/40 rounded-xl font-semibold hover:bg-white/10 transition-all"
                >
                  {activeRole === "recruiter"
                    ? "Book a Demo"
                    : "Try Sample Interview"}
                </button>
              </div>

              {/* Reassurance (Heroicons) */}
              <div className="mt-10 flex flex-wrap justify-center gap-8 text-sm opacity-90">
                <div className="flex items-center gap-2">
                  <BoltIcon className="h-4 w-4" />
                  <span>No setup required</span>
                </div>

                <div className="flex items-center gap-2">
                  <CurrencyDollarIcon className="h-4 w-4" />
                  <span>Pay per interview</span>
                </div>

                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="h-4 w-4" />
                  <span>Data secure & private</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
