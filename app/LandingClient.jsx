"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import {
  BoltIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  UserGroupIcon,
  CalendarIcon,
  LightBulbIcon,
  ScaleIcon,
  ClockIcon,
  PlayCircleIcon,
  CurrencyDollarIcon,
  DevicePhoneMobileIcon,
  DocumentTextIcon,
  AcademicCapIcon,
  TrophyIcon,
  ArrowUpRightIcon,
  BriefcaseIcon,
  LockOpenIcon,
  EyeSlashIcon,
  ServerIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";

export default function LandingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const roleParam = searchParams.get("role");
  const [activeRole, setActiveRole] = useState(roleParam || "recruiter");

  useEffect(() => {
    if (roleParam) {
      setActiveRole(roleParam);
    }
  }, [roleParam]);

  const handleRoleSwitch = (role) => {
    setActiveRole(role);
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

  const FeatureItems = [
    {
      recruiter: [
        {
          icon: BoltIcon,
          title: "10x Screening Speed",
          description:
            "Screen more candidates in less time with automated, on-demand interviews",
          color: "blue",
        },
        {
          icon: ChartBarIcon,
          title: "Data-Driven Insights",
          description:
            "Get AI-powered analysis and structured feedback for objective comparisons",
          color: "blue",
        },
        {
          icon: ScaleIcon,
          title: "Bias-Free Evaluation",
          description:
            "Standardized questions and scoring eliminate unconscious bias",
          color: "blue",
        },
        {
          icon: UserGroupIcon,
          title: "Team Collaboration",
          description:
            "Share candidate profiles and insights with your entire hiring team",
          color: "blue",
        },
        {
          icon: CurrencyDollarIcon,
          title: "Pay Per Interview",
          description:
            "Only pay when you actually interview a candidate. No monthly commitments.",
          color: "blue",
        },
        {
          icon: DevicePhoneMobileIcon,
          title: "Mobile-First Experience",
          description:
            "Candidates can complete interviews on any device, anywhere",
          color: "blue",
        },
      ],
      candidate: [
        {
          icon: CalendarIcon,
          title: "Interview Anytime",
          description:
            "Complete interviews at your convenience—no scheduling required",
          color: "green",
        },
        {
          icon: LightBulbIcon,
          title: "Clear Expectations",
          description:
            "Know exactly what skills will be assessed before you begin",
          color: "green",
        },
        {
          icon: ShieldCheckIcon,
          title: "Fair Evaluation",
          description:
            "Standardized questions ensure equal opportunity for all candidates",
          color: "green",
        },
        {
          icon: ClockIcon,
          title: "Take Your Time",
          description: "No rush—think through your answers without pressure",
          color: "green",
        },
        {
          icon: AcademicCapIcon,
          title: "Learn & Improve",
          description:
            "Get feedback to enhance your interview skills for next time",
          color: "green",
        },
        {
          icon: TrophyIcon,
          title: "Showcase Skills",
          description:
            "Present your true abilities in a structured, professional format",
          color: "green",
        },
      ],
    },
  ];

  const UseCaseItems = {
    recruiter: [
      {
        title: "Startups",
        desc: "Hire fast without a dedicated HR team",
      },
      {
        title: "Enterprises",
        desc: "Standardize interviews across departments",
      },
      {
        title: "Staffing Agencies",
        desc: "Screen thousands without burnout",
      },
      {
        title: "Remote Teams",
        desc: "Hire globally without timezone friction",
      },
    ],
    candidate: [
      {
        title: "Freshers",
        desc: "Fair evaluation without bias",
      },
      {
        title: "Professionals",
        desc: "Showcase real-world skills",
      },
      {
        title: "Career Switchers",
        desc: "Prove capability, not just resume",
      },
      {
        title: "Remote Job Seekers",
        desc: "Interview globally, stress-free",
      },
    ],
  };

  const StepCardItems = {
    recruiter: [
      {
        number: "1",
        title: "Create Interview",
        description:
          "Set up structured interviews with role-specific questions in minutes",
        icon: DocumentTextIcon,
      },
      {
        number: "2",
        title: "Invite Candidates",
        description:
          "Share interview links and let candidates complete them on their schedule",
        icon: UserGroupIcon,
      },
      {
        number: "3",
        title: "Review & Hire",
        description:
          "Get AI-powered insights and make data-driven hiring decisions",
        icon: ChartBarIcon,
      },
    ],
    candidate: [
      {
        number: "1",
        title: "Apply for Roles",
        description:
          "Browse opportunities and submit your application with one click",
        icon: BriefcaseIcon,
      },
      {
        number: "2",
        title: "Complete Interview",
        description:
          "Take the AI interview at your convenience—anytime,   anywhere",
        icon: PlayCircleIcon,
      },
      {
        number: "3",
        title: "Receive Feedback",
        description:
          "Get fair evaluation and timely updates on your application",
        icon: AcademicCapIcon,
      },
    ],
  };

  const StatCardItems = {
    recruiter: [
      {
        value: "60%",
        label: "Faster Time-to-Hire",
        description: "Companies reduce hiring timelines significantly",
        color: "blue",
      },
      {
        value: "40%",
        label: "Cost Reduction",
        description: "Lower screening costs with automated processes",
        color: "blue",
      },
      {
        value: "90%",
        label: "Candidate Satisfaction",
        description: "Higher satisfaction with transparent process",
        color: "blue",
      },
      {
        value: "10x",
        label: "More Candidates Screened",
        description: "Screen more applicants without extra hours",
        color: "blue",
      },
    ],
    candidate: [
      {
        value: "0",
        label: "Scheduling Conflicts",
        description: "Interview anytime that works for you",
        color: "green",
      },
      {
        value: "100%",
        label: "Equal Opportunity",
        description: "Structured evaluation for all candidates",
        color: "green",
      },
      {
        value: "85%",
        label: "Less Interview Stress",
        description: "Reduced pressure in structured format",
        color: "green",
      },
      {
        value: "24/7",
        label: "Availability",
        description: "Complete interviews on your schedule",
        color: "green",
      },
    ],
  };

  const SecurityCardItems = [
    {
      icon: ShieldCheckIcon,
      title: "GDPR Compliant",
    },
    {
      icon: LockOpenIcon,
      title: "Encrypted Data",
    },
    {
      icon: EyeSlashIcon,
      title: "No Candidate Data Selling",
    },
    {
      icon: ServerIcon,
      title: "Secure Cloud Infrastructure",
    },
  ];

  const FaqItems = [
    {
      q: "How does pricing work?",
      a: "You pay only for completed interviews. No subscriptions or recurring charges.",
    },
    {
      q: "Do interview credits expire?",
      a: "No. Purchased interview credits never expire.",
    },
    {
      q: "Can candidates retake interviews?",
      a: "No retakes to ensure fairness and integrity.",
    },
    {
      q: "Is my interview data private?",
      a: "Yes. All data is encrypted and never shared with third parties.",
    },
  ];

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
              ? FeatureItems[0].recruiter
              : FeatureItems[0].candidate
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
              ? UseCaseItems.recruiter
              : UseCaseItems.candidate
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
                ? StepCardItems.recruiter
                : StepCardItems.candidate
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
              ? StatCardItems.recruiter
              : StatCardItems.candidate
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
            {SecurityCardItems.map((item, index) => (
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
            {FaqItems.map((item, index) => (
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

// Reusable Components
function FeatureCard({ icon: Icon, title, description, highlighted = false }) {
  return (
    <div
      className={`group relative p-8 rounded-2xl bg-white transition-all duration-300
      ${
        highlighted
          ? "shadow-xl border border-[#39b7fb]/40 scale-[1.02]"
          : "shadow-sm hover:shadow-lg"
      }`}
    >
      {/* Icon */}
      <div
        className={`inline-flex h-14 w-14 items-center justify-center rounded-xl mb-6
        ${
          highlighted
            ? "bg-[#39b7fb] text-white"
            : "bg-[#b9e5ff]/60 text-[#39b7fb]"
        }`}
      >
        <Icon className="h-7 w-7" />
      </div>

      {/* Content */}
      <h3 className="text-xl font-semibold mb-3 text-gray-900">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{description}</p>

      {/* Subtle Hover Indicator */}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#39b7fb]/80 scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-b-2xl" />
    </div>
  );
}

function StepCard({
  number,
  title,
  description,
  icon: Icon,
  isActive = false,
  isCompleted = false,
}) {
  return (
    <div className="relative flex flex-col items-center text-center">
      {/* Step Circle */}
      <div
        className={`relative z-10 flex items-center justify-center h-14 w-14 rounded-full mb-6
        ${
          isCompleted
            ? "bg-[#39b7fb] text-white"
            : isActive
              ? "bg-white border-2 border-[#39b7fb] text-[#39b7fb]"
              : "bg-white border border-gray-300 text-gray-400"
        }`}
      >
        <span className="font-bold">{number}</span>
      </div>

      {/* Card */}
      <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
        {/* Icon */}
        <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] mx-auto mb-6">
          <Icon className="h-6 w-6" />
        </div>

        {/* Content */}
        <h3 className="text-xl font-semibold mb-3 text-gray-900">{title}</h3>
        <p className="text-gray-600 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

function StatCard({ value, label, description }) {
  return (
    <div className="relative bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 text-center">
      {/* Accent Glow */}
      <div className="absolute inset-x-0 top-0 h-1 bg-[#39b7fb] rounded-t-2xl" />

      {/* Value */}
      <div className="text-5xl font-bold text-[#39b7fb] mb-4">{value}</div>

      {/* Label */}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{label}</h3>

      {/* Description */}
      <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
    </div>
  );
}

function UseCaseCard({ title, desc, index }) {
  return (
    <div className="group relative bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
      {/* Accent Line */}
      <div className="absolute inset-x-0 top-0 h-1 bg-[#39b7fb] scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-t-2xl" />

      {/* Badge */}
      <div className="inline-flex items-center justify-center mb-4 h-10 w-10 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] font-semibold">
        {index + 1}
      </div>

      {/* Content */}
      <h3 className="text-xl font-semibold mb-2 text-gray-900">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function SecurityCard({ icon: Icon, title }) {
  return (
    <div className="group relative bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
      {/* Accent Icon Container */}
      <div className="flex items-center justify-center h-14 w-14 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] mb-6">
        <Icon className="h-7 w-7" />
      </div>

      {/* Content */}
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>

      {/* Subtle Hover Indicator */}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#39b7fb]/80 scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-b-2xl" />
    </div>
  );
}

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <h4 className="font-semibold text-lg text-gray-900">{q}</h4>

        <ChevronDownIcon
          className={`h-5 w-5 text-[#39b7fb] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="px-6 pb-6 text-gray-600 leading-relaxed">{a}</div>
      )}
    </div>
  );
}
