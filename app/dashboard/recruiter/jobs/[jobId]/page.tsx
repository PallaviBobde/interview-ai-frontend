"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import Loader from "../../../../components/common/Loader";
import Button from "../../../../components/ui/Button";
import EditJobModal from "../../../../components/dashboard/EditJobModal";
import {
  BuildingOffice2Icon,
  PencilSquareIcon,
  UsersIcon,
  SparklesIcon,
  BriefcaseIcon,
  MapPinIcon,
  ClockIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import dayjs from "dayjs";
import ShareInterviewModal from "@/app/components/common/ShareInterviewModal";

/* ---------------- STATUS BADGE (MATCHING CARD STYLE) ---------------- */
const STATUS_MAP = {
  open: {
    label: "Active",
    color: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  draft: {
    label: "Draft",
    color: "bg-slate-50 text-slate-700 border-slate-100",
  },
  closed: {
    label: "Closed",
    color: "bg-rose-50 text-rose-700 border-rose-100",
  },
};

const StatusBadge = ({ status }) => {
  const statusConfig = STATUS_MAP[status] || STATUS_MAP.draft;

  return (
    <span
      className={`
        inline-flex items-center
        px-2.5 py-1 text-xs font-medium
        rounded-md border capitalize
        ${statusConfig.color}
      `}
    >
      {statusConfig.label}
    </span>
  );
};

/* ---------------- SKILL BADGE ---------------- */
const SkillBadge = ({ skill, type = "required" }) => {
  const styles = {
    required: "bg-[#39b7fb]/10 text-[#39b7fb] border-transparent",
    optional: "bg-gray-50 text-gray-600 border-gray-200",
  };

  return (
    <span
      className={`
        px-3 py-1.5 text-xs font-medium
        rounded-lg border
        transition-colors
        ${styles[type]}
      `}
    >
      {skill}
    </span>
  );
};

/* ---------------- DEADLINE BADGE ---------------- */
const DeadlineBadge = ({ deadline }) => {
  if (!deadline) return null;

  const daysUntil = dayjs(deadline).diff(dayjs(), "day");
  const isClosingSoon = daysUntil <= 7 && daysUntil >= 0;

  if (!isClosingSoon) return null;

  return (
    <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-700 border border-amber-100">
      <ClockIcon className="w-3.5 h-3.5 mr-1" />
      Closes in {daysUntil}d
    </span>
  );
};

export default function JobDetailPage() {
  const { jobId } = useParams();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);

  /* ---------------- FETCH JOB ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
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
              description
            ),
            job_interview (
              id,
              interview_attempt ( id )
            )
          `
          )
          .eq("id", jobId)
          .single();

        if (error) throw error;

        // Add interview data
        const interview = data.job_interview?.[0];
        const jobWithInterview = {
          ...data,
          interviewId: interview?.id ?? null,
          interviewCount: interview?.interview_attempt?.length ?? 0,
        };

        setJob(jobWithInterview);
      } catch (error) {
        console.error("Error loading job:", error);
      } finally {
        setLoading(false);
      }
    };

    if (jobId) load();
  }, [jobId]);

  /* ---------------- FETCH RECRUITER ---------------- */
  useEffect(() => {
    const fetchRecruiter = async () => {
      const { data } = await supabase
        .from("recruiter_profile")
        .select("company_id")
        .single();

      setCompanyId(data?.company_id);
    };

    fetchRecruiter();
  }, []);

  /* ---------------- SAVE JOB (for EditModal) ---------------- */
  const saveJob = async (updatedJob, id) => {
    try {
      const { error } = await supabase
        .from("job_posting")
        .update({
          ...updatedJob,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id || jobId);

      if (error) throw error;

      // Update local state
      setJob((prev) => ({
        ...prev,
        ...updatedJob,
      }));

      setEditingJob(null);
    } catch (error) {
      console.error("Error saving job:", error);
    }
  };

  /* ---------------- STATES ---------------- */
  if (loading) {
    return <Loader fullScreen text="Loading job..." />;
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Job not found
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            The job posting you're looking for doesn't exist.
          </p>
          <Button
            onClick={() => router.push("/dashboard/recruiter/jobs")}
            variant="primary"
          >
            Back to Jobs
          </Button>
        </div>
      </div>
    );
  }

  if (companyId && job.company_id !== companyId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-4xl mb-4">🔒</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Access Restricted
          </h3>
          <p className="text-sm text-gray-500">
            You do not have permission to view this job.
          </p>
        </div>
      </div>
    );
  }

  const daysUntilDeadline = job.application_deadline
    ? dayjs(job.application_deadline).diff(dayjs(), "day")
    : null;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Navigation */}
        <div className="mb-4">
          <button
            onClick={() => router.push("/dashboard/recruiter/jobs")}
            className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <span className="mr-2">←</span>
            Back to Jobs
          </button>
        </div>

        {/* Hero Section - Modern Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 mb-4 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            {/* Left Content */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <StatusBadge status={job.status} />
                <DeadlineBadge deadline={job.application_deadline} />
                {job.ai_interview_enabled && (
                  <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md bg-[#39b7fb]/10 text-[#39b7fb] border border-[#39b7fb]/20">
                    <SparklesIcon className="w-3.5 h-3.5 mr-1" />
                    AI Interview Enabled
                  </span>
                )}
              </div>

              <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-4 capitalize">
                {job.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <div className="flex items-center gap-2">
                  {job.company?.logo_url ? (
                    <Image
                      src={job.company.logo_url}
                      alt={job.company.name}
                      width={24}
                      height={24}
                      unoptimized
                      className="h-6 w-6 rounded-md object-contain border border-gray-200 bg-white"
                    />
                  ) : (
                    <div className="h-6 w-6 rounded-md bg-gray-100 flex items-center justify-center">
                      <BuildingOffice2Icon className="h-4 w-4 text-gray-400" />
                    </div>
                  )}
                  <span className="font-medium text-gray-900">
                    {job.company?.name}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-gray-600">
                  <MapPinIcon className="w-4 h-4" />
                  <span>
                    {job.location || job.company?.location || "Remote"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-gray-600">
                  <BriefcaseIcon className="w-4 h-4" />
                  <span className="capitalize">
                    {job.work_mode?.replace("_", " ") || "Full time"}
                  </span>
                </div>
              </div>
            </div>

            {/* Edit Button - Now opens modal */}
            <button
              onClick={() => setEditingJob(job)}
              className="flex-shrink-0 p-3 rounded-xl text-gray-400 hover:text-[#39b7fb] hover:bg-gray-50 transition-colors"
              aria-label="Edit job"
            >
              <PencilSquareIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Content - Main Job Details */}
          <div className="lg:col-span-2 space-y-5">
            {/* Description Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Job Description
              </h2>
              <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed whitespace-pre-line">
                {job.description || "No description provided."}
              </div>
            </div>

            {/* Skills Card */}
            {(job.skills_required?.length > 0 ||
              job.skills_optional?.length > 0) && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Skills & Requirements
                </h2>

                {job.skills_required?.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">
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
                    <h3 className="text-sm font-medium text-gray-700 mb-3">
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

            {/* Screening Questions Card */}
            {job?.screening_questions?.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Screening Questions
                </h2>
                <div className="space-y-4">
                  {job.screening_questions.map((q, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-xs font-medium flex items-center justify-center">
                        {i + 1}
                      </span>
                      <p className="text-sm text-gray-700">{q.question}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar - Actions & Details */}
          <aside className="lg:sticky lg:top-24 h-fit space-y-5">
            {/* Actions Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-900 mb-4">
                Quick Actions
              </h3>
              <div className="space-y-3">
                <Button
                  href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                  className="w-full"
                  leftIcon={<UsersIcon className="w-4 h-4" />}
                >
                  View Applications ({job.interviewCount || 0})
                </Button>

                {job.ai_interview_enabled && (
                  <Button
                    href={`/dashboard/recruiter/jobs/${job.id}/interview`}
                    variant="secondary"
                    className="w-full"
                    leftIcon={<SparklesIcon className="w-4 h-4" />}
                  >
                    Interview Results
                  </Button>
                )}
                
                <Button
                  variant="outline"
                  leftIcon={<ShareIcon className="w-4 h-4 flex-shrink-0" />}
                  className="w-full"
                  onClick={() => setShowShareModal(true)}
                >
                  Share Job Link
                </Button>
              </div>
            </div>

            {/* Company Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-900 mb-4">
                Company Information
              </h3>
              <div className="flex items-start gap-3">
                {job.company?.logo_url ? (
                  <Image
                    src={job.company.logo_url}
                    alt={job.company.name}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-12 w-12 rounded-lg object-contain border border-gray-200 bg-white"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center">
                    <BuildingOffice2Icon className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 mb-1">
                    {job.company?.name}
                  </p>
                  {job.company?.location && (
                    <p className="text-xs text-gray-500 mb-2">
                      <MapPinIcon className="w-3 h-3 inline mr-1" />
                      {job.company.location}
                    </p>
                  )}
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {job.company?.description ||
                      "No company description provided."}
                  </p>
                </div>
              </div>
            </div>

            {/* Job Details Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-900 mb-4">
                Job Details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Experience</span>
                  <span className="font-medium text-gray-900">
                    {job.experience_min ?? 0} – {job.experience_max ?? 0} years
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Openings</span>
                  <span className="font-medium text-gray-900">
                    {job.openings_count || 1}
                  </span>
                </div>

                {job.salary_min && job.salary_max && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Salary</span>
                    <span className="font-medium text-gray-900">
                      {job.salary_currency || "₹"} 
                      {job.salary_currency === "INR" 
                        ? ` ${(job.salary_min / 100000).toFixed(1)} – ${(job.salary_max / 100000).toFixed(1)} LPA`
                        : ` ${job.salary_min} – ${job.salary_max} / ${job.salary_period || "year"}`
                      }
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Employment Type</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {job.employment_type?.replace("_", " ") || "Full time"}
                  </span>
                </div>

                {job.application_deadline && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Deadline</span>
                    <span
                      className={`font-medium ${
                        daysUntilDeadline <= 7 && daysUntilDeadline >= 0
                          ? "text-amber-700"
                          : daysUntilDeadline < 0
                          ? "text-rose-600"
                          : "text-gray-900"
                      }`}
                    >
                      {dayjs(job.application_deadline).format("MMM D, YYYY")}
                      {daysUntilDeadline < 0 && (
                        <span className="ml-1 text-xs">(Expired)</span>
                      )}
                    </span>
                  </div>
                )}

                <div className="pt-3 mt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Posted on</span>
                    <span className="text-gray-500">
                      {dayjs(job.created_at).format("MMM D, YYYY")}
                    </span>
                  </div>

                  {job.updated_at && job.updated_at !== job.created_at && (
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-gray-400">Last updated</span>
                      <span className="text-gray-500">
                        {dayjs(job.updated_at).format("MMM D, YYYY")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Settings Card */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-900 mb-4">
                Interview Settings
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">AI Interview</span>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-md ${
                      job.ai_interview_enabled
                        ? "bg-[#39b7fb]/10 text-[#39b7fb]"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {job.ai_interview_enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Auto Reject</span>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-md ${
                      job.auto_reject_enabled
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {job.auto_reject_enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Share Interview Modal */}
      {showShareModal && (
        <ShareInterviewModal
          interviewId={job.interviewId}
          jobTitle={job.title}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Edit Job Modal - Same component used in RecruiterJobsPage */}
      {editingJob && (
        <EditJobModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={saveJob}
        />
      )}
    </div>
  );
}