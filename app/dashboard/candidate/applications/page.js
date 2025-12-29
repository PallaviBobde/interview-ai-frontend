"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";
import JobDetailsModal from "../../../components/jobs/JobDetailsModal";

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border border-blue-200",
    shortlisted: "bg-yellow-100 text-yellow-800 border border-yellow-200",
    rejected: "bg-red-100 text-red-800 border border-red-200",
    hired: "bg-green-100 text-green-800 border border-green-200",
  };

  return (
    <span
      className={`px-2.5 py-1 text-xs font-medium rounded-full border ${
        map[status] || "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

export default function CandidateApplicationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("all");
  const [fetching, setFetching] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);

  /* Auth guard */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/applications"
      );
    }
  }, [user, loading, router]);

  /* Load data */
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
          job_posting (
            id,
            title,
            location,
            employment_type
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
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              My Applications
            </h1>
            <p className="text-gray-600 mt-1">
              {applications.length} jobs applied
            </p>
          </div>
        </div>

        {/* MAIN CARD */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {/* FILTERS */}
          <div className="px-6 py-4 border-b border-gray-200 flex gap-3">
            {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  status === s
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {/* APPLICATION LIST */}
          <div className="divide-y divide-gray-100">
            {filtered.map((app) => (
              <div
                key={app.id}
                className="px-6 py-5 hover:bg-gray-50 transition"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900">
                      {app.job_posting.title}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {app.job_posting.location || "Remote"} ·{" "}
                      {app.job_posting.employment_type?.replace("_", " ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-6">
                    <StatusBadge status={app.application_status} />
                    <span className="text-sm text-gray-400">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <button
                    onClick={() => setSelectedJob(app.job_posting)}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    View job details
                  </button>
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="p-12 text-center text-gray-500">
                No applications found for this status.
              </div>
            )}
          </div>
        </div>
      </div>
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
      />
    </div>
  );
}
