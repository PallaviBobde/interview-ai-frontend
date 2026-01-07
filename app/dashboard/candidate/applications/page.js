"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";
import JobDetailsModal from "../../../components/jobs/JobDetailsModal";

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border-blue-200",
    shortlisted: "bg-yellow-100 text-yellow-800 border-yellow-200",
    rejected: "bg-red-100 text-red-800 border-red-200",
    hired: "bg-green-100 text-green-800 border-green-200",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full border ${
        map[status] || "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

/* ---------------- PAGE ---------------- */
export default function CandidateApplicationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("all");
  const [fetching, setFetching] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [expandedAppId, setExpandedAppId] = useState(null);

  /* ---------- AUTH GUARD ---------- */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/applications"
      );
    }
  }, [user, loading, router]);

  /* ---------- LOAD APPLICATIONS ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setFetching(true);

      const { data } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          screening_answers,
          job_posting (
            id,
            title,
            description,
            location,
            employment_type,
            work_mode,
            experience_min,
            experience_max,
            salary_min,
            salary_max,
            salary_period,
            is_featured,
            ai_interview_enabled,
            application_deadline,
            created_at,
            skills_required,
            skills_optional,
            screening_questions
          )
        `
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      setApplications(data || []);
      setFetching(false);
    };

    load();
  }, [user]);

  /* ---------- FILTER ---------- */
  const filtered = useMemo(() => {
    return status === "all"
      ? applications
      : applications.filter((a) => a.application_status === status);
  }, [applications, status]);

  if (loading || fetching) {
    return (
      <Loader fullScreen role="candidate" text="Loading your applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        {/* ---------- HEADER ---------- */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            My Applications
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {applications.length} total applications
          </p>
        </div>

        {/* ---------- MAIN CARD ---------- */}
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          {/* ---------- FILTERS ---------- */}
          <div className="px-4 md:px-6 py-3 border-b border-gray-200 flex flex-wrap gap-2">
            {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  status === s
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {/* ---------- APPLICATION LIST ---------- */}
          <div className="divide-y divide-gray-100">
            {filtered.map((app) => (
              <div
                key={app.id}
                className={`relative p-5 md:p-6 bg-white hover:bg-gray-50 transition
                  ${
                    app.application_status === "applied" &&
                    "border-l-4 border-blue-400"
                  }
                  ${
                    app.application_status === "shortlisted" &&
                    "border-l-4 border-yellow-400"
                  }
                  ${
                    app.application_status === "rejected" &&
                    "border-l-4 border-red-400"
                  }
                  ${
                    app.application_status === "hired" &&
                    "border-l-4 border-green-400"
                  }
                `}
              >
                {/* TOP ROW */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">
                      {app.job_posting.title}
                    </h3>

                    <div className="flex flex-wrap gap-2 text-sm text-gray-500 mt-1">
                      <span>{app.job_posting.location || "Remote"}</span>
                      <span>•</span>
                      <span>
                        {app.job_posting.employment_type?.replace("_", " ")}
                      </span>
                      <span>•</span>
                      <span>
                        Applied{" "}
                        {new Date(app.applied_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <StatusBadge status={app.application_status} />
                    <button
                      onClick={() =>
                        setSelectedJob({
                          ...app.job_posting,
                          screening_answers: app.screening_answers,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                    >
                      View job details
                    </button>
                  </div>
                </div>

                {/* ---------- SCREENING ANSWERS ---------- */}
                {app.screening_answers?.length > 0 && (
                  <div className="mt-4">
                    <button
                      onClick={() =>
                        setExpandedAppId(
                          expandedAppId === app.id ? null : app.id
                        )
                      }
                      className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      {expandedAppId === app.id
                        ? "Hide screening answers"
                        : `View screening answers (${app.screening_answers.length})`}
                      <span>{expandedAppId === app.id ? "▲" : "▼"}</span>
                    </button>

                    {expandedAppId === app.id && (
                      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-2 space-y-2">
                        {app.screening_answers.map((item, index) => (
                          <div
                            key={index}
                            className=" rounded-lg p-4 border border-gray-200"
                          >
                            <p className="text-sm font-semibold text-gray-800">
                              {index + 1}. {item.question}
                            </p>
                            <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">
                              {item.answer || "No answer provided"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* ---------- EMPTY STATE ---------- */}
            {filtered.length === 0 && (
              <div className="p-12 text-center">
                <p className="text-lg font-medium text-gray-700">
                  No applications found
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Apply to jobs and track your progress here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------- JOB MODAL ---------- */}
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        viewOnly
      />
    </div>
  );
}
