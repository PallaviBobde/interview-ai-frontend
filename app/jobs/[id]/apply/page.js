'use client';

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";

export default function ApplyJobPage() {
  const { id } = useParams(); // job_posting_id
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [error, setError] = useState(null);

  /* ---------------- FETCH JOB + CHECK APPLY ---------------- */

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      // Fetch job
      const { data: jobData } = await supabase
        .from("job_posting")
        .select("id, title, status")
        .eq("id", id)
        .eq("status", "open")
        .single();

      if (!jobData) {
        setLoading(false);
        return;
      }

      setJob(jobData);

      // Check if already applied
      if (user) {
        const { data: existing } = await supabase
          .from("job_application")
          .select("id")
          .eq("job_posting_id", id)
          .eq("candidate_id", user.id)
          .single();

        if (existing) setAlreadyApplied(true);
      }

      setLoading(false);
    };

    load();
  }, [id, user]);

  /* ---------------- APPLY ---------------- */

  const applyToJob = async () => {
    if (!user) {
      router.push(`/login?redirect=/jobs/${id}/apply`);
      return;
    }

    setSubmitting(true);
    setError(null);

    const { error } = await supabase
      .from("job_application")
      .insert({
        job_posting_id: id,
        candidate_id: user.id,
      });

    if (error) {
      setError(error.message);
      setSubmitting(false);
      return;
    }

    setAlreadyApplied(true);
    setSubmitting(false);
  };

  /* ---------------- UI STATES ---------------- */

  if (loading) {
    return (
      <Loader
              fullScreen
              role="candidate"
              text="Loading job details..."
            />
    );
  }

  if (!job) {
    return (
      <div className="min-h-[60vh] flex flex-col justify-center items-center">
        <p className="text-gray-600">Job not found or closed.</p>
        <Link href="/jobs" className="text-blue-600 mt-4">
          Browse jobs →
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-xl mx-auto px-6 py-12 space-y-6">
        {/* BACK */}
        <Link href={`/jobs/${job.id}`} className="text-blue-600 text-sm">
          ← Back to job
        </Link>

        {/* CARD */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Apply for {job.title}
          </h1>

          <p className="text-gray-600 text-sm">
            You are applying for this position. Your profile will be shared
            with the recruiter.
          </p>

          {alreadyApplied ? (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-3">
              ✅ You have already applied for this job.
            </div>
          ) : (
            <>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3">
                  {error}
                </div>
              )}

              <button
                onClick={applyToJob}
                disabled={submitting}
                className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-60"
              >
                {submitting ? "Applying..." : "Confirm & Apply"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
