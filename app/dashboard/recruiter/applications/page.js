"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-[#39b7fb]/20 text-[#39b7fb]",
    shortlisted: "bg-yellow-50 text-yellow-700",
    rejected: "bg-red-50 text-red-600",
    hired: "bg-green-50 text-green-600",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-medium rounded-full ${map[status]}`}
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
        .eq("created_by_recruiter_id", user.id);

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
            `,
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
            : app,
        ),
      })),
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
    [jobs],
  );

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Applications
            </h1>
            <p className="text-sm text-gray-500">
              {totalApplications} total candidates
            </p>
          </div>

          <div className="relative w-full sm:w-72 bg-white">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>
        </div>

        {/* STATUS FILTER */}
        <div className="flex gap-6 border-b border-gray-100">
          {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`pb-3 text-sm font-medium transition border-b-2 ${
                status === s
                  ? "border-[#39b7fb] text-[#39b7fb]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {/* JOB SECTIONS */}
        <div className="space-y-4">
          {jobs.map((job) => {
            const questions = job.screening_questions || [];

            const visibleApplications = job.applications.slice(0, 5);
            const hasMore = job.applications.length > 5;

            return (
              <div
                key={job.id}
                className="bg-white border border-gray-100 rounded-xl overflow-hidden"
              >
                {/* JOB HEADER */}
                <Link
                  href={`/dashboard/recruiter/jobs/${job.id}`}
                  className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-gray-500">
                      {job.applications.length} applications
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                    >
                      View all →
                    </Button>
                  </div>
                </Link>

                {/* TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-separate border-spacing-0">
                    <thead className="bg-white border-b border-gray-100 text-gray-500">
                      <th className="px-4 py-3 text-left">Candidate</th>

                      <th className="px-4 py-3 border-l border-gray-100">
                        Experience
                      </th>
                      <th className="px-4 py-3 border-l border-gray-100">
                        Status
                      </th>

                      {questions.map((_, i) => (
                        <th
                          key={i}
                          className="px-4 py-3 border-l border-gray-100"
                        >
                          Q{i + 1}
                        </th>
                      ))}

                      <th className="px-4 py-3 border-l border-gray-100">
                        Applied
                      </th>
                      <th className="px-4 py-3 border-l border-gray-100 text-center">
                        Shortlist
                      </th>
                      <th className="px-4 py-3 border-l border-gray-100 text-center">
                        Reject
                      </th>
                      <th className="px-4 py-3 border-l border-gray-100 text-center">
                        Hire
                      </th>
                    </thead>

                    <tbody className="divide-y">
                      {visibleApplications.slice(0, 3).map((app) => (
                        <tr key={app.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4 font-medium">
                            <Link
                              href={`/dashboard/recruiter/applications/${app.id}`}
                              className="text-[#39b7fb] hover:underline"
                            >
                              {app.candidate_profile?.first_name}{" "}
                              {app.candidate_profile?.last_name}
                            </Link>
                          </td>

                          <td className="px-4 py-4 border-l border-gray-100">
                            {app.candidate_profile?.experience_years ?? "—"} yrs
                          </td>

                          <td className="px-4 py-4 border-l border-gray-100">
                            <StatusBadge status={app.application_status} />
                          </td>

                          {questions.map((q, idx) => {
                            const answer = app.screening_answers?.find(
                              (a) => a.question === q.question,
                            )?.answer;
                            return (
                              <td
                                key={idx}
                                className="px-4 py-4 border-l border-gray-100 max-w-[220px] truncate"
                              >
                                {answer || "—"}
                              </td>
                            );
                          })}

                          <td className="px-4 py-4 border-l border-gray-100">
                            {new Date(app.applied_at).toLocaleDateString()}
                          </td>

                          {/* SHORTLIST */}
                          <td className="px-4 py-4 border-l border-gray-100">
                            <input
                              type="checkbox"
                              checked={app.application_status === "shortlisted"}
                              disabled={app.application_status !== "applied"}
                              onChange={() =>
                                updateApplicationStatus(app.id, "shortlisted")
                              }
                              className="h-4 w-4 accent-[#39b7fb]"
                            />
                          </td>

                          {/* REJECT */}
                          <td className="px-4 py-4 border-l border-gray-100">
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
                              className="h-4 w-4 accent-[#39b7fb]"
                            />
                          </td>

                          {/* HIRE */}
                          <td className="px-4 py-4 border-l border-gray-100">
                            <input
                              type="checkbox"
                              checked={app.application_status === "hired"}
                              disabled={
                                app.application_status !== "shortlisted"
                              }
                              onChange={() =>
                                updateApplicationStatus(app.id, "hired")
                              }
                              className="h-4 w-4 accent-[#39b7fb]"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
          {jobs.length === 0 && (
            <div className="bg-white border border-dashed border-gray-200 rounded-xl py-16 text-center">
              <p className="text-sm text-gray-600">No applications found</p>
              <p className="mt-1 text-xs text-gray-400">
                Try adjusting filters or search
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
