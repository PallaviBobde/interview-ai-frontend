"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../../providers/AuthProvider";
import { SparklesIcon } from "@heroicons/react/24/outline";

export default function JobInterviewPage() {
  const { jobId } = useParams();
  const { user } = useAuth();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: job?.title,
    instructions: "",
    difficulty_level: "medium",
    interview_type: "technical",
    total_questions: 8,
  });

  useEffect(() => {
    const load = async () => {
      const { data: jobData } = await supabase
        .from("job_posting")
        .select("id, title")
        .eq("id", jobId)
        .single();

      const { data: interviewData } = await supabase
        .from("job_interview")
        .select("*")
        .eq("job_posting_id", jobId)
        .single();

      setJob(jobData);
      if (interviewData) setInterview(interviewData);
      setLoading(false);
    };

    load();
  }, [jobId]);

  const createInterview = async () => {
    const { data } = await supabase
      .from("job_interview")
      .insert({
        job_posting_id: jobId,
        created_by_recruiter_id: user.id,
        ...form,
      })
      .select()
      .single();

    setInterview(data);
  };

  if (loading) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-8">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {job?.title}
          </h1>
          <p className="text-gray-600">
            Configure AI Interview
          </p>
        </div>

        {/* Configured State */}
        {interview && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-3">
              <SparklesIcon className="w-6 h-6 text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                AI Interview Configured
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6 text-sm">
              <Info label="Title" value={interview.title} />
              <Info label="Difficulty" value={interview.difficulty_level} />
              <Info label="Questions" value={interview.total_questions} />
              <Info label="Type" value={interview.interview_type} />
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={() =>
                  router.push(`/dashboard/recruiter/jobs/${jobId}/interviews`)
                }
                className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700"
              >
                View Interview Results
              </button>
            </div>
          </div>
        )}

        {/* Create Form */}
        {!interview && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Create AI Interview
            </h2>

            <div className="grid gap-5 text-gray-700">
              <Input
                label="Interview Title"
                placeholder="e.g. Frontend Technical Round"
                value={form.title}
                onChange={(v) => setForm({ ...form, title: v })}
              />

              <Textarea
                label="Instructions for AI"
                placeholder="What should the AI focus on when interviewing candidates?"
                value={form.instructions}
                onChange={(v) => setForm({ ...form, instructions: v })}
              />

              <div className="grid md:grid-cols-3 gap-4">
                <Select
                  label="Difficulty"
                  value={form.difficulty_level}
                  onChange={(v) => setForm({ ...form, difficulty_level: v })}
                  options={["easy", "medium", "hard"]}
                />

                <Select
                  label="Type"
                  value={form.interview_type}
                  onChange={(v) => setForm({ ...form, interview_type: v })}
                  options={["technical", "behavioral", "mixed"]}
                />

                <Input
                  label="Questions"
                  type="number"
                  value={form.total_questions}
                  onChange={(v) =>
                    setForm({ ...form, total_questions: Number(v) })
                  }
                />
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={createInterview}
                className="px-5 py-2.5 rounded-lg bg-green-600 text-white hover:bg-green-700"
              >
                Create Interview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const Input = ({ label, value, onChange, ...props }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <input
      {...props}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500/30"
    />
  </div>
);

const Textarea = ({ label, value, onChange, ...props }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <textarea
      {...props}
      rows={4}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500/30"
    />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  </div>
);

const Info = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <p className="font-medium text-gray-900">{value}</p>
  </div>
);
