"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../../providers/AuthProvider";
import { CheckCircleIcon, ShareIcon } from "@heroicons/react/24/outline";
import Button from "../../../../../components/ui/Button";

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

  const [copied, setCopied] = useState(false);

  const shareInterviewLink = async () => {
    const link = `${window.location.origin}/interviews/${interview.job_posting_id}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
          title: jobData.title,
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
        <button
          onClick={() => router.push(`/dashboard/recruiter/jobs/${jobId}`)}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          ← Back to job
        </button>

        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              AI Interview Setup
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              For role: <span className="font-medium">{job?.title}</span>
            </p>
          </div>

          {interview ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 text-xs rounded-full bg-green-100 text-green-700">
              <CheckCircleIcon className="w-4 h-4" />
              Live
            </span>
          ) : (
            <span className="inline-flex px-3 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">
              Draft
            </span>
          )}
        </div>

        {/* CONFIGURED STATE */}
        {interview && (
          <div className="rounded-xl border border-gray-100 bg-white p-6 text-gray-700">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircleIcon className="w-6 h-6 text-green-600" />
              <h2 className="text-lg font-semibold">Interview is Live</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <Info label="Title" value={interview.title} />
              <Info label="Difficulty" value={interview.difficulty_level} />
              <Info label="Type" value={interview.interview_type} />
              <Info label="Questions" value={interview.total_questions} />
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6">
              {/* SHARE LINK */}
              <Button
                variant="outline"
                onClick={shareInterviewLink}
                leftIcon={<ShareIcon className="h-4 w-4"/>}
              >
                {copied ? "Link Copied ✓" : "Share Interview Link"}
              </Button>

              {/* RESULTS */}
              <Button
                onClick={() =>
                  router.push(`/dashboard/recruiter/jobs/${jobId}/interviews`)
                }
              >
                View Candidate Results
              </Button>
            </div>
          </div>
        )}

        {/* CREATE INTERVIEW */}
        {!interview && (
          <div className="border border-gray-100 rounded-xl bg-white text-gray-700">
            <div className="border-b border-gray-100 px-6 py-4 flex items-center gap-2">
              <h2 className="font-semibold text-gray-900">
                Step 1: Configure AI Interview
              </h2>
            </div>

            <div className="p-6 space-y-5">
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
                <div>
                  <p className="text-sm text-gray-600 mb-2">Difficulty</p>
                  <div className="flex gap-2">
                    {["easy", "medium", "hard"].map((level) => (
                      <button
                        key={level}
                        onClick={() =>
                          setForm({ ...form, difficulty_level: level })
                        }
                        className={`px-4 py-2 rounded-lg text-sm border transition
          ${
            form.difficulty_level === level
              ? "bg-[#39b7fb] text-white border-[#39b7fb]"
              : "border-gray-200 text-gray-600 hover:border-[#39b7fb]/50"
          }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                <Select
                  label="Interview Type"
                  value={form.interview_type}
                  onChange={(v) => setForm({ ...form, interview_type: v })}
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

            <div className="flex justify-end gap-3 pt-6 border-t border-gray-100 m-4">
              <Button
                onClick={() =>
                  router.push(`/dashboard/recruiter/jobs/${jobId}`)
                }
                variant="secondary"
                className="py-4"
              >
                Cancel
              </Button>
              <Button onClick={createInterview} className="py-4">
                Create & Activate Interview
              </Button>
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
      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#39b7fb]/30"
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
      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#39b7fb]/30"
    />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="space-y-1">
    <label className="text-sm text-gray-600">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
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
    <p className="font-medium text-gray-900 border border-gray-200 rounded-lg p-2">
      {value}
    </p>
  </div>
);
