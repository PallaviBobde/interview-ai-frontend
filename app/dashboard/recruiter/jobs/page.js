"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  PlusIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  PencilSquareIcon,
  EyeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import EditJobModal from "../../../components/dashboard/EditJobModal";
import ViewJobModal from "../../../components/dashboard/ViewJobModal";

/* ---------- Status UI ---------- */

const STATUS = {
  open: {
    label: "Open",
    color: "bg-green-100 text-green-700",
    icon: CheckCircleIcon,
  },
  draft: {
    label: "Draft",
    color: "bg-gray-100 text-gray-700",
    icon: ClockIcon,
  },
  closed: {
    label: "Closed",
    color: "bg-red-100 text-red-700",
    icon: XCircleIcon,
  },
};

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [editingJob, setEditingJob] = useState(null);
  const [viewJob, setViewJob] = useState(null);
  const [interviewsByJob, setInterviewsByJob] = useState({});
  const [loading, setLoading] = useState(true);

  /* ---------- Load Jobs ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("recruiter_id", user.id)
        .order("created_at", { ascending: false });

      setJobs(jobsData || []);

      const jobIds = jobsData?.map((j) => j.id) || [];

      if (jobIds.length) {
        const { data: interviews } = await supabase
          .from("job_interview")
          .select("id, job_posting_id")
          .in("job_posting_id", jobIds);

        const map = {};
        interviews?.forEach((i) => (map[i.job_posting_id] = i.id));
        setInterviewsByJob(map);
      }

      setLoading(false);
    };

    load();
  }, [user]);

  const stats = useMemo(
    () => ({
      total: jobs.length,
      open: jobs.filter((j) => j.status === "open").length,
      draft: jobs.filter((j) => j.status === "draft").length,
      closed: jobs.filter((j) => j.status === "closed").length,
    }),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    if (filter === "all") return jobs;
    return jobs.filter((j) => j.status === filter);
  }, [jobs, filter]);

  const saveJob = async (updated) => {
    await supabase.from("job_posting").update(updated).eq("id", updated.id);
    setJobs(jobs.map((j) => (j.id === updated.id ? updated : j)));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6 text-gray-700">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Job Postings</h1>
          <p className="text-gray-600">Manage all your hiring in one place</p>
        </div>
        <Link
          href="/dashboard/recruiter/jobs/new"
          className="flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-lg"
        >
          <PlusIcon className="w-5 h-5" /> New Job
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total" value={stats.total} />
        <Stat label="Open" value={stats.open} />
        <Stat label="Drafts" value={stats.draft} />
        <Stat label="Closed" value={stats.closed} />
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex justify-between items-center">
        <div className="flex gap-2">
          {["all", "open", "draft", "closed"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg text-sm capitalize ${
                filter === s ? "bg-blue-100 text-blue-700" : "hover:bg-gray-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setView("grid")}
            className={`p-2 ${view === "grid" && "bg-white rounded-md"}`}
          >
            <Squares2X2Icon className="w-5 h-5" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-2 ${view === "list" && "bg-white rounded-md"}`}
          >
            <Bars3BottomLeftIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Jobs */}
      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              interviewId={interviewsByJob[job.id]}
              onView={() => setViewJob(job)}
              onEdit={() => setEditingJob(job)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-200">
          {filteredJobs.map((job) => (
            <div key={job.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-medium">{job.title}</p>
                <p className="text-sm text-gray-500">
                  {job.location || "Remote"}
                </p>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2 max-w-xl">
                  {job.description || "No description provided"}
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setViewJob(job)}>
                  <EyeIcon className="w-5 h-5" />
                </button>
                <button onClick={() => setEditingJob(job)}>
                  <PencilSquareIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingJob && (
        <EditJobModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={saveJob}
        />
      )}

      {viewJob && (
        <ViewJobModal job={viewJob} onClose={() => setViewJob(null)} />
      )}
    </div>
  );
}

/* ---------- UI ---------- */

const Stat = ({ label, value }) => (
  <div className="bg-white border border-gray-200 rounded-xl p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

const JobCard = ({ job, interviewId, onView, onEdit }) => {
  const status = STATUS[job.status];
  const Icon = status.icon;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-lg">{job.title}</h3>
          <span className={`px-3 py-1 rounded-full text-sm ${status.color}`}>
            <Icon className="w-4 h-4 inline mr-1" />
            {status.label}
          </span>
        </div>

        <p className="text-sm text-gray-500 mt-1">{job.location || "Remote"}</p>

        {/* Description */}
        <p className="text-sm text-gray-600 mt-3 line-clamp-4">
          {job.description || "No description provided"}
        </p>
      </div>

      <div className="flex justify-between items-center mt-5 pt-4 border-t border-gray-200 ">
        {interviewId ? (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
            className="text-purple-600 text-sm font-medium"
          >
            View AI Interview
          </Link>
        ) : (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interview`}
            className="text-green-600 text-sm font-medium"
          >
            Add AI Interview
          </Link>
        )}

        <div className="flex gap-3">
          <button onClick={onView}>
            <EyeIcon className="w-5 h-5 text-gray-600 hover:text-black" />
          </button>
          <button onClick={onEdit}>
            <PencilSquareIcon className="w-5 h-5 text-gray-600 hover:text-black" />
          </button>
        </div>
      </div>
    </div>
  );
};
