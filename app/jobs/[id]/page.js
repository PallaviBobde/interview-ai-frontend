"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";
import Loader from "../../components/common/Loader";

/* ---------------- PAGE ---------------- */

export default function JobDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchJob = async () => {
      const { data, error } = await supabase
        .from("job_posting")
        .select(
          `
          id,
          title,
          description,
          location,
          employment_type,
          created_at,
          status
        `
        )
        .eq("id", id)
        .eq("status", "open")
        .single();

      if (error) {
        setJob(null);
      } else {
        setJob(data);
      }

      setLoading(false);
    };

    fetchJob();
  }, [id]);

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading job details..." />
    );
  }

  if (!job) {
    return <NotFound />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        {/* BACK */}
        <Link href="/jobs" className="text-sm text-blue-600 hover:underline">
          ← Back to jobs
        </Link>

        {/* HEADER */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <h1 className="text-3xl font-bold text-gray-900">{job.title}</h1>

          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
            <span>{job.location || "Remote"}</span>
            <span>•</span>
            <span className="capitalize">
              {job.employment_type?.replace("_", " ")}
            </span>
            <span>•</span>
            <span>
              Posted on {new Date(job.created_at).toLocaleDateString()}
            </span>
          </div>

          <span className="inline-block px-3 py-1 text-xs rounded-full bg-green-100 text-green-700">
            Open
          </span>
        </div>

        {/* DESCRIPTION */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Job Description
          </h2>

          <div className="text-gray-700 leading-relaxed whitespace-pre-line">
            {job.description}
          </div>
        </div>

        {/* APPLY CTA */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 flex justify-between items-center">
          <div>
            <p className="font-medium text-gray-900">
              Interested in this role?
            </p>
            <p className="text-sm text-gray-600">
              Apply now and take the next step in your career.
            </p>
          </div>

          <button
            onClick={() => router.push( `/auth/login?role=candidate&redirect=/jobs/${job.id}`)}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
          >
            Apply Now
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- FALLBACK ---------------- */

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col justify-center items-center text-center px-6">
    <h2 className="text-2xl font-semibold text-gray-900">Job not found</h2>
    <p className="text-gray-600 mt-2">
      This job may be closed or no longer available.
    </p>

    <Link href="/jobs" className="mt-6 text-blue-600 hover:underline">
      Browse open jobs →
    </Link>
  </div>
);
