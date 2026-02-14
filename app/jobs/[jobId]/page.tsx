"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import {
  BuildingOffice2Icon,
  BriefcaseIcon,
  MapPinIcon,
  ClockIcon,
  CurrencyRupeeIcon,
  AcademicCapIcon,
  SparklesIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  DocumentTextIcon,
  PuzzlePieceIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import Image from "next/image";
import Link from "next/link";
import Loader from "../../components/common/Loader";
import Button from "../../components/ui/Button";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";

dayjs.extend(relativeTime);

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ type = "featured" }) => {
  if (type === "featured") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-700 border border-amber-200">
        <SparklesIcon className="w-3.5 h-3.5" />
        Featured
      </span>
    );
  }
  if (type === "ai_interview") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-[#39b7fb]/10 text-[#39b7fb] border border-[#39b7fb]/20">
        <SparklesIcon className="w-3.5 h-3.5" />
        AI Interview
      </span>
    );
  }
  return null;
};

/* ---------------- DEADLINE BADGE ---------------- */
const DeadlineBadge = ({ deadline }) => {
  if (!deadline) return null;

  const daysUntil = dayjs(deadline).diff(dayjs(), "day");
  
  if (daysUntil < 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-rose-50 text-rose-700 border border-rose-200">
        <XCircleIcon className="w-3.5 h-3.5" />
        Expired
      </span>
    );
  }
  
  if (daysUntil <= 7) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-700 border border-amber-200">
        <ClockIcon className="w-3.5 h-3.5" />
        Closes in {daysUntil} {daysUntil === 1 ? 'day' : 'days'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-gray-50 text-gray-700 border border-gray-200">
      {/* <ClockIcon className="w-3.5 h-3.5" /> */}
      Open until {dayjs(deadline).format("MMM D, YYYY")}
    </span>
  );
};

/* -efined--------------- SKILL BADGE ---------------- */
const SkillBadge = ({ skill, type = "required" }) => {
  const styles = {
    required: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
    optional: "bg-gray-50 text-gray-600 border-gray-200",
  };

  return (
    <span
      className={`
        px-3 py-1.5 text-xs font-medium
        rounded-lg border
        transition-colors hover:bg-[#39b7fb]/20
        ${styles[type]}
      `}
    >
      {skill}
    </span>
  );
};

/* ---------------- INFO ROW ---------------- */
const InfoRow = ({ label, value, highlight = false }) => {
  if (!value && value !== 0) return null;
  
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        {/* <Icon className="w-4 h-4 text-gray-400" /> */}
        <span>{label}</span>
      </div>
      <span className={`text-sm font-medium ${highlight ? 'text-[#39b7fb]' : 'text-gray-900'}`}>
        {value}
      </span>
    </div>
  );
};

