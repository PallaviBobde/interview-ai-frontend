"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../../lib/supabaseClient";
import Loader from "../../../../components/common/Loader";

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const map = {
    open: "bg-green-100 text-green-800",
    closed: "bg-red-100 text-red-800",
    draft: "bg-gray-100 text-gray-700",
  };

  return (
    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${map[status]}`}>
      {status?.toUpperCase()}
    </span>
  );
};

export default function JobDetailPage() {
  const { jobId } = useParams();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("job_posting")
        .select("*")
        .eq("id", jobId)
        .single();

      if (error) console.error(error);

      setJob(data);
      setLoading(false);
    };

    load();
  }, [jobId]);

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading job..." />;
  }

  if (!job) {
    return <div className="p-12 text-center">Job not found</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">

        {/* BACK */}
        <button
          onClick={() => router.back()}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          ← Back to jobs
        </button>

        {/* HEADER */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
              <p className="text-sm text-gray-500 mt-1">
                {job.location || "—"} · {job.work_mode || "—"} · {job.employment_type || "—"}
              </p>
            </div>
            <StatusBadge status={job.status} />
          </div>

          {/* ACTIONS */}
          <div className="flex gap-3">
            <Link
              href={`/dashboard/recruiter/jobs/${job.id}/applications`}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              View Applications
            </Link>

            {job.ai_interview_enabled && (
              <Link
                href={`/dashboard/recruiter/jobs/${job.id}/interview`}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                AI Interview
              </Link>
            )}

            {/* <Link
              href={`/dashboard/recruiter/jobs/${job.id}/edit`}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Edit Job
            </Link> */}
          </div>
        </div>

        {/* CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT */}
          <div className="lg:col-span-2 space-y-6">

            {/* DESCRIPTION */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h2 className="font-semibold text-gray-900 mb-3">Job Description</h2>
              <p className="text-sm text-gray-700 whitespace-pre-line">
                {job.description}
              </p>
            </div>

            {/* SKILLS */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {(job.skills_required || []).map((s, i) => (
                    <span key={i} className="px-3 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Optional Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {(job.skills_optional || []).map((s, i) => (
                    <span key={i} className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SCREENING QUESTIONS */}
            {!!job?.screening_questions && job?.screening_questions?.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h2 className="font-semibold text-gray-900 mb-3">
                  Screening Questions
                </h2>
                <ul className="list-decimal pl-5 text-sm text-gray-700 space-y-2">
                  {job?.screening_questions?.map((q, i) => (
                    <li key={i}>{q.question}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="space-y-6">

            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3 text-sm">
              <h3 className="font-semibold text-gray-900">Job Overview</h3>

              <div><span className="font-bold"> Experience:</span> {job.experience_min ?? "—"} – {job.experience_max ?? "—"} yrs</div>
              <div><span className="font-bold">Openings:</span> {job.openings_count}</div>

              <div>
                <span className="font-bold">
                Salary:</span>{" "}
                {job.salary_min && job.salary_max
                  ? `${job.salary_currency} ${job.salary_min} – ${job.salary_max} / ${job.salary_period}`
                  : "—"}
              </div>

              <div>
                <span className="font-bold">Deadline:</span> {job.application_deadline
                  ? new Date(job.application_deadline).toLocaleDateString()
                  : "—"}
              </div>

              <div><span className="font-bold">AI Interview:</span> {job.ai_interview_enabled ? "Enabled" : "Disabled"}</div>
              <div><span className="font-bold">Auto Reject:</span> {job.auto_reject_enabled ? "Enabled" : "Disabled"}</div>

              <div className="text-xs text-gray-400 mt-2 italic">
                Posted on {new Date(job.created_at).toLocaleDateString()}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
