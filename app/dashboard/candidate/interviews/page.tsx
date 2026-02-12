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
} from "@heroicons/react/24/outline";
import Button from "../../../components/ui/Button";

const STATUS = {
  not_started: {
    label: "Not started",
    color: "bg-gray-100 text-gray-700",
    icon: ClockIcon,
  },
  started: {
    label: "Started",
    color: "bg-[#b9e5ff] text-[#1e9fe6]",
    icon: SparklesIcon,
  },
  in_progress: {
    label: "In progress",
    color: "bg-[#b9e5ff] text-[#1e9fe6]",
    icon: SparklesIcon,
  },
  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-700",
    icon: CheckCircleIcon,
  },
  expired: {
    label: "Expired",
    color: "bg-gray-100 text-gray-700",
    icon: ClockIcon,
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
        .order("applied_at", { ascending: false });

      if (error) console.error(error);

      const withInterviews = (data || []).filter((row) => {
        // @ts-ignore
        const interview = row.job_posting.job_interview;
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
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4 text-gray-700">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Interviews</h1>
          <p className="text-gray-600">
            Interviews available for your job applications
          </p>
        </div>

        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" />
            Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" />
            List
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
        <div className="bg-white border border-gray-200 rounded-sm p-12 text-center text-gray-500">
          No interviews available yet.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Pending */}
          {pendingRows.length > 0 && (
            <Section title="Pending interviews" count={pendingRows.length}>
              {view === "grid" ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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

          {/* Completed */}
          {completedRows.length > 0 && (
            <Section title="Completed interviews" count={completedRows.length}>
              {view === "grid" ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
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

const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition ${
      active
        ? "bg-white shadow-sm text-gray-900"
        : "text-gray-500 hover:text-gray-700"
    }`}
  >
    {children}
  </button>
);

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
  const status = STATUS[statusKey];

  let action;

  if (statusKey === "completed") {
    action = <span className="text-xs text-gray-500">Interview completed</span>;
  } else if (statusKey === "expired") {
    action = <span className="text-xs text-gray-500">Interview expired</span>;
  } else {
    action = (
      <Button
        href={`/interviews/${interview.id}?applicationId=${row.id}`}
        target="_blank"
      >
        {attempt ? "Resume Interview →" : "Start Interview →"}
      </Button>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-6 flex flex-col justify-between hover:shadow-sm transition">
      <div>
        <h3 className=" font-semibold text-gray-900 capitalize">
          {row.job_posting.title}
        </h3>
        <span
          className={`inline-flex items-center gap-1 mt-3 px-3 py-1 text-xs font-medium rounded-full ${status.color}`}
        >
          {status.label}
        </span>

        <div className="mt-4 text-sm text-gray-500 space-y-1">
          <p>Type: {interview.interview_type}</p>
          <p>Difficulty: {interview.difficulty_level}</p>
          <p>
            {interview.total_questions} questions · {interview.time_limit_min}{" "}
            min
          </p>
        </div>
      </div>
      {/* Pre-interview instructions */}
      {statusKey !== "completed" && statusKey !== "expired" && (
        <div className="mt-4 text-xs text-gray-600 bg-[#b9e5ff]/30 border border-[#b9e5ff] rounded-lg p-3">
          <p className="font-medium text-gray-700 mb-1">Before you start:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li>Ensure a quiet environment</li>
            <li>Stable internet connection required</li>
            <li>You cannot pause once the interview begins</li>
          </ul>
        </div>
      )}

      <div className="mt-6 border-t border-gray-100 pt-4 flex justify-end">
        {action}
      </div>
    </div>
  );
};

const InterviewTable = ({ rows, showActionColumn = true, nowTs }) => {
  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr className="hover:bg-gray-50 transition font-semibold">
            <th className="px-5 py-3 font-medium border-r border-gray-200">
              Job
            </th>
            <th className="px-5 py-3 font-medium border-r border-gray-200">
              Interview
            </th>
            <th className="px-5 py-3 font-medium border-r border-gray-200">
              Difficulty
            </th>
            <th className="px-5 py-3 font-medium border-r border-gray-200">
              Duration
            </th>
            <th className="px-5 py-3 font-medium border-r border-gray-200">
              Status
            </th>

            {showActionColumn && (
              <th className="px-5 py-3 font-medium">Action</th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-200">
          {rows.map((row) => {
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
            const statusKey = isExpired
              ? "expired"
              : attempt?.status || "not_started";
            const status = STATUS[statusKey];

            let action = null;

            if (showActionColumn && statusKey === "expired") {
              action = (
                <span className="text-xs text-gray-500">Interview expired</span>
              );
            } else if (showActionColumn && statusKey !== "completed") {
              action = (
                <Button
                  href={`/interviews/${interview.id}?applicationId=${row.id}`}
                  target="_blank"
                >
                  {attempt ? "Resume Interview →" : "Start Interview →"}
                </Button>
              );
            }

            return (
              <tr key={row.id} className="hover:bg-gray-50">
                <td className="px-5 py-4 font-medium text-gray-900 border-r border-gray-200 capitalize">
                  {row.job_posting.title}
                </td>

                <td className="px-5 py-4 capitalize border-r border-gray-200">
                  {interview.interview_type}
                </td>

                <td className="px-5 py-4 capitalize border-r border-gray-200">
                  {interview.difficulty_level}
                </td>

                <td className="px-5 py-4 border-r border-gray-200">
                  {interview.time_limit_min} min
                </td>

                <td className="px-5 py-4 border-r border-gray-200">
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${status.color}`}
                  >
                    {status.label}
                  </span>
                </td>

                {showActionColumn && <td className="px-5 py-4">{action}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const Section = ({ title, count, children }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      <span className="text-xs  rounded-lg flex justify-center items-center shadow-2xl border border-gray-100 bg-white p-2 text-[#39b7fb]">
        <span className="font-semibold mr-1 text-[#39b7fb]">{count}</span>
        interviews
      </span>
    </div>
    {children}
  </div>
);
