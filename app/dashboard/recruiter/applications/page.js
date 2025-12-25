'use client';

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
import {
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

const STATUS_STYLE = {
  applied: "bg-blue-100 text-blue-700",
  shortlisted: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

export default function RecruiterApplicationsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      /* 1️⃣ Fetch jobs created by recruiter */
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("recruiter_id", user.id)
        .order("created_at", { ascending: false });

      if (!jobsData?.length) {
        setJobs([]);
        setLoading(false);
        return;
      }

      const jobIds = jobsData.map(j => j.id);

      /* 2️⃣ Fetch applications + candidate profile (CORRECT JOIN) */
      const { data: applications } = await supabase
        .from("job_application")
        .select(`
          id,
          application_status,
          applied_at,
          job_posting_id,
          candidate_id,
          candidate_profile!job_application_candidate_id_fkey (
            first_name,
            last_name,
            resume_url,
            experience_years
          )
        `)
        .in("job_posting_id", jobIds)
        .order("applied_at", { ascending: false });

      /* 3️⃣ Group applications under jobs */
      const grouped = jobsData.map(job => ({
        ...job,
        applications: applications?.filter(
          app => app.job_posting_id === job.id
        ) || [],
      }));

      setJobs(grouped);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  const toggle = (jobId) => {
    setExpanded(prev => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  if (loading) {
    return <div className="text-gray-500">Loading applications…</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Job Applications
        </h1>
        <p className="text-gray-600">
          Applicants grouped by job posting.
        </p>
      </div>

      {/* Jobs */}
      {jobs.length === 0 ? (
        <EmptyState />
      ) : (
        jobs.map(job => (
          <div
            key={job.id}
            className="bg-white border rounded-2xl overflow-hidden"
          >
            {/* Job Header */}
            <button
              onClick={() => toggle(job.id)}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50"
            >
              <div className="text-left">
                <h3 className="font-semibold text-gray-900">
                  {job.title}
                </h3>
                <p className="text-sm text-gray-500">
                  {job.location || "—"} · {job.employment_type.replace("_", " ")}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-500">
                  {job.applications.length} applicants
                </span>
                {expanded[job.id] ? (
                  <ChevronDownIcon className="w-5 h-5" />
                ) : (
                  <ChevronRightIcon className="w-5 h-5" />
                )}
              </div>
            </button>

            {/* Applicants */}
            {expanded[job.id] && (
              <div className="border-t">
                {job.applications.length === 0 ? (
                  <div className="p-6 text-sm text-gray-500">
                    No applications yet.
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 text-sm text-gray-600">
                      <tr>
                        <th className="px-6 py-3">Candidate</th>
                        <th className="px-6 py-3">Experience</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Applied On</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y">
                      {job.applications.map(app => {
                        const profile = app.candidate_profile;
                        const name = profile
                          ? `${profile.first_name} ${profile.last_name}`
                          : "Candidate";

                        return (
                          <tr key={app.id} className="text-gray-500">
                            <td className="px-6 py-4 font-medium">
                              {name}
                            </td>

                            <td className="px-6 py-4 text-gray-600">
                              {profile?.experience_years
                                ? `${profile.experience_years} yrs`
                                : "—"}
                            </td>

                            <td className="px-6 py-4">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-medium ${
                                  STATUS_STYLE[app.application_status] ||
                                  "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {app.application_status}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-gray-500 text-sm">
                              {new Date(app.applied_at).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

/* ---------- EMPTY ---------- */

const EmptyState = () => (
  <div className="bg-white border rounded-2xl p-12 text-center">
    <p className="font-medium text-gray-900">
      No jobs created yet
    </p>
    <p className="text-gray-500 text-sm mt-1">
      Create a job to start receiving applications.
    </p>
  </div>
);
