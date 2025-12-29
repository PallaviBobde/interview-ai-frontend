import { supabase } from "../../../lib/supabaseClient";
import { ChatBubbleLeftRightIcon, SparklesIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";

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


export function InterviewModal({ attempt, onClose }) {
  const [transcript, setTranscript] = useState([]);

  useEffect(() => {
    supabase
      .from("interview_message")
      .select("role, content, sequence_no")
      .eq("interview_attempt_id", attempt.id)
      .order("sequence_no")
      .then(({ data }) => setTranscript(data || []));
  }, [attempt.id]);

  const evalData = attempt.interview_evaluation;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center text-gray-600">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <CircularScore score={attempt.overall_score} size={56} />

            <div>
              <h2 className="font-semibold text-lg">
                {attempt.candidate_profile.first_name}{" "}
                {attempt.candidate_profile.last_name}
              </h2>
              <p className="text-sm text-gray-500">AI Interview</p>
            </div>
          </div>

          <button onClick={onClose}>
            <XMarkIcon className="w-6 h-6 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 grid md:grid-cols-2 gap-6">
          {/* AI Evaluation */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <SparklesIcon className="w-5 h-5 text-purple-600" />
              <h3 className="font-semibold">AI Evaluation</h3>
            </div>

            <p className="text-gray-700">{evalData.final_summary}</p>

            <div>
              <p className="font-medium text-green-700">Strengths</p>
              <p className="text-sm text-gray-700">{evalData.strengths}</p>
            </div>

            <div>
              <p className="font-medium text-red-700">Weaknesses</p>
              <p className="text-sm text-gray-700">{evalData.weaknesses}</p>
            </div>

            <DecisionBadge value={evalData.ai_decision} />
          </div>

          {/* Transcript */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ChatBubbleLeftRightIcon className="w-5 h-5 text-gray-600" />
              <h3 className="font-semibold">Transcript</h3>
            </div>

            <div className="border border-gray-200 rounded-lg p-3 max-h-[400px] overflow-y-auto text-sm space-y-2">
              {transcript.map((m, i) => (
                <p key={i}>
                  <b>{m.role === "ai" ? "AI" : "Candidate"}:</b> {m.content}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}