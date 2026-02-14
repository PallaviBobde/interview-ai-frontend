"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  ClockIcon,
  SparklesIcon,
  CheckCircleIcon,
  XCircleIcon,
  BriefcaseIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import Button from "../../../components/ui/Button";
import Link from "next/link";

/* ---------------- STATUS MAP (EXACT STYLE AS RECRUITER JOB CARD) ---------------- */
const STATUS_MAP = {
  not_started: {
    label: "Not started",
    color: "bg-gray-100 text-gray-700 border-gray-200",
  },
  started: {
    label: "Started",
    color: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
  },
  in_progress: {
    label: "In progress",
    color: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
  },
  completed: {
    label: "Completed",
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
  expired: {
    label: "Expired",
    color: "bg-rose-50 text-rose-600 border-rose-100",
  },
};

const STATUS_PRIORITY = {
  not_started: 0,
  started: 1,
  in_progress: 1,
  completed: 2,
  expired: 2,
};

export default function CandidateInterviewsPage() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [nowTs, setNowTs] = useState(0);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          job_posting (
            id,
            title,
            job_interview (
              id,
              title,
              difficulty_level,
              interview_type,
              time_limit_min,
              total_questions,
              status
            )
          ),
          interview_attempt!left (
            id,
            status,
            job_interview_id,
            start_time
          )
        `,
        )
        .eq("candidate_id", user.id)
        .eq("application_status", "shortlisted")
        .order("applied_at", { ascending: false });

      if (error) console.error(error);

      const withInterviews = (data || []).filter((row) => {
        // @ts-ignore
        const interview = row.job_posting.job_interview;;
        const attemptStatus = row.interview_attempt?.[0]?.status;
        const isResumableOrDone =
          attemptStatus === "started" ||
          attemptStatus === "in_progress" ||
          attemptStatus === "completed";

        return (
          interview &&
          interview.status === "active" &&
          (row.application_status === "shortlisted" || isResumableOrDone)
        );
      });

      const sorted = [...withInterviews].sort((a, b) => {
        // @ts-ignore
        const aStatus = a.interview_attempt?.status || "not_started";
        // @ts-ignore
        const bStatus = b.interview_attempt?.status || "not_started";
        return STATUS_PRIORITY[aStatus] - STATUS_PRIORITY[bStatus];
      });

      setRows(sorted);
      setNowTs(Date.now());
      setLoading(false);
    };

    load();
  }, [user]);

  const isAttemptExpired = (row) => {
    const attempt = row.interview_attempt?.[0];
    if (!attempt || attempt.status === "completed") return false;
    if (!attempt.start_time) return false;
    const limit = row.job_posting?.job_interview?.time_limit_min;
    if (!limit) return false;
    const startedAt = new Date(attempt.start_time).getTime();
    if (Number.isNaN(startedAt)) return false;
    return nowTs - startedAt > limit * 60 * 1000;
  };

  const pendingRows = rows.filter((row) => {
    const status = row.interview_attempt?.[0]?.status;
    return status !== "completed" && !isAttemptExpired(row);
  });

  const completedRows = rows.filter((row) => {
    const status = row.interview_attempt?.[0]?.status;
    return status === "completed" || isAttemptExpired(row);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-4 py-4">
      {/* HEADER - EXACT STYLE AS RECRUITER JOBS PAGE */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
            Interviews
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Complete AI interviews for your shortlisted jobs
          </p>
        </div>

        {/* VIEW TOGGLE - EXACT STYLE AS RECRUITER JOBS PAGE */}
        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" />
            <span className="hidden sm:inline">Grid</span>
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" />
            <span className="hidden sm:inline">List</span>
          </Toggle>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-white border border-gray-100 rounded-xl" />
          <div className="h-24 bg-white border border-gray-100 rounded-xl" />
          <div className="h-24 bg-white border border-gray-100 rounded-xl" />
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <div className="flex flex-col items-center max-w-sm mx-auto">
            <div className="p-3 bg-gray-50 rounded-full mb-4">
              <BriefcaseIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No interviews available
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              You don&apos;t have any pending interviews. Apply to jobs and get shortlisted to receive interview invitations.
            </p>
            <Button
              href="/jobs"
              className="bg-[#39b7fb] hover:bg-[#39b7fb]/90 text-white"
            >
              Browse Jobs
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* PENDING SECTION */}
          {pendingRows.length > 0 && (
            <Section title="Pending interviews" count={pendingRows.length}>
              {view === "grid" ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {pendingRows.map((row) => (
                    <InterviewCard key={row.id} row={row} nowTs={nowTs} />
                  ))}
                </div>
              ) : (
                <InterviewTable
                  rows={pendingRows}
                  showActionColumn
                  nowTs={nowTs}
                />
              )}
            </Section>
          )}

          {/* COMPLETED SECTION */}
          {completedRows.length > 0 && (
            <Section title="Completed interviews" count={completedRows.length}>
              {view === "grid" ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {completedRows.map((row) => (
                    <InterviewCard key={row.id} row={row} nowTs={nowTs} />
                  ))}
                </div>
              ) : (
                <InterviewTable
                  rows={completedRows}
                  showActionColumn={false}
                  nowTs={nowTs}
                />
              )}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- TOGGLE - EXACT STYLE AS RECRUITER JOBS PAGE ---------------- */
const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all
      ${active
        ? "bg-white shadow-sm text-gray-900"
        : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
      }
    `}
  >
    {children}
  </button>
);

