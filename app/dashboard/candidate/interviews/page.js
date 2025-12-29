"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  ClockIcon,
  SparklesIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import InterviewFeedbackModal from "../../../components/interview/CandidateFeedbackModal";

const STATUS = {
  not_started: {
    label: "Not started",
    color: "bg-gray-100 text-gray-700",
    icon: ClockIcon,
  },
  in_progress: {
    label: "In progress",
    color: "bg-yellow-100 text-yellow-700",
    icon: SparklesIcon,
  },
  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-700",
    icon: CheckCircleIcon,
  },
};

export default function CandidateInterviewsPage() {
  const { user } = useAuth();

  const [rows, setRows] = useState([]);
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedAttempt, setSelectedAttempt] = useState(null);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("job_application")
        .select(
          `
          id,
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
          interview_attempt (
            id,
            status
          )
        `
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      if (error) console.error(error);

      const withInterviews = (data || []).filter((row) => {
        const interview = row.job_posting?.job_interview;
        return interview && interview.status === "active";
      });

      setRows(withInterviews);
      setLoading(false);
    };

    load();
  }, [user]);

  if (loading) {
    return <Loader fullScreen role="candidate" text="Loading interviews..." />;
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8 text-gray-700">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Interviews</h1>
          <p className="text-gray-600">
            Interviews available for your job applications
          </p>
        </div>

        <div className="flex bg-white border border-gray-200 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </Toggle>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500">
          No interviews available yet.
        </div>
      ) : view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rows.map((row) => (
            <InterviewCard
              key={row.id}
              row={row}
              setSelectedAttempt={setSelectedAttempt}
              setFeedbackOpen={setFeedbackOpen}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y">
          {rows.map((row) => (
            <InterviewRow key={row.id} row={row} />
          ))}
        </div>
      )}

      <InterviewFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        attemptId={selectedAttempt}
      />
    </div>
  );
}

const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg text-sm flex items-center gap-2 ${
      active ? "bg-gray-100" : ""
    }`}
  >
    {children}
  </button>
);

const InterviewCard = ({ row, setSelectedAttempt, setFeedbackOpen }) => {
  const interview = row.job_posting.job_interview;
  const attempt = row.interview_attempt?.[0];
  const statusKey = attempt?.status || "not_started";
  const status = STATUS[statusKey];
  const Icon = status.icon;

  let action;

  if (attempt) {
    action =
      attempt.status === "completed" ? (
        <button
          onClick={() => {
            setSelectedAttempt(attempt.id);
            setFeedbackOpen(true);
          }}
          className="text-green-600 font-medium"
        >
          View Feedback
        </button>
      ) : (
        <Link
          href={`/dashboard/candidate/interviews/${interview.id}`}
          className="text-purple-600 font-medium"
        >
          Resume Interview →
        </Link>
      );
  } else {
    action = (
      <Link
        href={`/dashboard/candidate/interviews/${interview.id}`}
        className="text-blue-600 font-medium"
      >
        Start Interview →
      </Link>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col justify-between">
      <div>
        <h3 className="font-semibold text-gray-900">{row.job_posting.title}</h3>

        <span
          className={`inline-flex items-center gap-1 mt-3 px-3 py-1 text-xs rounded-full ${status.color}`}
        >
          <Icon className="w-4 h-4" />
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

      <div className="mt-6 border-t border-gray-200 pt-4 flex justify-end">
        {action}
      </div>
    </div>
  );
};

const InterviewRow = ({ row }) => {
  const interview = row.job_posting.job_interview;
  const attempt = row.interview_attempt?.[0];
  const statusKey = attempt?.status || "not_started";
  const status = STATUS[statusKey];

  let action;

  if (attempt) {
    action =
      attempt.status === "completed" ? (
        <button
          onClick={() => {
            setSelectedAttempt(attempt.id);
            setFeedbackOpen(true);
          }}
          className="text-green-600 text-sm"
        >
          View
        </button>
      ) : (
        <Link
          href={`/dashboard/candidate/interviews/${interview.id}`}
          className="text-purple-600 text-sm"
        >
          Resume
        </Link>
      );
  } else {
    action = (
      <Link
        href={`/dashboard/candidate/interviews/${interview.id}`}
        className="text-blue-600 text-sm"
      >
        Start
      </Link>
    );
  }

  return (
    <div className="p-5 flex justify-between items-center">
      <div>
        <p className="font-medium">{row.job_posting.title}</p>
        <span className={`text-xs px-2 py-1 rounded-full ${status.color}`}>
          {status.label}
        </span>
      </div>

      {action}
    </div>
  );
};
