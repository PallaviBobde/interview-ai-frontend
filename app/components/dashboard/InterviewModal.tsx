import { supabase } from "../../../lib/supabaseClient";
import { XMarkIcon } from "@heroicons/react/24/outline";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import duration from "dayjs/plugin/duration";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(duration);
dayjs.extend(relativeTime);

/* ---------------- UI ATOMS ---------------- */

const Field = ({ label, value }) => (
  <div className="space-y-1">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
      {value ?? "—"}
    </p>
  </div>
);

const Metric = ({ label, value }) => (
  <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="text-lg font-semibold text-gray-900 mt-1">
      {value ?? "—"}
    </p>
  </div>
);

const Section = ({ title, children }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
    <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
    {children}
  </div>
);

const DecisionBadge = ({ value }) => {
  if (!value) return null;

  const styles = {
    hire: "bg-green-50 text-green-500 border-green-100",
    hold: "bg-yellow-50 text-yellow-500 border-yellow-100",
    reject: "bg-red-50 text-red-500 border-red-100",
  };

  return (
    <span
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${styles[value]}`}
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
  return `${Math.floor(d.asMinutes())} min ${d.seconds()} sec`;
};

/* ---------------- MODAL ---------------- */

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

  console.log("Evaluation:", attempt);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
      <div className="bg-gray-50 rounded-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* HEADER */}
        <div className="sticky top-0 z-10 flex justify-between items-center px-6 py-4 bg-white border-b border-gray-100 rounded-t-xl">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {attempt.candidate_profile.first_name}{" "}
              {attempt.candidate_profile.last_name}
            </h2>
            <p className="text-sm text-gray-500 capitalize">
              Status: {attempt.status.replace("_", " ")}
            </p>
          </div>

          <button onClick={onClose}>
            <XMarkIcon className="w-6 h-6 text-gray-400 hover:text-gray-600" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-6">
          {/* AI Evaluation */}
          <Section title="AI Evaluation">
            {!evaluation ? (
              <p className="text-sm text-gray-500">
                Evaluation is still being generated…
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <DecisionBadge value={evaluation.ai_decision} />
                  <span className="text-xs px-3 py-2 rounded-lg text-gray-600 border border-gray-200">
                    Hire confidence:
                    <span className="ml-1 font-semibold text-gray-900">
                      {evaluation.hire_confidence}%
                    </span>
                  </span>
                </div>

                <Field
                  label="Final Summary"
                  value={evaluation.final_summary}
                />

                <div className="grid md:grid-cols-2 gap-4">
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

          {/* KEY METRICS */}
          <Section title="Key Signals">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Overall Score" value={evaluation?.hire_confidence ? evaluation?.hire_confidence + '/100' : '-' } />
              <Metric label="Recommendation" value={evaluation?.recommendation || ''} />
              <Metric label="Integrity Score" value={attempt.integrity_score} />
              <Metric label="AI Score" value={evaluation?.score} />
            </div>
          </Section>

          {/* INTEGRITY */}
          <Section title="Interview Integrity">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Fullscreen Exits" value={attempt.fullscreen_exits} />
              <Metric label="Tab Switches" value={attempt.tab_switches} />
              <Metric label="Mic Disabled" value={attempt.mic_disabled_count} />
              <Metric
                label="Camera Disabled"
                value={attempt.cam_disabled_count}
              />
            </div>
          </Section>

          {/* TIMELINE */}
          <Section title="Timeline">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field
                label="Started At"
                value={formatDateTime(attempt.start_time)}
              />
              <Field
                label="Ended At"
                value={formatDateTime(attempt.end_time)}
              />
              <Field
                label="Interview Duration"
                value={formatDuration(
                  attempt.start_time,
                  attempt.end_time,
                )}
              />
            </div>

            {attempt.end_time && (
              <p className="mt-3 text-xs text-gray-400">
                Interview ended {dayjs(attempt.end_time).fromNow()}
              </p>
            )}
          </Section>

          {/* TRANSCRIPT */}
          <Section title="Interview Transcript">
            <div className="space-y-3 max-h-[350px] overflow-y-auto">
              {transcript.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "ai" ? "justify-start" : "justify-end"
                    }`}
                >
                  <div
                    className={`max-w-[75%] px-4 py-2 rounded-xl text-sm leading-relaxed ${m.role === "ai"
                      ? "bg-white border border-gray-100 text-gray-700"
                      : "bg-[#39b7fb] text-white shadow-sm"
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
