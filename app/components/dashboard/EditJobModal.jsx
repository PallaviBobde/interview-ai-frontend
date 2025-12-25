'use client';

import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

export default function EditJobModal({ job, onClose, onSave }) {
  const [form, setForm] = useState({
    title: job.title || "",
    location: job.location || "",
    employment_type: job.employment_type || "full_time",
    status: job.status || "draft",
    description: job.description || "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async () => {
    setLoading(true);
    await onSave({ ...job, ...form });
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            Edit Job
          </h2>
          <button onClick={onClose}>
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-gray-400">
          <Field label="Job Title">
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              className="border border-gray-50 rounded-lg px-3 py-2 w-full"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Location">
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                className="border border-gray-50 rounded-lg px-3 py-2 w-full"
              />
            </Field>

            <Field label="Employment Type">
              <select
                name="employment_type"
                value={form.employment_type}
                onChange={handleChange}
                className="border border-gray-50 rounded-lg px-3 py-2 w-full"
              >
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </Field>
          </div>

          <Field label="Status">
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="border border-gray-50 rounded-lg px-3 py-2 w-full"
            >
              <option value="draft">Draft</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </Field>

          <Field label="Job Description">
            <textarea
              rows={6}
              name="description"
              value={form.description}
              onChange={handleChange}
              className="border border-gray-50 rounded-lg px-3 py-2 w-full"
            />
          </Field>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-300 text-gray-500"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-blue-600 text-white"
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

const Field = ({ label, children }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {label}
    </label>
    {children}
  </div>
);
