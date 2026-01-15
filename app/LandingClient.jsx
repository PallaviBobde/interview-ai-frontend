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
                ? "AI-powered interviews that screen candidates faster while eliminating bias. Reduce time-to-hire by 60% with structured, data-driven insights."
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
                Get Started Free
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

            <p className="mt-10 text-sm text-gray-500">
              Currently viewing as{" "}
              <span className="font-semibold text-gray-900 capitalize">
                {activeRole}
              </span>
              . Switch roles to see how it works for{" "}
              {activeRole === "recruiter" ? "candidates" : "recruiters"}.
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
                <FeatureCard
                  icon={BoltIcon}
                  title="10x Screening Speed"
                  description="Screen more candidates in less time with automated, on-demand interviews"
                  color="blue"
                />
                <FeatureCard
                  icon={ChartBarIcon}
                  title="Data-Driven Insights"
                  description="Get AI-powered analysis and structured feedback for objective comparisons"
                  color="blue"
                />
                <FeatureCard
                  icon={ScaleIcon}
                  title="Bias-Free Evaluation"
                  description="Standardized questions and scoring eliminate unconscious bias"
                  color="blue"
                />
                <FeatureCard
                  icon={UserGroupIcon}
                  title="Team Collaboration"
                  description="Share candidate profiles and insights with your entire hiring team"
                  color="blue"
                />
                <FeatureCard
                  icon={CurrencyDollarIcon}
                  title="Cost Efficiency"
                  description="Reduce hiring costs by 40% with streamlined screening processes"
                  color="blue"
                />
                <FeatureCard
                  icon={DevicePhoneMobileIcon}
                  title="Mobile-First Experience"
                  description="Candidates can complete interviews on any device, anywhere"
                  color="blue"
                />
              </>
            ) : (
              <>
                <FeatureCard
                  icon={CalendarIcon}
                  title="Interview Anytime"
                  description="Complete interviews at your convenience—no scheduling required"
                  color="green"
                />
                <FeatureCard
                  icon={LightBulbIcon}
                  title="Clear Expectations"
                  description="Know exactly what skills will be assessed before you begin"
                  color="green"
                />
                <FeatureCard
                  icon={ShieldCheckIcon}
                  title="Fair Evaluation"
                  description="Standardized questions ensure equal opportunity for all candidates"
                  color="green"
                />
                <FeatureCard
                  icon={ClockIcon}
                  title="Take Your Time"
                  description="No rush—think through your answers without pressure"
                  color="green"
                />
                <FeatureCard
                  icon={AcademicCapIcon}
                  title="Learn & Improve"
                  description="Get feedback to enhance your interview skills for next time"
                  color="green"
                />
                <FeatureCard
                  icon={TrophyIcon}
                  title="Showcase Skills"
                  description="Present your true abilities in a structured, professional format"
                  color="green"
                />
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
                <UseCaseCard
                  title="Startups"
                  desc="Hire fast without a dedicated HR team"
                />
                <UseCaseCard
                  title="Enterprises"
                  desc="Standardize interviews across departments"
                />
                <UseCaseCard
                  title="Staffing Agencies"
                  desc="Screen thousands without burnout"
                />
                <UseCaseCard
                  title="Remote Teams"
                  desc="Hire globally without timezone friction"
                />
              </>
            ) : (
              <>
                <UseCaseCard
                  title="Freshers"
                  desc="Fair evaluation without bias"
                />
                <UseCaseCard
                  title="Professionals"
                  desc="Showcase real-world skills"
                />
                <UseCaseCard
                  title="Career Switchers"
                  desc="Prove capability, not just resume"
                />
                <UseCaseCard
                  title="Remote Job Seekers"
                  desc="Interview globally, stress-free"
                />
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
                  <StepCard
                    number="1"
                    title="Create Interview"
                    description="Set up structured interviews with role-specific questions in minutes"
                    icon={DocumentTextIcon}
                  />
                  <StepCard
                    number="2"
                    title="Invite Candidates"
                    description="Share interview links and let candidates complete them on their schedule"
                    icon={UserGroupIcon}
                    isMiddle
                  />
                  <StepCard
                    number="3"
                    title="Review & Hire"
                    description="Get AI-powered insights and make data-driven hiring decisions"
                    icon={ChartBarIcon}
                  />
                </>
              ) : (
                <>
                  <StepCard
                    number="1"
                    title="Apply for Roles"
                    description="Browse opportunities and submit your application with one click"
                    icon={BriefcaseIcon}
                  />
                  <StepCard
                    number="2"
                    title="Complete Interview"
                    description="Take the AI interview at your convenience—anytime, anywhere"
                    icon={PlayCircleIcon}
                    isMiddle
                  />
                  <StepCard
                    number="3"
                    title="Receive Feedback"
                    description="Get fair evaluation and timely updates on your application"
                    icon={AcademicCapIcon}
                  />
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
                <StatCard
                  value="60%"
                  label="Faster Time-to-Hire"
                  description="Companies reduce hiring timelines significantly"
                  color="blue"
                />
                <StatCard
                  value="40%"
                  label="Cost Reduction"
                  description="Lower screening costs with automated processes"
                  color="blue"
                />
                <StatCard
                  value="90%"
                  label="Candidate Satisfaction"
                  description="Higher satisfaction with transparent process"
                  color="blue"
                />
                <StatCard
                  value="10x"
                  label="More Candidates Screened"
                  description="Screen more applicants without extra hours"
                  color="blue"
                />
              </>
            ) : (
              <>
                <StatCard
                  value="0"
                  label="Scheduling Conflicts"
                  description="Interview anytime that works for you"
                  color="green"
                />
                <StatCard
                  value="100%"
                  label="Equal Opportunity"
                  description="Structured evaluation for all candidates"
                  color="green"
                />
                <StatCard
                  value="85%"
                  label="Less Interview Stress"
                  description="Reduced pressure in structured format"
                  color="green"
                />
                <StatCard
                  value="24/7"
                  label="Availability"
                  description="Complete interviews on your schedule"
                  color="green"
                />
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
            <SecurityCard icon={ShieldCheckIcon} title="GDPR Compliant" />
            <SecurityCard icon={LockOpenIcon} title="Encrypted Data" />
            <SecurityCard
              icon={EyeSlashIcon}
              title="No Candidate Data Selling"
            />
            <SecurityCard
              icon={ServerIcon}
              title="Secure Cloud Infrastructure"
            />
          </div>
        </div>
      </section>

      <section className="py-20 bg-white text-gray-700">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">
            Frequently Asked Questions
          </h2>

          <div className="space-y-4">
            <FAQItem
              q="Is InterviewAI replacing human interviews?"
              a="No. It enhances early screening so humans focus on the best candidates."
            />
            <FAQItem
              q="Can candidates retake interviews?"
              a="No retakes to ensure fairness and integrity."
            />
            <FAQItem
              q="Is my interview data private?"
              a="Yes. All data is encrypted and never shared with third parties."
            />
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
                  Start Free Trial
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
                No credit card required • Full platform access • 14-day free
                trial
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
                    activeRole === "recruiter" ? "candidate" : "recruiter"
                  )
                }
                className="hover:text-white transition-colors"
              >
                View as {activeRole === "recruiter" ? "Candidate" : "Recruiter"}
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 text-center text-gray-500 text-sm">
            © {new Date().getFullYear()} InterviewAI. All rights reserved.
            Making hiring efficient, fair, and human for everyone.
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

function TestimonialCard({ quote, author, role, color }) {
  return (
    <div className="bg-white p-8 rounded-sm border border-gray-200 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3, 4, 5].map((star) => (
          <div key={star} className="h-5 w-5 text-yellow-400">
            ★
          </div>
        ))}
      </div>
      <p className="text-gray-700 text-lg mb-8 italic">"{quote}"</p>
      <div className="flex items-center gap-4">
        <div
          className={`h-12 w-12 rounded-full ${
            color === "blue" ? "bg-blue-100" : "bg-green-100"
          }`}
        />
        <div>
          <div className="font-semibold text-gray-800">{author}</div>
          <div className="text-sm text-gray-600">{role}</div>
        </div>
      </div>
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

function PricingCard({ title, price, features = [], highlighted }) {
  return (
    <div
      className={`p-8 rounded-sm border ${
        highlighted ? "border-blue-600 shadow-xl" : "bg-white"
      }`}
    >
      <h3 className="text-2xl font-bold mb-4">{title}</h3>
      <div className="text-4xl font-bold mb-6 text-blue-600">{price}</div>
      <ul className="space-y-3 text-gray-600">
        {features.map((f, i) => (
          <li key={i}>✓ {f}</li>
        ))}
      </ul>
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
