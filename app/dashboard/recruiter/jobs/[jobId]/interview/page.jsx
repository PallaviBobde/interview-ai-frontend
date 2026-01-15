"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../../providers/AuthProvider";
import {
  SparklesIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

export default function JobInterviewPage() {
  const { jobId } = useParams();
  const { user } = useAuth();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: "",
    instructions: "",
    difficulty_level: "medium",
    interview_type: "technical",
    total_questions: 8,
  });

  /* ---------------- LOAD JOB + INTERVIEW ---------------- */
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

      // ✅ AUTOFILL INTERVIEW TITLE
      if (jobData?.title) {
        setForm((prev) => ({
          ...prev,
          title: `${jobData.title} – AI Interview`,
        }));
      }

      setLoading(false);
    };

    load();
  }, [jobId]);

  /* ---------------- CREATE INTERVIEW ---------------- */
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
      <div className=" mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* BACK */}
        {/* <button
          onClick={() => router.push(`/dashboard/recruiter/jobs/${jobId}`)}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back to job
        </button> */}

        {/* HEADER */}
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-gray-900">
            AI Interview Setup
          </h1>
          <p className="text-gray-600">
            {job?.title}
          </p>
        </div>

        {/* CONFIGURED STATE */}
        {interview && (
          <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-gray-900">
                AI Interview is Live
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <Info label="Interview Title" value={interview.title} />
              <Info label="Difficulty" value={interview.difficulty_level} />
              <Info label="Questions" value={interview.total_questions} />
              <Info label="Type" value={interview.interview_type} />
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={() =>
                  router.push(`/dashboard/recruiter/jobs/${jobId}/interviews`)
                }
                className="px-5 py-2.5 rounded-sm bg-indigo-600 text-white hover:bg-indigo-700"
              >
                View Interview Results
              </button>
            </div>
          </div>
        )}

        {/* CREATE INTERVIEW */}
        {!interview && (
          <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Create AI Interview
              </h2>
            </div>

            <div className="grid gap-4 text-gray-700">
              <Input
                label="Interview Title"
                value={form.title}
                onChange={(v) => setForm({ ...form, title: v })}
              />

              <Textarea
                label="Instructions for AI"
                placeholder="Focus on problem solving, clarity, and fundamentals…"
                value={form.instructions}
                onChange={(v) => setForm({ ...form, instructions: v })}
              />

              <div className="grid md:grid-cols-3 gap-4">
                <Select
                  label="Difficulty"
                  value={form.difficulty_level}
                  onChange={(v) =>
                    setForm({ ...form, difficulty_level: v })
                  }
                  options={["easy", "medium", "hard"]}
                />

                <Select
                  label="Interview Type"
                  value={form.interview_type}
                  onChange={(v) =>
                    setForm({ ...form, interview_type: v })
                  }
                  options={["technical", "behavioral", "mixed"]}
                />

                <Input
                  label="Total Questions"
                  type="number"
                  value={form.total_questions}
                  onChange={(v) =>
                    setForm({ ...form, total_questions: Number(v) })
                  }
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={createInterview}
                className="px-4 py-2.5 rounded-sm bg-green-600 text-white hover:bg-green-700 font-medium"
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

/* ---------------- UI HELPERS ---------------- */

const Input = ({ label, value, onChange, ...props }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <input
      {...props}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-200 rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500/30"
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
      className="w-full border border-gray-200 rounded-sm px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500/30"
    />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-200 rounded-sm px-3 py-2 text-sm"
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
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className="font-medium text-gray-900 border border-gray-200 rounded-sm p-2">{value}</p>
  </div>
);
