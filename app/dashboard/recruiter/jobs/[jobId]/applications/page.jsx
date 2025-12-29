"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../../../lib/supabaseClient";
import {
  MagnifyingGlassIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../../../components/common/Loader";

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border border-blue-200",
    shortlisted: "bg-green-100 text-green-800 border border-green-200",
    rejected: "bg-red-100 text-red-800 border border-red-200",
  };

  return (
    <span
      className={`px-2.5 py-1 text-xs font-medium rounded-full ${map[status]}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

export default function JobApplicationsPage() {
  const { jobId:id } = useParams();
  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: jobData } = await supabase
        .from("job_posting")
        .select("id, title")
        .eq("id", id)
        .single();

      const { data: apps } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          candidate_profile (
            first_name,
            last_name,
            experience_years
          )
        `
        )
        .eq("job_posting_id", id)
        .order("applied_at", { ascending: false });

      setJob(jobData);
      setApplications(apps || []);
      setLoading(false);
    };

    load();
  }, [id]);

  const filtered = applications.filter((a) => {
    const name = `${a.candidate_profile?.first_name || ""} ${
      a.candidate_profile?.last_name || ""
    }`.toLowerCase();

    return (
      (!search || name.includes(search.toLowerCase())) &&
      (status === "all" || a.application_status === status)
    );
  });

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading job applications..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-8">

        {/* HEADER */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {job?.title}
          </h1>
          <p className="text-gray-600">
            {applications.length} total applicants
          </p>
        </div>

        {/* TOOLBAR */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:w-72">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex gap-3">
            {["all", "applied", "shortlisted", "rejected"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  status === s
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* LIST */}
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
          {filtered.map((app) => (
            <Link
              key={app.id}
              href={`/dashboard/recruiter/applications/${app.id}`}
              className="flex justify-between items-center px-6 py-4 hover:bg-gray-50 transition"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {app.candidate_profile?.first_name}{" "}
                  {app.candidate_profile?.last_name}
                </p>
                <p className="text-sm text-gray-500">
                  {app.candidate_profile?.experience_years || "—"} yrs experience
                </p>
              </div>

              <div className="flex items-center gap-6">
                <StatusBadge status={app.application_status} />
                <span className="text-sm text-gray-400">
                  {new Date(app.applied_at).toLocaleDateString()}
                </span>
                <ChevronRightIcon className="w-5 h-5 text-gray-300" />
              </div>
            </Link>
          ))}

          {filtered.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              No matching candidates.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
