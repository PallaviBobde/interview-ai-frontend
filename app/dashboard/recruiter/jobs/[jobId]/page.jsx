"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import Loader from "../../../../components/common/Loader";
import Button from "../../../../components/ui/Button";

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const map = {
    open: "bg-green-50 text-green-700",
    closed: "bg-red-50 text-red-700",
    draft: "bg-gray-100 text-gray-700",
  };

  return (
    <span className={`px-3 py-1 text-xs font-medium rounded-full ${map[status]}`}>
      {status?.toUpperCase()}
    </span>
  );
};

export default function JobDetailPage() {
  const { jobId } = useParams();
  const router = useRouter();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState(null);

  /* ---------------- FETCH JOB ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("job_posting")
        .select(
          `
          *,
          company:companies (
            id,
            name,
            logo_url,
            location,
            description
          )
        `
        )
        .eq("id", jobId)
        .single();

      if (error) console.error(error);
      setJob(data);
      setLoading(false);
    };

    load();
  }, [jobId]);

  /* ---------------- FETCH RECRUITER ---------------- */
  useEffect(() => {
    const fetchRecruiter = async () => {
      const { data } = await supabase
        .from("recruiter_profile")
        .select("company_id")
        .single();

      setCompanyId(data?.company_id);
    };

    fetchRecruiter();
  }, []);

  /* ---------------- STATES ---------------- */
  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading job..." />;
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Job not found
      </div>
    );
  }

  if (companyId && job.company_id !== companyId) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-red-600">
        You do not have access to this job.
      </div>
    );
  }

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* BACK */}
        <button
          onClick={() => router.push("/dashboard/recruiter/jobs")}
          className="text-sm text-gray-500 hover:text-gray-800 mb-6"
        >
          ← Back to jobs
        </button>

        {/* HEADER (FLAT – WELLFOUND STYLE) */}
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-gray-900">
            {job.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            {job.company?.logo_url ? (
              <img
                src={job.company.logo_url}
                alt={job.company.name}
                className="h-8 w-8 rounded-md object-contain border border-gray-200 bg-white"
              />
            ) : (
              <div className="h-8 w-8 rounded-md bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600">
                {job.company?.name?.[0] || "C"}
              </div>
            )}

            <span className="font-medium text-gray-700">
              {job.company?.name}
            </span>
            <span>•</span>
            <span>{job.location || job.company?.location || "—"}</span>
            <span>•</span>
            <span>{job.work_mode || "—"}</span>
            <span>•</span>
            <span>{job.employment_type || "—"}</span>

            <StatusBadge status={job.status} />
          </div>
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* LEFT CONTENT */}
          <div className="lg:col-span-2 space-y-12">
            {/* DESCRIPTION */}
            <section>
              <h2 className="text-lg font-medium text-gray-900 mb-3">
                Job Description
              </h2>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {job.description}
              </p>
            </section>

            {/* SKILLS */}
            <section className="space-y-6">
              {job.skills_required && job.skills_required.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    Required Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {job.skills_required.map((s, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {job.skills_optional && job.skills_optional.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    Optional Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {job.skills_optional.map((s, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 text-xs border border-gray-200 rounded-full text-gray-600"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SCREENING QUESTIONS */}
            {!!job?.screening_questions &&
              job?.screening_questions?.length > 0 && (
                <section>
                  <h2 className="text-lg font-medium text-gray-900 mb-3">
                    Screening Questions
                  </h2>
                  <ul className="list-decimal pl-5 text-sm text-gray-700 space-y-2">
                    {job.screening_questions.map((q, i) => (
                      <li key={i}>{q.question}</li>
                    ))}
                  </ul>
                </section>
              )}
          </div>

          {/* RIGHT SIDEBAR (STICKY – WELLFOUND STYLE) */}
          <aside className="lg:sticky lg:top-24 h-fit border border-gray-200 rounded-xl p-6 space-y-6">
            {/* ACTIONS */}
            <div className="space-y-3">
              <Button
                href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                className="w-full"
              >
                View Applications
              </Button>

              {job.ai_interview_enabled && (
                <Button
                  href={`/dashboard/recruiter/jobs/${job.id}/interview`}
                  variant="outline"
                  className="w-full"
                >
                  AI Interview
                </Button>
              )}
            </div>

            {/* COMPANY */}
            <div className="pt-4 border-t text-sm">
              <h3 className="font-medium text-gray-900 mb-3">Company</h3>

              <div className="flex gap-3">
                {job.company?.logo_url ? (
                  <img
                    src={job.company.logo_url}
                    alt={job.company.name}
                    className="h-10 w-10 rounded-md object-contain border border-gray-200 bg-white"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center font-semibold text-gray-600">
                    {job.company?.name?.[0] || "C"}
                  </div>
                )}

                <div>
                  <p className="font-medium text-gray-900">
                    {job.company?.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {job.company?.location || "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {job.company?.description || "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* JOB OVERVIEW */}
            <div className="pt-4 border-t border-gray-200 text-sm space-y-2 text-gray-600">
              <div>
                <span className="font-medium">Experience:</span>{" "}
                {job.experience_min ?? "—"} – {job.experience_max ?? "—"} yrs
              </div>

              <div>
                <span className="font-medium">Openings:</span>{" "}
                {job.openings_count}
              </div>

              <div>
                <span className="font-medium">Salary:</span>{" "}
                {job.salary_min && job.salary_max
                  ? `${job.salary_currency} ${job.salary_min} – ${job.salary_max} / ${job.salary_period}`
                  : "—"}
              </div>

              <div>
                <span className="font-medium">Deadline:</span>{" "}
                {job.application_deadline
                  ? new Date(job.application_deadline).toLocaleDateString()
                  : "—"}
              </div>

              <div>
                <span className="font-medium">AI Interview:</span>{" "}
                {job.ai_interview_enabled ? "Enabled" : "Disabled"}
              </div>

              <div>
                <span className="font-medium">Auto Reject:</span>{" "}
                {job.auto_reject_enabled ? "Enabled" : "Disabled"}
              </div>

              <div className="text-xs text-gray-400 pt-3">
                Posted on {new Date(job.created_at).toLocaleDateString()}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
