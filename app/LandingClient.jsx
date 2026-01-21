"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import {
  SparklesIcon,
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
} from "@heroicons/react/24/outline";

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

  const handleLogin = () => {
    router.push(`/auth/login?role=${activeRole}`);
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

  const PricingCardItems = [
    {
      title: "Starter",
      price: "₹2,000",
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
      features: [
        "100+ interview credits",
        "Volume-based pricing",
        "Dedicated onboarding",
        "Priority support",
      ],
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
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      <section className="relative overflow-hidden pt-24 pb-32 px-4 sm:px-4 lg:px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-transparent to-indigo-50/30" />
        <div className="max-w-7xl mx-auto relative flex flex-col items-center text-center">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-8">
              <span className="block text-gray-900">
                {activeRole === "recruiter" ? "Hire with" : "Interview with"}
              </span>
              <span
                className={`bg-gradient-to-r ${
                  activeRole === "recruiter"
                    ? "from-blue-600 via-blue-700 to-indigo-700"
                    : "from-green-600 via-emerald-700 to-teal-700"
                } bg-clip-text text-transparent`}
              >
                {activeRole === "recruiter"
                  ? "Precision & Speed"
                  : "Confidence & Ease"}
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-12 leading-relaxed max-w-3xl mx-auto">
              {activeRole === "recruiter"
                ? "AI-powered interviews to screen candidates faster with clear, structured insights. Pay only for interviews you run."
                : "Experience stress-free interviews that showcase your true abilities. No scheduling conflicts, no surprise questions—just fair evaluation on your terms."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <button
                onClick={handleSignup}
                className={`group px-4 py-4 rounded-sm font-semibold text-lg transition-all transform hover:-translate-y-0.5 ${
                  activeRole === "recruiter"
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-xl hover:shadow-blue-500/25"
                    : "bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:shadow-xl hover:shadow-green-500/25"
                }`}
              >
                Get Started
                <ArrowUpRightIcon className="w-5 h-5 ml-2 inline group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </button>

              <button
                onClick={handleDemo}
                className="px-4 py-4 rounded-sm font-semibold text-lg border-2 border-gray-200 text-gray-700 hover:border-gray-400 hover:bg-gray-50 transition-all"
              >
                <PlayCircleIcon className="w-5 h-5 inline mr-2" />
                {activeRole === "recruiter"
                  ? "Book Demo"
                  : "Try Sample Interview"}
              </button>
            </div>

            <p className="text-sm text-gray-500 mt-4">
              Simple pricing • Pay per interview • No subscriptions
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-4 lg:px-4" id="features">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-6 text-gray-800">
              {activeRole === "recruiter"
                ? "Transform Your Hiring Workflow"
                : "A Better Interview Experience"}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "Everything you need to make smarter, faster hiring decisions"
                : "Everything you need to showcase your skills effectively"}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeRole === "recruiter" ? (
              <>
                {FeatureItems[0].recruiter.map((item, index) => (
                  <FeatureCard
                    key={index}
                    icon={item.icon}
                    title={item.title}
                    description={item.description}
                    color={item.color}
                  />
                ))}
              </>
            ) : (
              <>
                {FeatureItems[0].candidate.map((item, index) => (
                  <FeatureCard
                    key={index}
                    icon={item.icon}
                    title={item.title}
                    description={item.description}
                    color={item.color}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-6">
              Built For Teams Like Yours
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "InterviewAI adapts to your hiring scale and needs"
                : "Designed for candidates at every career stage"}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeRole === "recruiter" ? (
              <>
                {UseCaseItems.recruiter.map((item, index) => (
                  <UseCaseCard
                    key={index}
                    title={item.title}
                    desc={item.desc}
                  />
                ))}
              </>
            ) : (
              <>
                {UseCaseItems.candidate.map((item, index) => (
                  <UseCaseCard
                    key={index}
                    title={item.title}
                    desc={item.desc}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        className={`py-20 ${
          activeRole === "recruiter"
            ? "bg-gradient-to-b from-blue-50/50 to-white"
            : "bg-gradient-to-b from-green-50/50 to-white"
        }`}
        id="how-it-works"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-4 lg:px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-6 text-gray-800">
              How It Works
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {activeRole === "recruiter"
                ? "A simple three-step process to transform your hiring"
                : "A straightforward path to your next opportunity"}
            </p>
          </div>

          <div className="relative">
            {/* Progress Line */}
            <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-gray-200 via-gray-200 to-gray-200 -translate-y-1/2" />

            <div className="grid lg:grid-cols-3 gap-12 lg:gap-4 relative">
              {activeRole === "recruiter" ? (
                <>
                  {StepCardItems.recruiter.map((item, index) => (
                    <StepCard
                      key={index}
                      number={item.number}
                      title={item.title}
                      description={item.description}
                      icon={item.icon}
                      isMiddle={index === 1}
                    />
                  ))}
                </>
              ) : (
                <>
                  {StepCardItems.candidate.map((item, index) => (
                    <StepCard
                      key={index}
                      number={item.number}
                      title={item.title}
                      description={item.description}
                      icon={item.icon}
                      isMiddle={index === 1}
                    />
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-4 lg:px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeRole === "recruiter" ? (
              <>
                {StatCardItems.recruiter.map((item, index) => (
                  <StatCard
                    key={index}
                    value={item.value}
                    label={item.label}
                    description={item.description}
                    color={item.color}
                  />
                ))}
              </>
            ) : (
              <>
                {StatCardItems.candidate.map((item, index) => (
                  <StatCard
                    key={index}
                    value={item.value}
                    label={item.label}
                    description={item.description}
                    color={item.color}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Security & Compliance */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-6">
              Enterprise-Grade Security
            </h2>
            <p className="text-lg text-gray-600">
              Your data is protected by industry-leading standards
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {
              SecurityCardItems.map((item, index) => (
                <SecurityCard
                  key={index}
                  icon={item.icon}
                  title={item.title}
                />
              ))
            }
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 bg-gray-50 text-gray-900" id="pricing">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-gray-600 mb-14 max-w-2xl mx-auto">
            Pay only when you interview a candidate. No subscriptions. No
            contracts.
          </p>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {
              PricingCardItems.map((item, index) => (
                <PricingCard
                  key={index}
                  title={item.title}
                  price={item.price}
                  features={item.features}
                  highlighted={item.title === "Pro"}
                  isCustom={item.title === "Custom"}
                />
              ))
            }
          </div>

          <p className="mt-8 text-sm text-gray-500">
            1 interview = 1 credit • No monthly fees • Use anytime
          </p>
        </div>
      </section>

      <section className="py-20 bg-white text-gray-700">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">
            Frequently Asked Questions
          </h2>

          <div className="space-y-4">
            {
              FaqItems.map((item, index) => (
                <FAQItem key={index} q={item.q} a={item.a} />
              ))  
            }
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4 sm:px-4 lg:px-4">
        <div className="max-w-4xl mx-auto">
          <div
            className={`rounded-sm p-12 text-center ${
              activeRole === "recruiter"
                ? "bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800"
                : "bg-gradient-to-br from-green-600 via-emerald-700 to-teal-800"
            } text-white relative overflow-hidden`}
          >
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                  backgroundSize: "40px 40px",
                }}
              />
            </div>

            <div className="relative">
              <h2 className="text-4xl font-bold mb-6">
                Ready to{" "}
                {activeRole === "recruiter"
                  ? "Transform Your Hiring?"
                  : "Experience Better Interviews?"}
              </h2>

              <p className="text-xl mb-10 opacity-90 max-w-2xl mx-auto">
                {activeRole === "recruiter"
                  ? "Join thousands of companies already hiring smarter with AI interviews."
                  : "Join thousands of candidates who've found their dream roles through fair interviews."}
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleSignup}
                  className={`px-4 py-4 bg-white ${
                    activeRole === "recruiter"
                      ? "text-blue-600"
                      : "text-green-600"
                  } font-semibold rounded-sm hover:bg-gray-100 transition-all transform hover:-translate-y-0.5 shadow-lg`}
                >
                  Start Hiring
                </button>

                <button
                  onClick={handleDemo}
                  className="px-4 py-4 bg-transparent border-2 border-white/30 text-white font-semibold rounded-sm hover:bg-white/10 transition-all"
                >
                  {activeRole === "recruiter"
                    ? "Schedule Demo"
                    : "Try Sample Interview"}
                </button>
              </div>

              <p className="mt-8 text-sm opacity-80">
                Simple pricing • Pay per interview • No subscriptions
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-12 pb-8 px-4 sm:px-4 lg:px-4 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center mb-8">
            <div className="flex items-center gap-3 mb-6 md:mb-0">
              <div
                className={`h-9 w-9 rounded-sm flex items-center justify-center ${
                  activeRole === "recruiter"
                    ? "bg-gradient-to-br from-blue-500 to-indigo-500"
                    : "bg-gradient-to-br from-green-500 to-emerald-500"
                }`}
              >
                <SparklesIcon className="h-5 w-5" />
              </div>
              <span className="font-bold text-xl">InterviewAI</span>
            </div>

            <div className="flex flex-wrap gap-4 text-gray-400">
              <a href="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </a>
              <a href="/terms" className="hover:text-white transition-colors">
                Terms of Service
              </a>
              <a
                href="/security"
                className="hover:text-white transition-colors"
              >
                Security
              </a>
              <a href="/contact" className="hover:text-white transition-colors">
                Contact
              </a>
              <button
                onClick={() =>
                  handleRoleSwitch(
                    activeRole === "recruiter" ? "candidate" : "recruiter",
                  )
                }
                className="hover:text-white transition-colors"
              >
                View as {activeRole === "recruiter" ? "Candidate" : "Recruiter"}
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 text-center text-gray-500 text-sm">
            © {new Date().getFullYear()} InterviewAI. All rights reserved. AI
            interviews. Simple pricing. Better hiring decisions.
          </div>
        </div>
      </footer>
    </div>
  );
}

// Reusable Components
function FeatureCard({ icon: Icon, title, description, color }) {
  return (
    <div className="group bg-white p-8 rounded-sm border border-gray-200 hover:border-gray-200 transition-all duration-300 hover:shadow-lg">
      <div
        className={`inline-flex h-14 w-14 rounded-sm items-center justify-center mb-6 ${
          color === "blue"
            ? "bg-blue-50 text-blue-600 group-hover:bg-blue-100"
            : "bg-green-50 text-green-600 group-hover:bg-green-100"
        } transition-colors`}
      >
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-xl font-semibold mb-4 text-gray-800">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({
  number,
  title,
  description,
  icon: Icon,
  isMiddle = false,
}) {
  return (
    <div className="relative">
      <div
        className={`absolute -top-6 -left-6 h-12 w-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
          isMiddle
            ? "bg-gradient-to-r from-purple-500 to-pink-500"
            : "bg-gradient-to-r from-blue-500 to-indigo-500"
        } z-10`}
      >
        {number}
      </div>
      <div className="bg-white p-8 rounded-sm border border-gray-200 shadow-sm relative">
        <div className="h-12 w-12 rounded-sm bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center mb-6">
          <Icon className="h-6 w-6 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold mb-4 text-gray-800">{title}</h3>
        <p className="text-gray-600">{description}</p>
      </div>
    </div>
  );
}

function StatCard({ value, label, description, color }) {
  return (
    <div className="text-center p-8">
      <div
        className={`text-5xl font-bold mb-4 ${
          color === "blue" ? "text-blue-600" : "text-green-600"
        }`}
      >
        {value}
      </div>
      <h3 className="text-lg font-semibold mb-3 text-gray-800">{label}</h3>
      <p className="text-gray-600 text-sm">{description}</p>
    </div>
  );
}

function UseCaseCard({ title, desc }) {
  return (
    <div className="bg-white p-6 rounded-sm border hover:shadow-lg transition">
      <h3 className="text-xl font-semibold mb-2 text-gray-800">{title}</h3>
      <p className="text-gray-600 text-sm">{desc}</p>
    </div>
  );
}

function SecurityCard({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-4 p-6 border rounded-sm bg-gray-50">
      <Icon className="h-8 w-8 text-blue-600" />
      <span className="font-semibold text-gray-800">{title}</span>
    </div>
  );
}

function PricingCard({ title, price, features = [], highlighted, isCustom }) {
  return (
    <div
      className={`p-8 rounded-sm border bg-white text-left ${
        highlighted
          ? "border-blue-600 shadow-xl scale-[1.02]"
          : "border-gray-200"
      }`}
    >
      <h3 className="text-2xl font-bold mb-2">{title}</h3>
      <div className="text-4xl font-bold mb-6 text-blue-600">{price}</div>

      <ul className="space-y-3 text-gray-600 mb-8">
        {features.map((f, i) => (
          <li key={i}>✓ {f}</li>
        ))}
      </ul>

      <button
        onClick={() => {
          if (isCustom) {
            window.location.href = "/contact";
          }
        }}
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

function FAQItem({ q, a }) {
  return (
    <div className="border border-gray-200 rounded-sm p-6">
      <h4 className="font-semibold text-lg mb-2">{q}</h4>
      <p className="text-gray-600">{a}</p>
    </div>
  );
}
