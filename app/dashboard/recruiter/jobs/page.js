'use client';

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
// import EditJobModal from "@/components/dashboard/EditJobModal";
import {
  PlusIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import EditJobModal from "@/app/components/dashboard/EditJobModal";

const STATUS_STYLE = {
  open: "bg-green-100 text-green-700",
  draft: "bg-gray-100 text-gray-700",
  closed: "bg-red-100 text-red-700",
};

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [view, setView] = useState("grid");
  const [editingJob, setEditingJob] = useState(null);

  useEffect(() => {
    if (!user) return;

    supabase
      .from("job_posting")
      .select("*")
      .eq("recruiter_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setJobs(data || []));
  }, [user]);

  const stats = useMemo(() => ({
    total: jobs.length,
    open: jobs.filter(j => j.status === "open").length,
    draft: jobs.filter(j => j.status === "draft").length,
    closed: jobs.filter(j => j.status === "closed").length,
  }), [jobs]);

  const saveJob = async (updatedJob) => {
    await supabase
      .from("job_posting")
      .update({
        title: updatedJob.title,
        description: updatedJob.description,
        location: updatedJob.location,
        employment_type: updatedJob.employment_type,
        status: updatedJob.status,
      })
      .eq("id", updatedJob.id);

    setJobs(jobs.map(j => j.id === updatedJob.id ? updatedJob : j));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-700">My Jobs</h1>
          <p className="text-gray-600">Manage all job postings</p>
        </div>

        <Link
          href="/dashboard/recruiter/jobs/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl"
        >
          <PlusIcon className="w-5 h-5" />
          Create Job
        </Link>
      </div>

      {/* Stats + Toggle */}
      <div className="flex justify-between items-center">
        <div className="flex gap-3">
          <Stat label="Total" value={stats.total} />
          <Stat label="Open" value={stats.open} />
          <Stat label="Draft" value={stats.draft} />
          <Stat label="Closed" value={stats.closed} />
        </div>

        <div className="flex bg-white border rounded-xl p-1">
          <ToggleBtn active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </ToggleBtn>
          <ToggleBtn active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </ToggleBtn>
        </div>
      </div>

      {/* Content */}
      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map(job => (
            <JobCard key={job.id} job={job} onEdit={() => setEditingJob(job)} />
          ))}
        </div>
      ) : (
        <JobTable jobs={jobs} onEdit={setEditingJob} />
      )}

      {/* Edit Modal */}
      {editingJob && (
        <EditJobModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={saveJob}
        />
      )}
    </div>
  );
}

/* ---------- UI Components ---------- */

const Stat = ({ label, value }) => (
  <div className="px-10 py-4 bg-white border rounded-xl text-center">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="font-semibold text-gray-700">{value}</p>
  </div>
);

const ToggleBtn = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-sm rounded-lg flex items-center gap-2
      ${active ? "bg-gray-100 text-gray-700" : "text-gray-500"}`}
  >
    {children}
  </button>
);

const JobCard = ({ job, onEdit }) => (
  <div className="bg-white border rounded-2xl p-5 hover:shadow transition">
    <h3 className="font-semibold text-gray-700">{job.title}</h3>
    <p className="text-sm text-gray-500">
      {job.location || "—"} · {job.employment_type.replace("_", " ")}
    </p>
    <span className={`inline-block mt-3 px-3 py-1 text-xs rounded-full ${STATUS_STYLE[job.status]}`}>
      {job.status}
    </span>

    <button
      onClick={onEdit}
      className="mt-4 flex items-center gap-1 text-blue-600 text-sm"
    >
      <PencilSquareIcon className="w-4 h-4" />
      Edit
    </button>
  </div>
);

const JobTable = ({ jobs, onEdit }) => (
  <div className="bg-white border rounded-2xl overflow-hidden">
    <table className="w-full">
      <thead className="bg-gray-50 text-sm text-gray-700">
        <tr>
          <th className="px-6 py-3">Job</th>
          <th className="px-6 py-3">Location</th>
          <th className="px-6 py-3">Type</th>
          <th className="px-6 py-3">Status</th>
          <th className="px-6 py-3 text-right">Action</th>
        </tr>
      </thead>
      <tbody className="divide-y text-gray-700">
        {jobs.map(job => (
          <tr key={job.id}>
            <td className="px-6 py-4">{job.title}</td>
            <td className="px-6 py-4">{job.location || "—"}</td>
            <td className="px-6 py-4 capitalize">
              {job.employment_type.replace("_", " ")}
            </td>
            <td className="px-6 py-4">
              <span className={`px-3 py-1 text-xs rounded-full ${STATUS_STYLE[job.status]}`}>
                {job.status}
              </span>
            </td>
            <td className="px-6 py-4 text-right">
              <button
                onClick={() => onEdit(job)}
                className="text-blue-600 text-sm"
              >
                Edit
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
