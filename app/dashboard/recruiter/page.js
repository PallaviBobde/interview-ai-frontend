'use client';

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
import {
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

export default function RecruiterDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ---------------- FETCH DATA ---------------- */

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("recruiter_id", user.id);

      const jobIds = jobsData?.map(j => j.id) || [];

      const { data: applicationsData } = jobIds.length
        ? await supabase
            .from("job_application")
            .select("*")
            .in("job_posting_id", jobIds)
        : { data: [] };

      setJobs(jobsData || []);
      setApplications(applicationsData || []);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  /* ---------------- METRICS ---------------- */

  const stats = useMemo(() => {
    return {
      totalJobs: jobs.length,
      openJobs: jobs.filter(j => j.status === "open").length,
      draftJobs: jobs.filter(j => j.status === "draft").length,
      closedJobs: jobs.filter(j => j.status === "closed").length,
      totalApplications: applications.length,
      newApplications: applications.filter(
        a => a.application_status === "applied"
      ).length,
    };
  }, [jobs, applications]);

  if (loading) {
    return <div className="text-gray-500">Loading dashboard…</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Recruiter Dashboard
        </h1>
        <p className="text-gray-600">
          Overview of your hiring activity
        </p>
      </div>

      {/* METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<BriefcaseIcon className="w-6 h-6" />}
          label="Total Jobs"
          value={stats.totalJobs}
        />
        <StatCard
          label="Open Jobs"
          value={stats.openJobs}
          accent="green"
        />
        <StatCard
          label="Draft Jobs"
          value={stats.draftJobs}
          accent="gray"
        />
        <StatCard
          label="Applications"
          value={stats.totalApplications}
        />
      </div>

      {/* QUICK ACTIONS */}
      <div className="bg-white border rounded-2xl p-6 flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h2 className="font-semibold text-gray-900">
            Quick Actions
          </h2>
          <p className="text-sm text-gray-500">
            Jump straight into your most common tasks
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/dashboard/recruiter/jobs/new"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl"
          >
            <PlusIcon className="w-5 h-5" />
            Create Job
          </Link>

          <Link
            href="/dashboard/recruiter/jobs"
            className="px-4 py-2 border border-gray-200 rounded-xl text-gray-500"
          >
            View Jobs
          </Link>

          <Link
            href="/dashboard/recruiter/applications"
            className="px-4 py-2 border border-gray-200 rounded-xl text-gray-500"
          >
            View Applications
          </Link>
        </div>
      </div>

      {/* RECENT JOBS */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-900">
            Recent Job Postings
          </h2>
        </div>

        {jobs.length === 0 ? (
          <div className="p-8 text-gray-500">
            No jobs created yet.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 text-sm text-gray-600 border-b border-gray-100">
              <tr>
                <th className="px-6 py-3 border-r border-gray-100">Job</th>
                <th className="px-6 py-3 border-r border-gray-100">Status</th>
                <th className="px-6 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="border-gray-100">
              {jobs.slice(0, 5).map(job => (
                <tr key={job.id} className="text-gray-700 border-b border-gray-100">
                  <td className="px-6 py-4 font-medium border-r border-gray-100">
                    {job.title}
                  </td>
                  <td className="px-6 py-4 capitalize border-r border-gray-100">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-sm">
                    {new Date(job.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* RECENT APPLICATIONS */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-900">
            Recent Applications
          </h2>
        </div>

        {applications.length === 0 ? (
          <div className="p-8 text-gray-500">
            No applications yet.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 text-sm text-gray-600  border-b border-gray-100">
              <tr>
                <th className="px-6 py-3 border-r border-gray-100">Job ID</th>
                <th className="px-6 py-3 border-r border-gray-100">Status</th>
                <th className="px-6 py-3">Applied</th>
              </tr>
            </thead>
            <tbody className=" border-gray-100">
              {applications.slice(0, 5).map(app => (
                <tr key={app.id} className="text-gray-700 border-b border-gray-100">
                  <td className="px-6 py-4 border-r border-gray-100">
                    #{app.job_posting_id}
                  </td>
                  <td className="px-6 py-4 border-r border-gray-100">
                    <StatusBadge status={app.application_status} />
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-sm">
                    {new Date(app.applied_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ---------------- UI COMPONENTS ---------------- */

const StatCard = ({ icon, label, value, accent }) => (
  <div className="bg-white border rounded-2xl p-6">
    <div className="flex items-center gap-3">
      {icon && <div className="text-gray-400">{icon}</div>}
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const map = {
    open: "bg-green-100 text-green-700",
    draft: "bg-gray-100 text-gray-700",
    closed: "bg-red-100 text-red-700",
    applied: "bg-blue-100 text-blue-700",
    shortlisted: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium ${
        map[status] || "bg-gray-100"
      }`}
    >
      {status}
    </span>
  );
};
