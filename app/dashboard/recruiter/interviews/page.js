'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

/* -------- helper: default deadline = now + 7 days -------- */
const getDefaultDeadline = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 16); // for datetime-local
};

export default function CreateInterviewPage() {
  const router = useRouter();
  const { id: jobId } = useParams();

  const [form, setForm] = useState({
    interview_type: 'technical',
    deadline_at: getDefaultDeadline(), // ✅ default 7 days
    status: 'draft',                   // draft | active
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreate = async () => {
    setError(null);

    if (!form.deadline_at) {
      setError('Deadline is required');
      return;
    }

    const deadline = new Date(form.deadline_at);
    if (deadline <= new Date()) {
      setError('Deadline must be in the future');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('ai_interview').insert({
      job_posting_id: Number(jobId),
      interview_type: form.interview_type,
      deadline_at: deadline.toISOString(),
      status: form.status,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push('/dashboard/recruiter/interviews');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Create AI Interview
        </h1>
        <p className="text-gray-600">
          This interview will be shared with all candidates applying for this job.
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white border rounded-2xl p-6 space-y-6">
        {/* Interview Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Interview Type
          </label>
          <select
            name="interview_type"
            value={form.interview_type}
            onChange={handleChange}
            className="input"
          >
            <option value="technical">Technical</option>
            <option value="behavioral">Behavioral</option>
            <option value="hr">HR</option>
          </select>
        </div>

        {/* Deadline */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Interview Deadline
          </label>
          <input
            type="datetime-local"
            name="deadline_at"
            value={form.deadline_at}
            onChange={handleChange}
            className="input"
          />
          <p className="text-xs text-gray-500 mt-1">
            Default is 7 days from now. Candidates can attempt anytime before this.
          </p>
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Interview Status
          </label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="input"
          >
            <option value="draft">Draft (hidden from candidates)</option>
            <option value="active">Active (visible to candidates)</option>
          </select>
        </div>

        {/* Error */}
        {error && (
          <p className="text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border"
          >
            Cancel
          </button>

          <button
            onClick={handleCreate}
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-blue-600 text-white"
          >
            {loading ? 'Creating…' : 'Create Interview'}
          </button>
        </div>
      </div>
    </div>
  );
}
