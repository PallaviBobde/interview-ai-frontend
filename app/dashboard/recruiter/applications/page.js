"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  MagnifyingGlassIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";

/* ---------------- STATUS BADGES ---------------- */

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border border-blue-200",
    shortlisted: "bg-green-100 text-green-800 border border-green-200",
    rejected: "bg-red-100 text-red-800 border border-red-200",
  };

  return (
    <span
      className={`px-2 py-1 text-xs font-medium rounded-full ${
        map[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

/* ---------------- PAGE ---------------- */

export default function RecruiterApplicationsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("recruiter_id", user.id);

      const jobIds = jobsData?.map((j) => j.id) || [];

      const { data: applications } = jobIds.length
        ? await supabase
            .from("job_application")
            .select(
              `
              id,
              application_status,
              applied_at,
              job_posting_id,
              candidate_profile (
                first_name,
                last_name,
                experience_years
              )
            `
            )
            .in("job_posting_id", jobIds)
            .order("applied_at", { ascending: false })
        : { data: [] };

      const grouped = jobsData.map((job) => {
        const filtered =
          applications?.filter((a) => {
            const name = `${a.candidate_profile?.first_name || ""} ${
              a.candidate_profile?.last_name || ""
            }`.toLowerCase();

            return (
              a.job_posting_id === job.id &&
              (status === "all" || a.application_status === status) &&
              (!search || name.includes(search.toLowerCase()))
            );
          }) || [];

        return { ...job, applications: filtered };
      });

      setJobs(grouped.filter((j) => j.applications.length > 0));
      setLoading(false);
    };

    load();
  }, [user, search, status]);

  const allApps = useMemo(() => jobs.flatMap((j) => j.applications), [jobs]);

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading candidates..." />;
  }

  return (
    <div className="min-h-screen ">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
            <p className="text-gray-600 mt-1">
              {allApps.length} total candidates
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* MAIN CARD */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {/* FILTERS */}
          <div className="px-6 py-4 border-b border-gray-200 flex gap-3">
            {["all", "applied", "shortlisted", "rejected"].map((s) => (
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

          {/* JOB GROUPS */}
          <div className="divide-y divide-gray-100">
            {jobs.map((job) => (
              <div key={job.id} className="px-6 py-6">
                {/* Job Header */}
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-gray-500">
                      {job.applications.length} candidates
                    </p>
                  </div>

                  <Link
                    href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition"
                  >
                    View all
                    <ChevronRightIcon className="w-4 h-4" />
                  </Link>
                </div>

                {/* Applications */}
                <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
                  {job.applications.map((app) => (
                    <div
                      key={app.id}
                      // href={`/dashboard/recruiter/applications/${app.id}`}
                      className="block px-5 py-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">
                            {app.candidate_profile?.first_name}{" "}
                            {app.candidate_profile?.last_name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {app.candidate_profile?.experience_years || "—"} yrs
                            experience
                          </p>
                        </div>

                        <div className="flex items-center gap-6">
                          <StatusBadge status={app.application_status} />
                          <span className="text-sm text-gray-400">
                            {new Date(app.applied_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {jobs.length === 0 && (
              <div className="p-12 text-center text-gray-500">
                No applications found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
