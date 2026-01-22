"use client";

import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import Loader from "../common/Loader";

export default function InterviewFeedbackModal({ open, onClose, interview }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState<any>(null);

  useEffect(() => {
    if (!open || !interview?.jobInterviewId || !user) return;

    const loadFeedback = async () => {
      setLoading(true);
      setEvaluation(null);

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

      setEvaluation(data || null);
      setLoading(false);
    };

    loadFeedback();
  }, [open, interview?.jobInterviewId, user]);

  if (!open || !interview || !user) return null;

  return (
    <Modal open={open} onClose={onClose} title="Interview Feedback">
      {/* CONTEXT */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          {interview.jobTitle}
        </h2>

        <div className="mt-3 flex flex-wrap gap-2">
          {interview.difficulty && (
            <Badge label={`Difficulty: ${interview.difficulty}`} />
          )}
          {interview.type && <Badge label={interview.type} />}
          {interview.duration && (
            <Badge label={`${interview.duration} minutes`} />
          )}
        </div>
      </div>

      {/* BODY */}
      {loading ? (
        <div className="py-16">
          <Loader role="candidate" text="Preparing your feedback…" />
        </div>
      ) : !evaluation ? (
        <EmptyState text="Your feedback is being generated. Please check back shortly." />
      ) : (
        <div className="space-y-4">
          <PerformanceSummary score={evaluation.score} />

          <FeedbackCard
            title="What you did well"
            description="Areas where you showed confidence and clarity."
            text={evaluation.strengths}
          />

          <FeedbackCard
            title="What you can improve"
            description="Focus on these to strengthen your performance."
            text={evaluation.weaknesses}
          />

          <FeedbackCard
            title="Overall takeaway"
            description="Summary of your interview."
            text={evaluation.final_summary}
            subtle
          />
        </div>
      )}
    </Modal>
  );
}

/* ---------------- UI HELPERS ---------------- */

const Badge = ({ label }) => (
  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#b9e5ff] text-[#1e9fe6]">
    {label}
  </span>
);

const EmptyState = ({ text }) => (
  <div className="py-12 text-center text-sm text-gray-500">{text}</div>
);

const PerformanceSummary = ({ score }: { score: number }) => {
  const band =
    score >= 8
      ? {
          title: "Strong performance",
          message:
            "You handled the interview confidently and demonstrated strong skills for this role.",
          badge: "bg-green-100 text-green-700",
        }
      : score >= 5
        ? {
            title: "Good progress",
            message:
              "You showed solid understanding. With a few improvements, you can level up further.",
            badge: "bg-[#b9e5ff] text-[#1e9fe6]",
          }
        : {
            title: "Learning stage",
            message:
              "This interview highlighted learning opportunities, which is completely normal.",
            badge: "bg-gray-100 text-gray-700",
          };

  return (
    <div className="rounded-xl border border-gray-100 p-5 bg-white space-y-3">
      {/* Band */}
      <div className="flex items-center gap-3">
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${band.badge}`}
        >
          {band.title}
        </span>
      </div>

      {/* Message */}
      <p className="text-sm text-gray-700">{band.message}</p>
    </div>
  );
};

const FeedbackCard = ({ title, description, text, subtle = false }) => (
  <div
    className={`rounded-xl border border-gray-100 p-5 ${
      subtle ? "bg-gray-50" : "bg-white"
    }`}
  >
    <h3 className="font-semibold text-gray-900">{title}</h3>
    <p className="text-xs text-gray-500 mt-1 mb-3">{description}</p>

    <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
      {text || "—"}
    </p>
  </div>
);
