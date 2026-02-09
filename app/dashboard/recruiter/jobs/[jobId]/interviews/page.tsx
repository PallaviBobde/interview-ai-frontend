"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import Loader from "../../../../../components/common/Loader";
import { EyeIcon } from "@heroicons/react/24/outline";
import { InterviewModal } from "../../../../../components/dashboard/InterviewModal";
import Button from "../../../../../components/ui/Button";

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
    start_time,
    end_time,
    created_at,
      start_time,
      end_time,
      fullscreen_exits,
      tab_switches,
      mic_disabled_count,
      cam_disabled_count,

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
  `,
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
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {job?.title}
            </h1>
            <p className="text-sm text-gray-500">AI interview performance</p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
              <tr>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Candidate
              </th>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Status
              </th>
              <th className="px-4 py-3 text-center border-r border-gray-100">
                Score
              </th>
              <th className="px-4 py-3 text-center border-r border-gray-100">
                AI Decision
              </th>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Recommendation
              </th>
              <th className="px-4 py-3 text-center border-r border-gray-100">
                Summary
              </th>
              <th className="px-4 py-3 text-center border-r border-gray-100">
                Integrity
              </th>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Started
              </th>
              <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-gray-700">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50 transition">
                  {/* Candidate */}
                  <td className="px-4 py-3 border-r border-gray-100">
                    <p className="font-medium text-gray-900">
                      {a.candidate_profile?.first_name}{" "}
                      {a.candidate_profile?.last_name}
                    </p>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 text-gray-500 border-r border-gray-100">
                    <StatusBadge status={a.status} />
                  </td>

                  <td className="px-4 py-4 text-center border-r border-gray-100">
                    <div className="flex flex-col items-center gap-1">
                      <CircularScore
                        score={a.interview_evaluation?.score}
                        max={10}
                        size={36}
                      />
                      {a.interview_evaluation?.score && (
                        <span className="text-xs text-gray-500">
                          {" "}
                          {a.interview_evaluation?.score} /10
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-center border-r border-gray-100">
                    <div className="flex flex-col items-center gap-1">
                      <CircularScore
                        score={a.interview_evaluation?.hire_confidence}
                        max={100}
                        size={36}
                      />
                      {a.interview_evaluation?.hire_confidence && (
                        <span className="text-xs text-gray-500">
                          {" "}
                          {a.interview_evaluation?.hire_confidence} %
                        </span>
                      )}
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
                    {a.start_time
                      ? new Date(a.start_time).toLocaleString()
                      : "—"}
                  </td>

                  {/* Action */}
                  <td className="px-4 py-3 text-right">
                    <Button
                      onClick={() => setSelected(a)}
                      leftIcon={<EyeIcon className="w-4 h-4" />}
                      variant="secondary"
                    >
                      View Feedback
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {attempts.length === 0 && (
            <div className="py-20 text-center text-gray-500">
              <p className="text-sm font-medium text-gray-900">
                No interview attempts yet
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Candidates will appear here once interviews are completed
              </p>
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
    completed: "bg-green-50 text-green-700",
    in_progress: "bg-yellow-50 text-yellow-700",
    abandoned: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium ${map[status]}`}
    >
      {status.replace("_", " ").toLowerCase()}
    </span>
  );
};

const DecisionBadge = ({ value }) => {
  if (!value) return null;

  const styles = {
    strong_hire: "bg-green-50 text-green-700",
    hire: "bg-blue-50 text-blue-700",
    maybe: "bg-yellow-50 text-yellow-700",
    reject: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${styles[value]}`}
    >
      {value.replace("_", " ")}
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
