"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../providers/AuthProvider";
import { SparklesIcon, XMarkIcon } from "@heroicons/react/24/outline";

export default function CreateJobPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [aiForm, setAiForm] = useState({
    role: "",
    company: "",
    skills: "",
    experience: "",
  });

  const [form, setForm] = useState({
    title: "",
    location: "",
    employment_type: "full_time",
    description: "",
    status: "draft",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submitJob = async (status) => {
    if (!form.title || !form.description) {
      setError("Job title and description are required.");
      return;
    }

    setLoading(true);
    setError(null);

    const { error } = await supabase.from("job_posting").insert({
      recruiter_id: user.id,
      title: form.title,
      description: form.description,
      location: form.location,
      employment_type: form.employment_type,
      status,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard/recruiter/jobs");
  };

  /* ---------------- AI GENERATE ---------------- */

  const generateJob = async () => {
    setAiLoading(true);

    // Simulated AI (replace later with OpenAI API)
    const description = `
We are hiring a ${aiForm.role} at a fast-growing ${aiForm.company}.

Required Skills:
${aiForm.skills}

Experience: ${aiForm.experience}

You will be responsible for building scalable, modern applications and working with a talented engineering team.
    `;

    setTimeout(() => {
      setForm({
        ...form,
        title: aiForm.role,
        location: "Remote",
        employment_type: "full_time",
        description,
      });

      setAiLoading(false);
      setShowAI(false);
    }, 1200);
  };

  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8 text-gray-700">
      {/* LEFT FORM */}
      <div className="lg:col-span-2">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Create Job</h1>
            <p className="text-gray-600">
              Add details or let AI generate everything
            </p>
          </div>

          <button
            onClick={() => setShowAI(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <SparklesIcon className="w-5 h-5" />
            Generate with AI
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-6">
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Job Title"
            className="w-full border border-gray-200  p-3 rounded-lg"
          />

          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="Location"
            className="w-full border border-gray-200  p-3 rounded-lg"
          />

          <select
            name="employment_type"
            value={form.employment_type}
            onChange={handleChange}
            className="w-full border border-gray-200 p-3 rounded-lg"
          >
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={8}
            placeholder="Job description..."
            className="w-full border border-gray-200 p-3 rounded-lg"
          />

          {error && <p className="text-red-500">{error}</p>}

          <div className="flex justify-end gap-3">
            <button
              onClick={() => submitJob("draft")}
              className="px-5 py-2 border border-gray-200 rounded-lg"
            >
              Save Draft
            </button>
            <button
              onClick={() => submitJob("open")}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg"
            >
              Open Job
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT PREVIEW */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 sticky top-6 h-fit">
        <h3 className="font-semibold mb-3">Live Preview</h3>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <h4 className="font-bold">{form.title || "Job Title"}</h4>
          <p className="text-sm text-gray-500">
            {form.location || "Location"}
          </p>
          <p className="text-sm mt-3 whitespace-pre-line">
            {form.description || "Job description will appear here..."}
          </p>
        </div>
      </div>

      {/* AI MODAL */}
      {showAI && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">✨ AI Job Generator</h3>
              <button onClick={() => setShowAI(false)}>
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <input
              placeholder="Job Role"
              onChange={(e) => setAiForm({ ...aiForm, role: e.target.value })}
              className="w-full border border-gray-200 p-3 rounded-lg"
            />

            <input
              placeholder="Company Type (Startup, SaaS...)"
              onChange={(e) => setAiForm({ ...aiForm, company: e.target.value })}
              className="w-full border border-gray-200 p-3 rounded-lg"
            />

            <input
              placeholder="Key Skills"
              onChange={(e) => setAiForm({ ...aiForm, skills: e.target.value })}
              className="w-full border border-gray-200 p-3 rounded-lg"
            />

            <input
              placeholder="Experience (e.g. 2–4 years)"
              onChange={(e) => setAiForm({ ...aiForm, experience: e.target.value })}
              className="w-full border border-gray-200 p-3 rounded-lg"
            />

            <button
              onClick={generateJob}
              disabled={aiLoading}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg"
            >
              {aiLoading ? "Generating..." : "Generate Job"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