/* ---------------- INTERVIEW CARD - EXACT STYLE AS RECRUITER JOB CARD ---------------- */
const InterviewCard = ({ row, nowTs }) => {
  const interview = row.job_posting?.job_interview;
  const attempt = row.interview_attempt?.[0];
  
  const isExpired = (() => {
    if (!attempt || attempt.status === "completed") return false;
    if (!attempt.start_time) return false;
    if (!interview?.time_limit_min) return false;
    const startedAt = new Date(attempt.start_time).getTime();
    if (Number.isNaN(startedAt)) return false;
    return nowTs - startedAt > interview.time_limit_min * 60 * 1000;
  })();

  const statusKey = isExpired ? "expired" : attempt?.status || "not_started";
  const status = STATUS_MAP[statusKey];

  let action;

  if (statusKey === "completed") {
    action = (
      <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-100 text-emerald-700">
        <CheckCircleSolid className="w-4 h-4 mr-1.5" />
        Completed
      </span>
    );
  } else if (statusKey === "expired") {
    action = (
      <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-100 text-rose-700">
        <XCircleIcon className="w-4 h-4 mr-1.5" />
        Expired
      </span>
    );
  } else {
    action = (
      <Button
        href={`/interviews/${interview.id}?applicationId=${row.id}`}
        target="_blank"
        size="sm"
        className="bg-[#39b7fb] hover:bg-[#39b7fb]/90 text-white py-3 px-4"
        rightIcon={<ChevronRightIcon className="w-4 h-4" />}
      >
        {attempt ? "Resume Interview" : "Start Interview"}
      </Button>
    );
  }

  return (
    <article
      className={`
        group relative overflow-hidden bg-white rounded-xl border border-gray-200
        transition-all duration-200
        hover:border-gray-300 hover:shadow-lg hover:-translate-y-0.5
      `}
    >
      {/* AI Interview Badge - EXACT STYLE AS RECRUITER JOB CARD */}
      {interview?.interview_type === "ai" && (
        <div className="absolute top-0 right-0 z-10">
          <div className="px-2 py-1 bg-[#39b7fb]/10 rounded-bl-lg">
            <div className="flex items-center gap-1.5">
              <SparklesIcon className="w-3 h-3 text-[#39b7fb] flex-shrink-0" />
              <span className="text-xs text-[#39b7fb] tracking-wide whitespace-nowrap">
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
            </div>

            <h3 className="text-base font-semibold text-gray-900 line-clamp-2 break-words group-hover:text-[#39b7fb] transition-colors">
              {row.job_posting.title}
            </h3>
          </div>
        </div>

        {/* Meta Info - EXACT STYLE AS RECRUITER JOB CARD */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-4">
          <span className="flex items-center gap-1.5 whitespace-nowrap capitalize">
            {interview?.interview_type}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap capitalize">
            {interview?.difficulty_level}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            {interview?.total_questions} questions
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            {interview?.time_limit_min} min
          </span>
        </div>

        {/* Pre-interview instructions - only for pending */}
        {statusKey !== "completed" && statusKey !== "expired" && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700">
            
            <p className="font-medium mb-1">{attempt ? "Ensure:":"Before you start:"}</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Quiet environment</li>
              <li>Stable internet</li>
              <li>Cannot pause</li>
            </ul>
          </div>
        )}

        {/* Divider - EXACT STYLE AS RECRUITER JOB CARD */}
        <div className="border-t border-gray-100 mb-4" />

        {/* Actions - EXACT STYLE AS RECRUITER JOB CARD */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {attempt?.start_time && (
              <span className="text-xs text-gray-500">
                Started {new Date(attempt.start_time).toLocaleDateString()}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {action}
          </div>
        </div>
      </div>
    </article>
  );
};

/* ---------------- INTERVIEW TABLE - EXACT STYLE AS RECRUITER JOBS LIST VIEW ---------------- */
const InterviewTable = ({ rows, showActionColumn = true, nowTs }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50/80 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Job
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Difficulty
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Duration
              </th>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              {showActionColumn && (
                <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => {
              const interview = row.job_posting?.job_interview;
              const attempt = row.interview_attempt?.[0];
              const isExpired = (() => {
                if (!attempt || attempt.status === "completed") return false;
                if (!attempt.start_time) return false;
                if (!interview?.time_limit_min) return false;
                const startedAt = new Date(attempt.start_time).getTime();
                if (Number.isNaN(startedAt)) return false;
                return Date.now() - startedAt > interview.time_limit_min * 60 * 1000;
              })();
              const statusKey = isExpired ? "expired" : attempt?.status || "not_started";
              const status = STATUS_MAP[statusKey];

              let action = null;

              if (showActionColumn && statusKey === "expired") {
                action = (
                  <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-100 text-rose-700">
                    <XCircleIcon className="w-4 h-4 mr-1.5" />
                    Expired
                  </span>
                );
              } else if (showActionColumn && statusKey !== "completed") {
                action = (
                  <Button
                    href={`/interviews/${interview.id}?applicationId=${row.id}`}
                    target="_blank"
                    size="sm"
                    className="bg-[#39b7fb] hover:bg-[#39b7fb]/90 text-white"
                    rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                  >
                    {attempt ? "Resume" : "Start"}
                  </Button>
                );
              }

              return (
                <tr key={row.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900 group-hover:text-[#39b7fb] transition-colors capitalize">
                      {row.job_posting.title}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600 capitalize">
                    {interview?.interview_type}
                  </td>
                  <td className="px-6 py-4 text-gray-600 capitalize">
                    {interview?.difficulty_level}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {interview?.time_limit_min} min
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md border ${status.color}`}
                    >
                      {status.label}
                    </span>
                  </td>
                  {showActionColumn && (
                    <td className="px-6 py-4 text-right">
                      {action}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- SECTION - EXACT STYLE AS RECRUITER JOBS PAGE ---------------- */
const Section = ({ title, count, children }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium bg-white border border-gray-200 rounded-lg text-gray-500">
        <span className="font-semibold mr-1">{count}</span>
        {count === 1 ? "interview" : "interviews"}
      </span>
    </div>
    {children}
  </div>
);
