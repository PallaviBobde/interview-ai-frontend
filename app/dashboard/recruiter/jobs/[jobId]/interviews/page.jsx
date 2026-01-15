"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import Loader from "../../../../../components/common/Loader";
import { EyeIcon } from "@heroicons/react/24/outline";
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
    integrity_score,
    started_at,
    ended_at,
    created_at,

    candidate_profile (
      first_name,
      last_name
    ),

    interview_evaluation (
      ai_decision,
      score,
      hire_confidence,
      final_summary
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

  console.log("Attempts:", attempts);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{job?.title}</h1>
          <p className="text-gray-600">AI Interview Results</p>
        </div>

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-sm overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Candidate
                </th>
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Status
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Score
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  AI Decision
                </th>
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Recommendation
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Summary
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Integrity
                </th>
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Started
                </th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-gray-700">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50">
                  {/* Candidate */}
                  <td className="px-4 py-3 border-r border-gray-100">
                    <p className="font-medium text-gray-900">
                      {a.candidate_profile?.first_name}{" "}
                      {a.candidate_profile?.last_name}
                    </p>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-gray-500 uppercase border-r border-gray-100">
                    <StatusBadge status={a.status} />
                  </td>

                  <td className="px-4 py-4 text-center border-r border-gray-100">
                    <div className="flex flex-col items-center gap-1">
                      <CircularScore
                        score={a.interview_evaluation?.score}
                        max={10}
                        size={36}
                      />
                      {a.interview_evaluation?.score && <span className="text-xs text-gray-500"> {a.interview_evaluation?.score} /10</span>}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-center border-r border-gray-100">
                    <div className="flex flex-col items-center gap-1">
                      <CircularScore
                        score={a.interview_evaluation?.hire_confidence}
                        max={100}
                        size={36}
                      />
                      {a.interview_evaluation?.hire_confidence && <span className="text-xs text-gray-500"> {a.interview_evaluation?.hire_confidence} %</span>}
                    </div>
                  </td>

                  {/* Decision */}
                  <td className="px-4 py-4 text-center border-r border-gray-100">
                    <DecisionBadge
                      value={a.interview_evaluation?.ai_decision}
                    />
                  </td>

                  <td className="px-4 py-4 border-r border-gray-100">
                    <span className="text-sm text-gray-700">
                      {a.interview_evaluation?.final_summary}
                    </span>
                  </td>

                  {/* Integrity */}
                  <td className="px-4 py-3 text-center border-r border-gray-100">
                    <span
                      className={`text-sm font-semibold ${
                        a.integrity_score < 70
                          ? "text-red-600"
                          : a.integrity_score < 85
                          ? "text-yellow-600"
                          : "text-green-600"
                      }`}
                    >
                      {a.integrity_score}
                    </span>
                  </td>

                  {/* Started */}
                  <td className="px-4 py-3 text-sm text-gray-500 border-r border-gray-100">
                    {a.started_at
                      ? new Date(a.started_at).toLocaleString()
                      : "—"}
                  </td>

                  {/* Action */}
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelected(a)}
                      className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-800 font-medium text-sm"
                    >
                      <EyeIcon className="w-4 h-4" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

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

const CircularScore = ({
  score,
  max = 10, // 👈 NEW (default /10)
  size = 48,
  showValue = true,
}) => {
  if (score === null || score === undefined) return null;

  const safeScore = Math.min(score, max);
  const percent = (safeScore / max) * 100;

  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  // 🎨 Scale-aware colors
  const ratio = safeScore / max;
  const color =
    ratio >= 0.7
      ? "#16a34a" // green
      : ratio >= 0.4
      ? "#facc15" // yellow
      : "#dc2626"; // red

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

      {showValue && (
        <div
          className="absolute inset-0 flex items-center justify-center text-xs font-semibold"
          style={{ color }}
        >
          {safeScore}
        </div>
      )}
    </div>
  );
};
