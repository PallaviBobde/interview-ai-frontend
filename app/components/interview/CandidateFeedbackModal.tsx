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
    <Modal open={open} onClose={onClose} title="Your Interview Feedback">
      {/* Context */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          {interview.jobTitle}
        </h2>

        <div className="mt-3 flex flex-wrap gap-2 text-sm text-gray-600">
          {interview.difficulty && (
            <Badge label={`Difficulty: ${interview.difficulty}`} />
          )}
          {interview.type && <Badge label={`${interview.type} interview`} />}
          {interview.duration && (
            <Badge label={`${interview.duration} minutes`} />
          )}
        </div>
      </div>

      {/* STATES */}
      {loading ? (
        <EmptyState text="We’re preparing your personalized feedback…" />
      ) : !evaluation ? (
        <EmptyState text="Your feedback is being generated. Please check back shortly." />
      ) : (
        <div className="space-y-4">
          {/* PERFORMANCE SUMMARY */}
          <PerformanceSummary score={evaluation.score} />

          {/* WHAT WENT WELL */}
          <FeedbackCard
            title="What you did well"
            description="These are the areas where you performed confidently."
            tone="positive"
            text={evaluation.strengths}
          />

          {/* IMPROVEMENT */}
          <FeedbackCard
            title="What you can improve"
            description="Focus on these to perform even better next time."
            tone="neutral"
            text={evaluation.weaknesses}
          />

          {/* OVERALL TAKEAWAY */}
          <FeedbackCard
            title="Overall takeaway"
            description="A short summary of your interview."
            tone="summary"
            text={evaluation.final_summary}
          />
        </div>
      )}
    </Modal>
  );
}

/* ---------- UI HELPERS ---------- */

const Badge = ({ label }) => (
  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
    {label}
  </span>
);

const EmptyState = ({ text }) => (
  <div className="py-12 text-center text-gray-500 text-sm">
    {text}
  </div>
);

const PerformanceSummary = ({ score }: { score: number }) => {
  const band =
    score >= 8
      ? {
          title: "Strong performance",
          message:
            "You handled the interview confidently and demonstrated strong skills for this role.",
          color: "bg-green-50 border-green-200 text-green-700",
        }
      : score >= 5
      ? {
          title: "Good progress",
          message:
            "You showed solid understanding. With a few improvements, you can level up further.",
          color: "bg-yellow-50 border-yellow-200 text-yellow-700",
        }
      : {
          title: "Growing stage",
          message:
            "This interview highlighted learning opportunities - which is completely normal.",
          color: "bg-gray-50 border-gray-200 text-gray-700",
        };

  return (
    <div
      className={`rounded-sm border p-5 ${band.color}`}
    >
      <h3 className="font-semibold mb-1">{band.title}</h3>
      <p className="text-sm">{band.message}</p>
    </div>
  );
};

const FeedbackCard = ({ title, description, text, tone }) => {
  const toneStyles = {
    positive: "bg-green-50 border-green-200",
    neutral: "bg-yellow-50 border-yellow-200",
    summary: "bg-gray-50 border-gray-200",
  };

  return (
    <div className={`border rounded-sm p-5 ${toneStyles[tone]}`}>
      <h3 className="font-semibold text-gray-900">{title}</h3>
      <p className="text-xs text-gray-600 mt-1 mb-3">{description}</p>
      <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
        {text || "—"}
      </p>
    </div>
  );
};
