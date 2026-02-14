"use client";

import { useState, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import Link from "next/link";
import {
  PencilSquareIcon,
  UsersIcon,
  SparklesIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import Button from "../ui/Button";
import ShareInterviewModal from "../dashboard/recruiter/ShareInterviewModal";

/* ---------------------------------- utils --------------------------------- */

const STATUS_MAP = {
  open: {
    label: "Active",
    color: "bg-emerald-50 text-emerald-400 border-emerald-100",
  },
  draft: {
    label: "Draft",
    color: "bg-slate-50 text-slate-400 border-slate-100",
  },
  closed: {
    label: "Closed",
    color: "bg-rose-50 text-rose-400 border-rose-100",
  },
};

const getPublicInterviewUrl = (interviewId) => {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/interviews/${interviewId}`;
};

const formatLPA = (amount, period) => {
  const yearly = period === "monthly" ? amount * 12 : amount;
  return (yearly / 100000).toFixed(1);
};

export default function RecruiterJobCard({ job, onEdit }) {
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const status = STATUS_MAP[job.status];

  const isClosingSoon = useMemo(() => {
    if (!job.application_deadline) return false;
    return dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;
  }, [job.application_deadline]);

  const daysUntilDeadline = useMemo(() => {
    if (!job.application_deadline) return null;
    return dayjs(job.application_deadline).diff(dayjs(), "day");
  }, [job.application_deadline]);

  const hasInterview = Boolean(job.interviewId);
  const canUseAIInterview = job.ai_interview_enabled;

  const copyInterviewLink = useCallback(async () => {
    if (!job.interviewId) return;
    await navigator.clipboard.writeText(getPublicInterviewUrl(job.interviewId));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [job.interviewId]);

  return (
    <>
      <article
        className={`
        group relative overflow-hidden bg-white rounded-xl border border-gray-200
        transition-all duration-200
        hover:border-gray-300 hover:shadow-lg hover:-translate-y-0.5
      `}
      >
        {/* AI Interview Badge */}
        {job.ai_interview_enabled && (
          <div className="absolute top-0 right-0 z-10">
            <div className="px-2 py-1 bg-[#39b7fb]/10 rounded-bl-lg">
              <div className="flex items-center gap-1.5">
                <SparklesIcon className="w-3 h-3 text-[#39b7fb] flex-shrink-0" />
                <span className="text-xs text-[#39b7fb]  tracking-wide whitespace-nowrap">
                  AI Interview
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {status && (
                  <span
                    className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md border ${status.color}`}
                  >
                    {status.label}
                  </span>
                )}

                {isClosingSoon && daysUntilDeadline !== null && (
                  <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-500 border border-amber-100">
                    Closes in {daysUntilDeadline}d
                  </span>
                )}
              </div>

              <Link
                href={`/dashboard/recruiter/jobs/${job.id}`}
                className="group/title"
              >
                <h3 className="text-base font-semibold text-gray-900 line-clamp-2 break-words group-hover/title:text-[#39b7fb] transition-colors">
                  {job.title}
                </h3>
              </Link>
            </div>

            <button
              onClick={onEdit}
              className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-gray-50 transition-colors"
              aria-label="Edit job"
            >
              <PencilSquareIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-4">
            {job.experience_min !== null && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {/* <span className="text-gray-400">📋</span> */}
                {job.experience_min}
                {job.experience_max ? `–${job.experience_max}` : "+"} yrs
              </span>
            )}

            {job.salary_min && job.salary_max && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {/* <span className="text-gray-400">💰</span> */}₹
                {formatLPA(job.salary_min, job.salary_period)}–
                {formatLPA(job.salary_max, job.salary_period)}L
              </span>
            )}

            {job.openings_count && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {/* <span className="text-gray-400">👥</span> */}
                {job.openings_count} opening
                {job.openings_count !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {/* Description */}
          {job.description && (
            <p className="text-sm text-gray-600 line-clamp-2 break-words mb-4">
              {job.description}
            </p>
          )}

          {/* Divider */}
          <div className="border-t border-gray-100 mb-4" />

          {/* Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="primary"
                leftIcon={<UsersIcon className="w-4 h-4" />}
                href={`/dashboard/recruiter/jobs/${job.id}/applications`}
              >
                View Applications
              </Button>

              {canUseAIInterview && job.job_interview && (
                <Button
                  href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                  variant="secondary"
                >
                  Interview Results →
                </Button>
              )}

              {canUseAIInterview && !job.job_interview && (
                <Button
                  leftIcon={<SparklesIcon className="w-4 h-4" />}
                  href={`/dashboard/recruiter/jobs/${job.id}/interview`}
                  variant="outline"
                >
                  Add AI Interview
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              {canUseAIInterview && job.job_interview && (
                <button
                  onClick={() => setShowShareModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#39b7fb] transition-colors whitespace-nowrap"
                >
                  <ShareIcon className="w-4 h-4 flex-shrink-0" />
                  <span>Share Interview Link</span>
                </button>
              )}

              {hasInterview && job.interviewCount > 0 && (
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  <strong className="text-gray-900">
                    {job.interviewCount}
                  </strong>{" "}
                  interviewed
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
      {showShareModal && (
        <ShareInterviewModal
          interviewId={job.interviewId}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </>
  );
}
