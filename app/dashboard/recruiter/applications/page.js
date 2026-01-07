"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800",
    shortlisted: "bg-yellow-100 text-yellow-800",
    rejected: "bg-red-100 text-red-800",
    hired: "bg-green-100 text-green-800",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${map[status]}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

export default function RecruiterApplicationsPage() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id,title,screening_questions")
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
              screening_answers,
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
        const filteredApps = applications.filter((a) => {
          const name = `${a.candidate_profile?.first_name || ""} ${
            a.candidate_profile?.last_name || ""
          }`.toLowerCase();

          return (
            a.job_posting_id === job.id &&
            (status === "all" || a.application_status === status) &&
            (!search || name.includes(search.toLowerCase()))
          );
        });

        return {
          ...job,
          applications: filteredApps,
        };
      });

      setJobs(grouped.filter((j) => j.applications.length > 0));
      setLoading(false);
    };

    load();
  }, [user, search, status]);

  /* ---------------- UPDATE STATUS ---------------- */
  const updateApplicationStatus = async (applicationId, newStatus) => {
    setJobs((prev) =>
      prev.map((job) => ({
        ...job,
        applications: job.applications.map((app) =>
          app.id === applicationId
            ? { ...app, application_status: newStatus }
            : app
        ),
      }))
    );

    const { error } = await supabase
      .from("job_application")
      .update({
        application_status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (error) {
      console.error("Failed to update status:", error);
    }
  };

  const totalApplications = useMemo(
    () => jobs.reduce((sum, j) => sum + j.applications.length, 0),
    [jobs]
  );

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
            <p className="text-sm text-gray-600">
              {totalApplications} total candidates
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* STATUS FILTER */}
        <div className="flex gap-6 border-b border-gray-200">
          {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`pb-3 text-sm font-medium border-b-2 ${
                status === s
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {/* JOB SECTIONS */}
        <div className="space-y-8">
          {jobs.map((job) => {
            const questions = job.screening_questions || [];

            const visibleApplications = job.applications.slice(0, 5);
            const hasMore = job.applications.length > 5;

            return (
              <div
                key={job.id}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden"
              >
                {/* JOB HEADER */}
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-gray-500">
                      {job.applications.length} applications
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* JOB DETAIL */}
                    <Link
                      href={`/dashboard/recruiter/jobs/${job.id}`}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
                    >
                      View Job
                    </Link>

                    {/* APPLICATIONS */}
                    <Link
                      href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      View all →
                    </Link>
                  </div>
                </div>

                {/* TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-separate border-spacing-0">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left">Candidate</th>

                        <th className="px-4 py-3 border-l border-gray-200">
                          Experience
                        </th>
                        <th className="px-4 py-3 border-l border-gray-200">
                          Status
                        </th>

                        {questions.map((_, i) => (
                          <th
                            key={i}
                            className="px-4 py-3 border-l border-gray-200"
                          >
                            Q{i + 1}
                          </th>
                        ))}

                        <th className="px-4 py-3 border-l border-gray-200">
                          Applied
                        </th>
                        <th className="px-4 py-3 border-l border-gray-200 text-center">
                          Shortlist
                        </th>
                        <th className="px-4 py-3 border-l border-gray-200 text-center">
                          Reject
                        </th>
                        <th className="px-4 py-3 border-l border-gray-200 text-center">
                          Hire
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y">
                      {visibleApplications.map((app) => (
                        <tr key={app.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 font-medium">
                            <Link
                              href={`/dashboard/recruiter/applications/${app.id}`}
                              className="text-blue-600 hover:underline"
                            >
                              {app.candidate_profile?.first_name}{" "}
                              {app.candidate_profile?.last_name}
                            </Link>
                          </td>

                          <td className="px-4 py-4 border-l border-gray-200">
                            {app.candidate_profile?.experience_years ?? "—"} yrs
                          </td>

                          <td className="px-4 py-4 border-l border-gray-200">
                            <StatusBadge status={app.application_status} />
                          </td>

                          {questions.map((q, idx) => {
                            const answer = app.screening_answers?.find(
                              (a) => a.question === q.question
                            )?.answer;
                            return (
                              <td
                                key={idx}
                                className="px-4 py-4 border-l border-gray-200"
                              >
                                {answer || "—"}
                              </td>
                            );
                          })}

                          <td className="px-4 py-4 border-l border-gray-200">
                            {new Date(app.applied_at).toLocaleDateString()}
                          </td>

                          {/* SHORTLIST */}
                          <td className="px-4 py-4 border-l border-gray-200">
                            <input
                              type="checkbox"
                              checked={app.application_status === "shortlisted"}
                              disabled={app.application_status !== "applied"}
                              onChange={() =>
                                updateApplicationStatus(app.id, "shortlisted")
                              }
                              className="h-4 w-4 accent-yellow-500"
                            />
                          </td>

                          {/* REJECT */}
                          <td className="px-4 py-4 border-l border-gray-200">
                            <input
                              type="checkbox"
                              checked={app.application_status === "rejected"}
                              disabled={
                                app.application_status === "rejected" ||
                                app.application_status === "hired"
                              }
                              onChange={() =>
                                updateApplicationStatus(app.id, "rejected")
                              }
                              className="h-4 w-4 accent-red-600"
                            />
                          </td>

                          {/* HIRE */}
                          <td className="px-4 py-4 border-l border-gray-200">
                            <input
                              type="checkbox"
                              checked={app.application_status === "hired"}
                              disabled={
                                app.application_status !== "shortlisted"
                              }
                              onChange={() =>
                                updateApplicationStatus(app.id, "hired")
                              }
                              className="h-4 w-4 accent-green-600"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {hasMore && (
                    <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
                      <Link
                        href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        View all applications →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {jobs.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              No applications found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
