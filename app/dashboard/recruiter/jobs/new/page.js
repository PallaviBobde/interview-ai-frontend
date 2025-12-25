"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";

export default function CreateJobPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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
      status, // "draft" | "open"
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard/recruiter/jobs");
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create Job Posting</h1>
        <p className="text-gray-600 mt-1">
          Add the details below to publish a new job.
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white border rounded-2xl p-6 space-y-6">
        {/* Job Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Job Title
          </label>
          <div className="relative">
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Frontend Developer"
              className="w-full rounded-lg p-2 border text-gray-700 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <div className="relative">
            <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="Remote / Bangalore / Mumbai"
              className="w-full rounded-lg p-2 border text-gray-700 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Employment Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Employment Type
          </label>
          <select
            name="employment_type"
            value={form.employment_type}
            onChange={handleChange}
            className="w-full rounded-lg p-2 border text-gray-700 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>
        </div>

        {/* Job Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Job Description
          </label>
          <div className="relative">
            <textarea
              name="description"
              rows={8}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the role, responsibilities, and expectations..."
              className=" w-full rounded-lg p-2 border text-gray-700 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t">
          <p className="text-sm text-gray-500">
            You can edit or close this job anytime after publishing.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => submitJob("draft")}
              disabled={loading}
              className="px-5 py-2 rounded-xl border text-gray-700 hover:bg-gray-50"
            >
              Save as Draft
            </button>

            <button
              onClick={() => submitJob("open")}
              disabled={loading}
              className="px-6 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-medium"
            >
              {loading ? "Opening…" : "Open Job"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
