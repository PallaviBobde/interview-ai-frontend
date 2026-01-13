"use client";

import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";

export default function InterviewFeedbackModal({ open, onClose, interview }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState<any>(null);

  useEffect(() => {
    if (!open || !interview || !user) return;

    const loadFeedback = async () => {
      setLoading(true);

      // 1️⃣ Get attempt
      const { data: attempt } = await supabase
        .from("interview_attempt")
        .select("id")
        .eq("candidate_id", user.id)
        .eq("job_interview_id", Number(interview.jobInterviewId))
        .single();

      if (!attempt) {
        setLoading(false);
        return;
      }

      // 2️⃣ Get evaluation
      const { data } = await supabase
        .from("interview_evaluation")
        .select("*")
        .eq("interview_attempt_id", attempt.id)
        .single();

      setEvaluation(data);
      setLoading(false);
    };

    loadFeedback();
  }, [open, interview?.jobInterviewId, user]);

  if (!open || !interview || !user) return null;

  return (
    <Modal open={open} onClose={onClose} title="Interview feedback">
      {/* Interview context */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 capitalize">
          {interview.jobTitle}
        </h2>

        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {interview.difficulty && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
              Difficulty:{" "}
              <span className="font-medium capitalize">
                {interview.difficulty}
              </span>
            </span>
          )}

          {interview.type && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 capitalize">
              {interview.type} interview
            </span>
          )}

          {interview.duration && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
              {interview.duration} min
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-500">
          Preparing your feedback…
        </div>
      ) : !evaluation ? (
        <div className="p-8 text-center text-gray-500">
          Feedback will be available shortly.
        </div>
      ) : (
        <div className="p-6 border border-gray-200 rounded-lg">
          {/* Performance */}
          <PerformanceBand score={evaluation.score} />

          <Section
            title="What you did well"
            text={evaluation.strengths}
            iconColor="text-green-600"
          />

          <Section
            title="Areas to improve"
            text={evaluation.weaknesses}
            iconColor="text-yellow-600"
          />

          <Section title="Overall summary" text={evaluation.final_summary} />

        </div>
      )}
    </Modal>
  );
}

/* ---------- Helpers ---------- */

const PerformanceBand = ({ score }: { score: number }) => {
  const band =
    score >= 8
      ? {
          label: "Strong performance",
          tone: "You handled the interview confidently and showed strong potential.",
          color: "bg-green-50 text-green-700",
        }
      : score >= 5
      ? {
          label: "Good progress",
          tone: "You did well overall - a few improvements can help you grow.",
          color: "bg-yellow-50 text-yellow-700",
        }
      : {
          label: "Developing",
          tone: "This interview highlighted areas to work on - which is completely normal.",
          color: "bg-gray-50 text-gray-700",
        };

  return (
    <div className="mb-8 border-b border-gray-200 pb-6">
      <div className="flex items-center mb-2">
        <span
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${band.color}`}
        >
          {band.label}
        </span>
      </div>
      <p className="text-sm italic text-gray-500">{band.tone}</p>
    </div>
  );
};

const Section = ({ title, text, iconColor = "text-gray-500" }) => (
  <div className="mb-6 flex gap-3">
    <div>
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-gray-700 leading-relaxed whitespace-pre-line">
        {text || "—"}
      </p>
    </div>
  </div>
);
