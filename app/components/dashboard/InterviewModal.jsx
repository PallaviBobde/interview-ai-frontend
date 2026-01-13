import { supabase } from "../../../lib/supabaseClient";
import {
  XMarkIcon,
} from "@heroicons/react/24/outline";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import duration from "dayjs/plugin/duration";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(duration);
dayjs.extend(relativeTime);

const Field = ({ label, value }) => (
  <div className="space-y-1">
    <p className="text-xs uppercase tracking-wide text-gray-400">
      {label}
    </p>
    <p className="text-sm text-gray-700 whitespace-pre-line">
      {value ?? "—"}
    </p>
  </div>
);

const Metric = ({ label, value }) => (
  <div className="bg-gray-50 border rounded-lg p-3">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="text-sm font-semibold text-gray-800">
      {value ?? "—"}
    </p>
  </div>
);

const Section = ({ title, icon: Icon, children }) => (
  <div className="bg-white border rounded-lg p-5 space-y-4">
    <div className="flex items-center gap-2">
      {Icon && <Icon className="w-5 h-5 text-indigo-600" />}
      <h3 className="font-semibold text-gray-800">{title}</h3>
    </div>
    {children}
  </div>
);

const DecisionBadge = ({ value }) => {
  if (!value) return null;

  const styles = {
    hire: "bg-green-100 text-green-700",
    hold: "bg-yellow-100 text-yellow-700",
    reject: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[value]}`}
    >
      {value.toUpperCase()}
    </span>
  );
};

const formatDateTime = (value) => {
  if (!value) return "—";
  return dayjs(value).format("DD MMM YYYY, hh:mm A");
};

const formatDuration = (start, end) => {
  if (!start || !end) return "—";

  const diff = dayjs(end).diff(dayjs(start));
  const d = dayjs.duration(diff);

  const mins = Math.floor(d.asMinutes());
  const secs = d.seconds();

  return `${mins} min ${secs} sec`;
};


/* ---------------- Modal ---------------- */
export function InterviewModal({ attempt, onClose }) {
  const [transcript, setTranscript] = useState([]);
  const [evaluation, setEvaluation] = useState(null);

  useEffect(() => {
    supabase
      .from("interview_message")
      .select("role, content, sequence_no")
      .eq("interview_attempt_id", attempt.id)
      .order("sequence_no")
      .then(({ data }) => setTranscript(data || []));

    supabase
      .from("interview_evaluation")
      .select("*")
      .eq("interview_attempt_id", attempt.id)
      .single()
      .then(({ data }) => setEvaluation(data));
  }, [attempt.id]);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-gray-50 rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 bg-white border-b rounded-t-lg">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              {attempt.candidate_profile.first_name}{" "}
              {attempt.candidate_profile.last_name}
            </h2>
            <p className="text-sm text-gray-500">
              Interview Status: {attempt.status}
            </p>
          </div>

          <button onClick={onClose}>
            <XMarkIcon className="w-6 h-6 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* AI Evaluation */}
          <Section title="AI Evaluation">
            {!evaluation ? (
              <p className="text-sm text-gray-500">
                Evaluation is still being generated…
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <DecisionBadge value={evaluation.ai_decision} />
                  <p className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    Hire Confidence:{" "}
                    <span className="font-semibold">
                      {evaluation.hire_confidence}%
                    </span>
                  </p>
                </div>

                <Field label="Final Summary" value={evaluation.final_summary} />

                <div className="grid md:grid-cols-2 gap-6">
                  <Field label="Strengths" value={evaluation.strengths} />
                  <Field label="Weaknesses" value={evaluation.weaknesses} />
                  <Field
                    label="Communication Notes"
                    value={evaluation.communication_notes}
                  />
                  <Field
                    label="Technical Notes"
                    value={evaluation.technical_notes}
                  />
                  <Field
                    label="AI Recommendation"
                    value={evaluation.recommendation}
                  />
                </div>
              </>
            )}
          </Section>

          {/* Core Metrics */}
          <Section title="Key Signals">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Overall Score" value={attempt.overall_score} />
              <Metric label="Recommendation" value={attempt.recommendation} />
              <Metric label="Integrity Score" value={attempt.integrity_score} />
              <Metric label="AI Score" value={evaluation?.score} />
            </div>
          </Section>

          {/* Integrity / Behavior */}
          <Section title="Interview Integrity">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Fullscreen Exits" value={attempt.fullscreen_exits} />
              <Metric label="Tab Switches" value={attempt.tab_switches} />
              <Metric label="Mic Disabled" value={attempt.mic_disabled_count} />
              <Metric label="Camera Disabled" value={attempt.cam_disabled_count} />
            </div>
          </Section>

          {/* Timing */}
          <Section title="Timeline">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Started At" value={attempt.started_at} />
              <Field label="Ended At" value={attempt.ended_at} />
            </div>
          </Section>

          {/* Timeline */}
<Section title="Timeline">
  <div className="grid sm:grid-cols-3 gap-4">
    <Field
      label="Started At"
      value={formatDateTime(attempt.started_at)}
    />
    <Field
      label="Ended At"
      value={formatDateTime(attempt.ended_at)}
    />
    <Field
      label="Interview Duration"
      value={formatDuration(attempt.started_at, attempt.ended_at)}
    />
  </div>

  {/* Relative hint */}
  {attempt.ended_at && (
    <p className="mt-3 text-xs text-gray-400">
      Interview ended {dayjs(attempt.ended_at).fromNow()}
    </p>
  )}
</Section>


          {/* Transcript */}
          <Section title="Interview Transcript">
            <div className="space-y-3 max-h-[350px] overflow-y-auto">
              {transcript.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${
                    m.role === "ai" ? "justify-start" : "justify-end"
                  }`}
                >
                  <div
                    className={`max-w-[75%] px-4 py-2 rounded-lg text-sm ${
                      m.role === "ai"
                        ? "bg-white border border-gray-200 text-gray-700"
                        : "bg-blue-600 text-white"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
