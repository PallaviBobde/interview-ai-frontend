"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import Loader from "../../../../../components/common/Loader";
import {
  EyeIcon,
} from "@heroicons/react/24/outline";
import { InterviewModal } from "../../../../../components/dashboard/InterviewModal";

export default function InterviewPerformancePage() {
  const { jobId } = useParams();

  const [job, setJob] = useState(null);
  const [jobInterview, setJobInterview] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data: jobData } = await supabase
        .from("job_posting")
        .select("title")
        .eq("id", jobId)
        .single();

      const { data: interview } = await supabase
        .from("job_interview")
        .select("id")
        .eq("job_posting_id", jobId)
        .maybeSingle();

      if (!interview) {
        setLoading(false);
        return;
      }

      const { data: attemptsData } = await supabase
        .from("interview_attempt")
        .select(
          `
          id,
          status,
          overall_score,
          candidate_profile ( first_name, last_name ),
          interview_evaluation (
            final_summary,
            strengths,
            weaknesses,
            ai_decision
          )
        `
        )
        .eq("job_interview_id", interview.id)
        .order("created_at", { ascending: false });

      setJob(jobData);
      setJobInterview(interview);
      setAttempts(attemptsData || []);
      setLoading(false);
    };

    load();
  }, [jobId]);

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading interview results..." />
    );
  }

  if (!jobInterview) {
    return (
      <div className="p-10 text-center text-gray-500">
        No interview configured for this job.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{job?.title}</h1>
          <p className="text-gray-600">AI Interview Results</p>
        </div>

        {/* List */}
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
          {attempts.map((a) => (
            <div
              key={a.id}
              className="px-6 py-4 flex justify-between items-center hover:bg-gray-50"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {a.candidate_profile?.first_name}{" "}
                  {a.candidate_profile?.last_name}
                </p>
                <StatusBadge status={a.status} />
              </div>

              <div className="flex items-center gap-6">
                <CircularScore score={a.overall_score} />
                <DecisionBadge value={a.interview_evaluation?.ai_decision} />
                <button
                  onClick={() => setSelected(a)}
                  className="flex items-center gap-2 text-purple-600 text-sm"
                >
                  <EyeIcon className="w-4 h-4" />
                  View
                </button>
              </div>
            </div>
          ))}

          {attempts.length === 0 && (
            <div className="p-10 text-center text-gray-500">
              No candidates have attempted this interview yet.
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {selected && (
        <InterviewModal attempt={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

const StatusBadge = ({ status }) => {
  const map = {
    completed: "bg-green-100 text-green-700",
    in_progress: "bg-yellow-100 text-yellow-700",
    abandoned: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`mt-1 inline-block px-2 py-0.5 rounded-full text-xs ${map[status]}`}
    >
      {status.replace("_", " ")}
    </span>
  );
};

const DecisionBadge = ({ value }) => {
  if (!value) return null;

  const styles = {
    strong_hire: "bg-green-600 text-white",
    hire: "bg-blue-600 text-white",
    maybe: "bg-yellow-500 text-white",
    reject: "bg-red-600 text-white",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium ${styles[value]}`}
    >
      {value.replace("_", " ").toUpperCase()}
    </span>
  );
};

const CircularScore = ({ score, size = 48 }) => {
  if (score === null || score === undefined) return null;

  const percent = (score / 10) * 100;
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  const color = score >= 7 ? "#16a34a" : score >= 4 ? "#facc15" : "#dc2626";

  return (
    <div className="relative">
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>

      <div
        className="absolute inset-0 flex items-center justify-center text-xs font-semibold"
        style={{ color }}
      >
        {score}
      </div>
    </div>
  );
};
