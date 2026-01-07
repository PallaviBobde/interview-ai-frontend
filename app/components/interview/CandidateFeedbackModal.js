"use client";

import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import { supabase } from "../../../lib/supabaseClient";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

export default function InterviewFeedbackModal({
  open,
  onClose,
  attemptId,
}) {
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState(null);

  useEffect(() => {
    if (!attemptId || !open) return;

    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("interview_evaluation")
        .select("*")
        .eq("interview_attempt_id", attemptId)
        .single();

      if (!error) setEvaluation(data);
      setLoading(false);
    };

    load();
  }, [attemptId, open]);

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title="AI Interview Feedback">
      {loading ? (
        <div className="p-8 text-center text-gray-500">
          Loading feedback...
        </div>
      ) : !evaluation ? (
        <div className="p-8 text-center text-gray-500">
          No feedback available yet.
        </div>
      ) : (
        <div className="space-y-6 max-w-2xl">
          {/* Score */}
          {/* <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border">
            <div>
              <p className="text-sm text-gray-500">Overall Score</p>
              <p className="text-3xl font-bold text-gray-900">
                {evaluation.hire_confidence}%
              </p>
            </div>

            <div className="flex items-center gap-2">
              <SparklesIcon className="w-5 h-5 text-purple-600" />
              <span className="font-medium capitalize">
                {evaluation.ai_decision}
              </span>
            </div>
          </div> */}

          <Section
            title="Strengths"
            icon={CheckCircleIcon}
            text={evaluation.strengths}
          />

          <Section
            title="Weaknesses"
            icon={ExclamationTriangleIcon}
            text={evaluation.weaknesses}
          />

          {/* <Section
            title="Communication"
            text={evaluation.communication_notes}
          />

          <Section
            title="Technical Skills"
            text={evaluation.technical_notes}
          /> */}

          <Section
            title="Final Summary"
            text={evaluation.final_summary}
          />

          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

const Section = ({ title, icon: Icon, text }) => (
  <div>
    <div className="flex items-center gap-2 mb-1">
      {Icon && <Icon className="w-4 h-4 text-gray-600" />}
      <h3 className="font-semibold text-gray-800">{title}</h3>
    </div>
    <p className="text-gray-700 whitespace-pre-line">
      {text || "—"}
    </p>
  </div>
);