/* ---------------- COMPANY CARD ---------------- */
const CompanyCard = ({ company }) => {
  if (!company) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
        {/* <BuildingOffice2Icon className="w-5 h-5 text-[#39b7fb]" /> */}
        About the Company
      </h3>
      
      <div className="flex items-start gap-4">
        {/* Logo */}
        <div className="flex-shrink-0">
          {company.logo_url ? (
            <div className="relative h-16 w-16 rounded-xl border border-gray-200 bg-white overflow-hidden">
              <Image
                src={company.logo_url}
                alt={company.name}
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>
          ) : (
            <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 flex items-center justify-center">
              <BuildingOffice2Icon className="h-8 w-8 text-gray-400" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <h4 className="text-lg font-semibold text-gray-900 mb-1">
            {company.name}
          </h4>
          
          {company.location && (
            <div className="flex items-center gap-1.5 text-sm text-gray-600 mb-3">
              {/* <MapPinIcon className="w-4 h-4 text-gray-400" /> */}
              <span>{company.location}</span>
            </div>
          )}

          {company.description && (
            <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">
              {company.description}
            </p>
          )}

          {company.website && (
            <Link
              href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm text-[#39b7fb] font-medium hover:text-[#2aaae9] transition-colors mt-3"
            >
              Visit website
              <ArrowLeftIcon className="w-3 h-3 rotate-180" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- JOB OVERVIEW CARD ---------------- */
const JobOverviewCard = ({ job, daysUntilDeadline }) => {
  const formatSalary = () => {
    if (!job.salary_min || !job.salary_max) return "Not disclosed";
    
    if (job.salary_currency === "INR") {
      const minLPA = job.salary_period === "monthly" 
        ? (job.salary_min * 12) / 100000 
        : job.salary_min / 100000;
      const maxLPA = job.salary_period === "monthly" 
        ? (job.salary_max * 12) / 100000 
        : job.salary_max / 100000;
      return `₹${minLPA.toFixed(1)} – ${maxLPA.toFixed(1)} LPA`;
    }
    
    return `${job.salary_currency} ${job.salary_min} – ${job.salary_max} / ${job.salary_period}`;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
        {/* <BriefcaseIcon className="w-5 h-5 text-[#39b7fb]" /> */}
        Job Overview
      </h3>
      
      <div className="space-y-1">
        <InfoRow 
          // icon={AcademicCapIcon} 
          label="Experience" 
          value={`${job.experience_min ?? 0} – ${job.experience_max ?? 0} years`} 
        />
        
        <InfoRow 
          // icon={BriefcaseIcon} 
          label="Employment Type" 
          value={job.employment_type?.replace("_", " ") || "Full time"} 
        />
        
        <InfoRow 
          // icon={MapPinIcon} 
          label="Work Mode" 
          value={job.work_mode?.replace("_", " ") || "Remote"} 
        />
        
        <InfoRow 
          // icon={CurrencyRupeeIcon} 
          label="Salary" 
          value={formatSalary()} 
          highlight={true}
        />
        
        <InfoRow 
          // icon={UserGroupIcon} 
          label="Openings" 
          value={job.openings_count || 1} 
        />
        
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            {/* <ClockIcon className="w-4 h-4 text-gray-400" /> */}
            <span>Posted</span>
          </div>
          <span className="text-sm text-gray-900">
            {dayjs(job.created_at).fromNow()}
          </span>
        </div>
        
        {job.application_deadline && (
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              {/* <ClockIcon className="w-4 h-4 text-gray-400" /> */}
              <span>Deadline</span>
            </div>
            <span className={`text-sm font-medium ${
              daysUntilDeadline <= 7 && daysUntilDeadline >= 0
                ? "text-amber-700"
                : daysUntilDeadline < 0
                ? "text-rose-600"
                : "text-gray-900"
            }`}>
              {dayjs(job.application_deadline).format("MMM D, YYYY")}
              {daysUntilDeadline < 0 && " (Expired)"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- EMPTY STATE ---------------- */
const EmptyState = ({ type = "not-found" }) => {
  const config = {
    "not-found": {
      icon: "📋",
      title: "Job not found",
      description: "The job posting you're looking for doesn't exist or has been removed.",
      action: "Browse Jobs",
      href: "/jobs"
    },
    "unauthorized": {
      icon: "🔒",
      title: "Access Restricted",
      description: "You don't have permission to view this job posting.",
      action: "Go to Dashboard",
      href: "/dashboard"
    }
  };

  const { icon, title, description, action, href } = config[type];

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-8">
        <div className="text-5xl mb-4">{icon}</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-500 mb-6">{description}</p>
        <Button href={href} variant="primary">
          {action}
        </Button>
      </div>
    </div>
  );
};

/* ---------------- MAIN PAGE ---------------- */
export default function JobDetailPage() {
  const { jobId } = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  const [role, setRole] = useState("public");
  const [isOwner, setIsOwner] = useState(false);
  const effectiveRole = !user || !job ? "public" : role;
  const effectiveIsOwner = !user || !job ? false : isOwner;

  const [applied, setApplied] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const [applying, setApplying] = useState(false);
  const effectiveApplied = effectiveRole === "candidate" ? applied : false;

  /* ---------------- LOAD JOB ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("job_posting")
        .select(
          `
          *,
          company:companies (
            id,
            name,
            logo_url,
            location,
            description,
            website
          )
        `,
        )
        .eq("id", jobId)
        .single();

      if (error) {
        console.error("Error loading job:", error);
      }

      setJob(data);
      setLoading(false);
    };

    if (jobId) load();
  }, [jobId]);

  /* ---------------- DETECT ROLE ---------------- */
  useEffect(() => {
    if (!user || !job) return;

    const detectRole = async () => {
      // Check if recruiter
      const { data: recruiter } = await supabase
        .from("recruiter_profile")
        .select("company_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (recruiter) {
        setRole("recruiter");
        setIsOwner(recruiter.company_id === job.company_id);
        return;
      }

      // Check if candidate
      const { data: candidate } = await supabase
        .from("candidate_profile")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (candidate) {
        setRole("candidate");
      }
    };

    detectRole();
  }, [user, job]);

  /* ---------------- CHECK APPLIED ---------------- */
  useEffect(() => {
    if (effectiveRole !== "candidate" || !job || !user) return;

    const check = async () => {
      const { data } = await supabase
        .from("job_application")
        .select("id")
        .eq("candidate_id", user.id)
        .eq("job_posting_id", job.id)
        .maybeSingle();

      setApplied(!!data);
    };

    check();
  }, [effectiveRole, job, user]);

  /* ---------------- APPLY ---------------- */
  const handleApply = async (answers = {}) => {
    if (!user) {
      router.push(`/auth/login?role=candidate&redirect=/jobs/${jobId}`);
      return;
    }

    setApplying(true);

    let screeningPayload = null;
    if (job.screening_questions?.length) {
      screeningPayload = job.screening_questions.map((q, i) => ({
        question: q.question,
        answer: answers[i] || "",
      }));
    }

    const { error } = await supabase.from("job_application").insert({
      candidate_id: user.id,
      job_posting_id: job.id,
      application_status: "applied",
      screening_answers: screeningPayload,
    });

    if (!error) {
      setApplied(true);
      setShowApply(false);
    }

    setApplying(false);
  };

  const daysUntilDeadline = job?.application_deadline
    ? dayjs(job.application_deadline).diff(dayjs(), "day")
    : null;

  const isExpired = daysUntilDeadline < 0;

  /* ---------------- STATES ---------------- */
  if (loading) {
    return <Loader fullScreen text="Loading job details..." />;
  }

  if (!job) {
    return <EmptyState type="not-found" />;
  }

  // Check if user is candidate but not authorized
  if (effectiveRole === "recruiter" && !effectiveIsOwner) {
    return <EmptyState type="unauthorized" />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Navigation */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors group"
          >
            <div className="p-1.5 rounded-lg bg-white border border-gray-200 group-hover:border-gray-300 transition-colors">
              <ArrowLeftIcon className="w-4 h-4" />
            </div>
            <span>Back to Jobs</span>
          </button>
        </div>

        {/* Hero Section - Company Header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 mb-5">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            {/* Company Logo - Large */}
            <div className="flex-shrink-0">
              {job.company?.logo_url ? (
                <div className="relative h-20 w-20 md:h-24 md:w-24 rounded-2xl border border-gray-200 bg-white overflow-hidden">
                  <Image
                    src={job.company.logo_url}
                    alt={job.company?.name || "Company"}
                    fill
                    unoptimized
                    className="object-contain p-3"
                  />
                </div>
              ) : (
                <div className="h-20 w-20 md:h-24 md:w-24 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 flex items-center justify-center">
                  <BuildingOffice2Icon className="h-10 w-10 md:h-12 md:w-12 text-gray-400" />
                </div>
              )}
            </div>

            {/* Job Title & Company Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 capitalize">
                  {job.title}
                </h1>
                {job.is_featured && <StatusBadge type="featured" />}
                {job.ai_interview_enabled && <StatusBadge type="ai_interview" />}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-gray-900">
                    {job.company?.name}
                  </span>
                </div>
                
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  {/* <MapPinIcon className="w-4 h-4 text-gray-400" /> */}
                  <span>{job.location || job.company?.location || "Remote"}</span>
                </div>
                
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  {/* <BriefcaseIcon className="w-4 h-4 text-gray-400" /> */}
                  <span className="capitalize">{job.work_mode?.replace("_", " ") || "Full time"}</span>
                </div>
              </div>

              {/* Deadline Badge */}
              {job.application_deadline && (
                <DeadlineBadge deadline={job.application_deadline} />
              )}
            </div>

            {/* CTA Button - Prominent */}
            <div className="flex-shrink-0 w-full md:w-auto">
              {effectiveRole === "public" && (
                <Button
                  size="lg"
                  className="w-full md:w-auto bg-[#39b7fb] hover:bg-[#2aaae9] text-white px-8"
                  onClick={() =>
                    router.push(
                      `/auth/login?role=candidate&redirect=/jobs/${job.id}`,
                    )
                  }
                >
                  Login to Apply
                </Button>
              )}

              {effectiveRole === "candidate" && (
                <>
                  {effectiveApplied ? (
                    <div className="flex items-center gap-2 px-6 py-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
                      <CheckCircleSolid className="w-5 h-5" />
                      <span className="font-medium">Applied Successfully</span>
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      onClick={() => setShowApply(true)}
                      disabled={isExpired}
                      className={`w-full md:w-auto px-8 ${
                        isExpired 
                          ? 'bg-gray-300 cursor-not-allowed' 
                          : 'bg-[#39b7fb] hover:bg-[#2aaae9] text-white'
                      }`}
                    >
                      {isExpired ? 'Applications Closed' : 'Apply for this Job'}
                    </Button>
                  )}
                </>
              )}

              {effectiveRole === "recruiter" && effectiveIsOwner && (
                <div className="flex gap-3">
                  <Button
                    href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                    className="bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
                    leftIcon={<UserGroupIcon className="w-4 h-4" />}
                  >
                    View Applications
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Grid - 2 Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Job Description */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                {/* <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                  <DocumentTextIcon className="w-5 h-5 text-[#39b7fb]" />
                </div> */}
                <h2 className="text-lg font-semibold text-gray-900">
                  Job Description
                </h2>
              </div>
              <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed whitespace-pre-line">
                {job.description || "No description provided."}
              </div>
            </div>

            {/* Skills Section */}
            {(job.skills_required?.length > 0 || job.skills_optional?.length > 0) && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  {/* <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                    <PuzzlePieceIcon className="w-5 h-5 text-[#39b7fb]" />
                  </div> */}
                  <h2 className="text-lg font-semibold text-gray-900">
                    Skills & Requirements
                  </h2>
                </div>

                {job.skills_required?.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#39b7fb]" />
                      Required Skills
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {job.skills_required.map((skill, i) => (
                        <SkillBadge key={i} skill={skill} type="required" />
                      ))}
                    </div>
                  </div>
                )}

                {job.skills_optional?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                      Nice to Have
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {job.skills_optional.map((skill, i) => (
                        <SkillBadge key={i} skill={skill} type="optional" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Screening Questions */}
            {job?.screening_questions?.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  {/* <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                    <DocumentTextIcon className="w-5 h-5 text-[#39b7fb]" />
                  </div> */}
                  <h2 className="text-lg font-semibold text-gray-900">
                    Screening Questions
                  </h2>
                </div>
                <div className="space-y-4">
                  {job.screening_questions.map((q, i) => (
                    <div key={i} className="flex gap-3 p-4 bg-gray-50 rounded-lg border border-gray-100">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-white border border-gray-200 text-gray-600 text-xs font-medium flex items-center justify-center">
                        {i + 1}
                      </span>
                      <p className="text-sm text-gray-700">{q.question}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-4 flex items-center gap-1.5">
                  <ShieldCheckIcon className="w-4 h-4 text-gray-400" />
                  You&apos;ll answer these questions during application
                </p>
              </div>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-5">
            {/* Job Overview Card */}
            <JobOverviewCard job={job} daysUntilDeadline={daysUntilDeadline} />

            {/* Company Card */}
            <CompanyCard company={job.company} />

            {/* AI Interview Badge (if enabled) */}
            {/* {job.ai_interview_enabled && effectiveRole === "candidate" && !effectiveApplied && (
              <div className="bg-gradient-to-r from-[#39b7fb]/5 to-purple-500/5 border border-[#39b7fb]/20 rounded-xl p-6">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-lg bg-[#39b7fb]/10">
                    <SparklesIcon className="w-5 h-5 text-[#39b7fb]" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">
                      AI-Powered Interview
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      This job uses AI interviews for faster screening. You'll receive instant feedback and recommendations.
                    </p>
                  </div>
                </div>
              </div>
            )} */}

            {/* Trust & Safety */}
            {/* <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ShieldCheckIcon className="w-5 h-5 text-[#39b7fb]" />
                Trust & Safety
              </h3>
              <div className="space-y-3 text-xs text-gray-600">
                <div className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>Verified employer</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>Secure application process</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span>Your data is protected</span>
                </div>
              </div>
            </div> */}
          </div>
        </div>

        {/* Footer - Report Job */}
        <div className="mt-8 pt-6 border-t border-gray-200 flex justify-between items-center">
          <p className="text-xs text-gray-400">
            Job ID: {job.id}
          </p>
          {/* <button className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
            Report this job
          </button> */}
        </div>
      </div>

      {/* Apply Modal */}
      <JobDetailsModal
        open={showApply}
        job={job}
        onClose={() => setShowApply(false)}
        onApply={handleApply}
        isApplied={applied}
        applying={applying}
      />
    </div>
  );
}
