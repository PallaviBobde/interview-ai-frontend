"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../../../lib/supabaseClient";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import Loader from "../../../../../components/common/Loader";

/* ---------------- STATUS BADGE ---------------- */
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

export default function JobApplicationsPage() {
  const { jobId: id } = useParams();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data: jobData } = await supabase
        .from("job_posting")
        .select("id, title, screening_questions")
        .eq("id", id)
        .single();

      const { data: apps } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          screening_answers,
          candidate_profile (
            first_name,
            last_name,
            experience_years
          )
        `,
        )
        .eq("job_posting_id", id)
        .order("applied_at", { ascending: false });

      setJob(jobData);
      setApplications(apps || []);
      setLoading(false);
    };

    load();
  }, [id]);

  /* ---------------- FILTER ---------------- */
  const filtered = applications.filter((a) => {
    const name = `${a.candidate_profile?.first_name || ""} ${
      a.candidate_profile?.last_name || ""
    }`.toLowerCase();

    return (
      (!search || name.includes(search.toLowerCase())) &&
      (status === "all" || a.application_status === status)
    );
  });

  /* ---------------- UPDATE STATUS ---------------- */
  const updateApplicationStatus = async (applicationId, newStatus) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? { ...app, application_status: newStatus }
          : app,
      ),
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

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading job applications..." />
    );
  }

  const questions = job?.screening_questions || [];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* HEADER */}
        {/* <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {job?.title}
            </h1>
            <p className="text-sm text-gray-600">
              {applications.length} total candidates
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div> */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {job?.title}
            </h1>
            <p className="text-sm text-gray-500">
              {applications.length} total candidates
            </p>
          </div>

          <div className="relative w-full sm:w-72">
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
        {/* <div className="flex gap-4 border-b border-gray-200">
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

        </div> */}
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

        {/* TABLE */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-separate border-spacing-0">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Candidate</th>
                  <th className="px-4 py-3 border-l border-gray-200">
                    Experience
                  </th>
                  <th className="px-4 py-3 border-l border-gray-200">Status</th>

                  {questions.map((_, i) => (
                    <th key={i} className="px-4 py-3 border-l border-gray-200">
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
                {filtered.map((app) => (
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

                    <td className="px-4 py-4 border-l border-gray-200">
                      {app.candidate_profile?.experience_years ?? "—"} yrs
                    </td>

                    <td className="px-4 py-4 border-l border-gray-200">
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
                          title={answer}
                        >
                          {answer || "—"}
                        </td>
                      );
                    })}

                    <td className="px-4 py-4 border-l border-gray-200">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>

                    <td className="px-4 py-4 border-l border-gray-200 text-center">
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

                    <td className="px-4 py-4 border-l border-gray-200 text-center">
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

                    <td className="px-4 py-4 border-l border-gray-200 text-center">
                      <input
                        type="checkbox"
                        checked={app.application_status === "hired"}
                        disabled={app.application_status !== "shortlisted"}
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

          {filtered.length === 0 && (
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
