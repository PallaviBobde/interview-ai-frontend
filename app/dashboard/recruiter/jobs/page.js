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
} from "@heroicons/react/24/outline";
import EditJobModal from "../../../components/dashboard/EditJobModal";
import JobDetailsModal from "../../../components/jobs/JobDetailsModal";
import RecruiterJobCard from "../../../components/jobs/RecruiterJobCard";
import Button from "../../../components/ui/Button";
import dayjs from "dayjs";

/* ---------- View Toggle ---------- */
const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition ${
      active
        ? "bg-white shadow-sm text-gray-900"
        : "text-gray-500 hover:text-gray-700"
    }`}
  >
    {children}
  </button>
);

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [editingJob, setEditingJob] = useState(null);
  const [viewJob, setViewJob] = useState(null);
  const [interviewsByJob, setInterviewsByJob] = useState({});

  /* ---------- Load Jobs ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("created_by_recruiter_id", user.id)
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
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    if (filter === "all") return jobs;
    return jobs.filter((j) => j.status === filter);
  }, [jobs, filter]);

  const saveJob = async (updated, jobId) => {
    await supabase.from("job_posting").update(updated).eq("id", jobId);
    setJobs(jobs.map((j) => (j.id === updated.id ? updated : j)));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Job Postings</h1>
          <p className="text-sm text-gray-500">{filteredJobs.length} roles</p>
        </div>

        <Button
          href="/dashboard/recruiter/jobs/new"
          leftIcon={<PlusIcon className="w-5 h-5" />}
        >
          New Job
        </Button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total" value={stats.total} />
        <Stat label="Open" value={stats.open} />
        <Stat label="Drafts" value={stats.draft} />
        <Stat label="Closed" value={stats.closed} />
      </div>

      {/* FILTERS + VIEW */}
      <div className="bg-white border border-gray-100 rounded-xl p-2 flex justify-between items-center">
        {/* Status filters */}
        <div className="flex gap-2">
          {["all", "open", "draft", "closed"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg text-sm capitalize transition ${
                filter === s
                  ? "bg-[#39b7fb]/15 text-[#39b7fb]"
                  : "text-gray-500 hover:bg-gray-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* View Toggle */}
        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" />
            Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" />
            List
          </Toggle>
        </div>
      </div>

      {/* JOBS */}
      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <RecruiterJobCard
              key={job.id}
              job={job}
              interviewId={interviewsByJob[job.id]}
              onView={() => setViewJob(job)}
              onEdit={() => setEditingJob(job)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-x-auto">
          <table className="min-w-full text-sm">
            {/* TABLE HEAD */}
            <thead className="bg-gray-50 text-gray-500 sticky top-0 z-10">
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-left">Location</th>
                <th className="px-5 py-3 text-center">Experience</th>
                <th className="px-5 py-3 text-center">Salary</th>
                <th className="px-5 py-3 text-center">Posted</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody className="divide-y divide-gray-100 text-gray-600">
              {filteredJobs.map((job) => (
                <tr
                  key={job.id}
                  className="hover:bg-gray-50 transition cursor-pointer"
                  onClick={() =>
                    router.push(`/dashboard/recruiter/jobs/${job.id}`)
                  }
                >
                  {/* ROLE */}
                  <td className="px-5 py-4">
                    <Link
                      href={`/dashboard/recruiter/jobs/${job.id}`}
                      className="hover:underline"
                    >
                      <p className="font-medium text-gray-900 capitalize">
                        {job.title}
                      </p>
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                      {job.description || "No description provided"}
                    </p>
                  </td>

                  {/* LOCATION */}
                  <td className="px-5 py-4">{job.location || "Remote"}</td>

                  {/* EXPERIENCE */}
                  <td className="px-5 py-4 text-center">
                    {job.experience_min ?? 0}
                    {job.experience_max ? `–${job.experience_max}` : "+"} yrs
                  </td>

                  {/* SALARY */}
                  <td className="px-5 py-4 text-center text-indigo-600 font-medium">
                    {job.salary_min
                      ? `₹${job.salary_min}–${job.salary_max}${
                          job.salary_period === "monthly" ? "/mo" : "/yr"
                        }`
                      : "—"}
                  </td>

                  {/* POSTED */}
                  <td className="px-5 py-4 text-center text-gray-500">
                    {dayjs(job.created_at).fromNow()}
                  </td>

                  <td className="px-5 py-4 text-center">
                    <span className="px-3 py-1 text-xs rounded-lg bg-green-100 text-green-700">
                      {job.status}
                    </span>
                  </td>

                  {/* ACTIONS */}
                  <td
                    className="px-5 py-4 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-3">
                      <button
                        onClick={() => setViewJob(job)}
                        className="p-2 rounded-lg hover:bg-gray-100 hover:text-[#39b7fb]"
                        title="View"
                      >
                        <EyeIcon className="w-5 h-5" />
                      </button>

                      <button
                        onClick={() => setEditingJob(job)}
                        className="p-2 rounded-lg hover:bg-gray-100 hover:text-[#39b7fb]"
                        title="Edit"
                      >
                        <PencilSquareIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingJob && (
        <EditJobModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={saveJob}
        />
      )}

      <JobDetailsModal
        open={!!viewJob}
        job={viewJob}
        onClose={() => setViewJob(null)}
        viewOnly
      />
    </div>
  );
}

/* ---------- STAT CARD ---------- */
const Stat = ({ label, value }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-4">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
  </div>
);
