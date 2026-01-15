"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  UserGroupIcon,
  ShareIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";

/* ---------------- CONFIG ---------------- */

const getPublicUrl = (interviewId) =>
  `${window.location.origin}/interview/${interviewId}`;

/* ---------------- STATUS ---------------- */

const STATUS = {
  open: { label: "Open", color: "bg-green-100 text-green-700" },
  draft: { label: "Draft", color: "bg-gray-100 text-gray-700" },
  closed: { label: "Closed", color: "bg-red-100 text-red-700" },
};

export default function RecruiterInterviewsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("created_by_recruiter_id", user.id);

      const jobIds = jobsData?.map((j) => j.id) || [];

      const { data: interviewData } = jobIds.length
        ? await supabase
            .from("job_interview")
            .select("id, job_posting_id")
            .in("job_posting_id", jobIds)
        : { data: [] };

      const { data: attempts } = interviewData?.length
        ? await supabase
            .from("interview_attempt")
            .select("job_interview_id")
            .in(
              "job_interview_id",
              interviewData.map((i) => i.id)
            )
        : { data: [] };

      setJobs(jobsData || []);
      setInterviews(
        interviewData.map((i) => ({
          ...i,
          count: attempts.filter((a) => a.job_interview_id === i.id).length,
        }))
      );

      setLoading(false);
    };

    load();
  }, [user]);

  const byJob = useMemo(() => {
    return jobs
      .map((job) => {
        const interview = interviews.find((i) => i.job_posting_id === job.id);

        return {
          ...job,
          interviewId: interview?.id,
          interviewCount: interview?.count || 0,
        };
      })
      .filter((job) => job.title.toLowerCase().includes(search.toLowerCase()));
  }, [jobs, interviews, search]);

  const openJobs = byJob.filter((job) => job.status === "open");
  const closedJobs = byJob.filter((job) => job.status === "closed");

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading interviews..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-4 md:p-6 text-gray-700">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI Interviews</h1>
        <p className="text-gray-600">Manage candidate interviews by job</p>
      </div>
      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Search jobs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-sm px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="flex bg-white border border-gray-200 rounded-sm p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </Toggle>
        </div>
      </div>

      {/* <div className="flex justify-end">
        <div className="flex bg-white border border-gray-200 rounded-sm p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </Toggle>
        </div>
      </div> */}

      {view === "grid" ? (
        <div className="space-y-10">
          {/* OPEN JOBS */}
          <section>
            <h2 className="text-lg font-semibold mb-4">Open Jobs</h2>
            {openJobs.length ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {openJobs.map((job) => (
                  <InterviewJobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No open jobs found</p>
            )}
          </section>

          {/* CLOSED JOBS */}
          <section>
            <h2 className="text-lg font-semibold mb-4">Closed Jobs</h2>
            {closedJobs.length ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {closedJobs.map((job) => (
                  <InterviewJobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No closed jobs found</p>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-10">
          <InterviewTable title="Open Jobs" jobs={openJobs} />
          <InterviewTable title="Closed Jobs" jobs={closedJobs} />
        </div>
      )}
    </div>
  );
}

/* ---------------- UI ---------------- */

const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-sm rounded-sm flex items-center gap-2 ${
      active ? "bg-gray-100" : ""
    }`}
  >
    {children}
  </button>
);

const copy = async (id, setCopied) => {
  await navigator.clipboard.writeText(getPublicUrl(id));
  setCopied(true);
  setTimeout(() => setCopied(false), 2000);
};

/* ---------------- GRID CARD ---------------- */

const InterviewJobCard = ({ job }) => {
  const status = STATUS[job.status];
  const [copied, setCopied] = useState(false);

  return (
    <div className="group bg-white border border-gray-200 rounded-sm p-6 flex flex-col justify-between hover:shadow-lg transition-all">
      
      {/* TOP */}
      <div>
        {/* Title + Status */}
        <div className="flex justify-between items-start gap-3">
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}`}
            className="font-semibold text-gray-900 text-lg"
          >
            {job.title}
          </Link>

          <span
            className={`shrink-0 px-3 py-1 text-xs rounded-full ${status.color}`}
          >
            {status.label}
          </span>
        </div>

        {/* Description */}
        <p className="mt-2 text-sm text-gray-500 line-clamp-2">
          {job.description || "No description provided"}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-2 mt-4 text-sm text-gray-600">
          <UserGroupIcon className="w-4 h-4 text-gray-400" />
          <span>
            <strong className="text-gray-900">
              {job.interviewCount}
            </strong>{" "}
            interviewed
          </span>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
        {job.interviewId ? (
          <>
            {job.interviewCount > 0 ? (
              <Link
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                className="text-purple-600 font-medium hover:underline"
              >
                View Results →
              </Link>
            ) : (
              <span className="text-sm text-gray-400">
                No interviews yet
              </span>
            )}

            <button
              onClick={() => copy(job.interviewId, setCopied)}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-purple-600 transition"
            >
              <ShareIcon className="w-4 h-4" />
              {copied ? "Copied!" : "Share"}
            </button>
          </>
        ) : (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interview`}
            className="text-green-600 font-medium hover:underline"
          >
            + Add Interview
          </Link>
        )}
      </div>
    </div>
  );
};


const InterviewTable = ({ title, jobs }) => {
  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">{title}</h2>

      <div className="overflow-x-auto bg-white border border-gray-200 rounded-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 text-left border-r border-gray-200">Job Title</th>
              <th className="px-4 py-3 text-left border-r border-gray-100">Status</th>
              <th className="px-4 py-3 text-left border-r border-gray-100">Interviews</th>
              <th className="px-4 py-3 text-right border-r border-gray-100">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {jobs.length ? (
              jobs.map((job) => <InterviewTableRow key={job.id} job={job} />)
            ) : (
              <tr>
                <td colSpan="4" className="px-4 py-4 text-center text-gray-500">
                  No jobs found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const InterviewTableRow = ({ job }) => {
  const status = STATUS[job.status];
  const [copied, setCopied] = useState(false);

  return (
    <tr className="hover:bg-gray-50">
      {/* Job Title */}
      <td className="px-4 py-3 border-r border-gray-100">
        <Link
          href={`/dashboard/recruiter/jobs/${job.id}`}
          className="font-medium text-gray-900 hover:underline"
        >
          {job.title}
        </Link>
        <p className="text-xs text-gray-500 line-clamp-1">{job.description}</p>
      </td>

      {/* Status */}
      <td className="px-4 py-3 border-r border-gray-100">
        <span className={`px-2 py-1 text-xs rounded-full ${status.color}`}>
          {status.label}
        </span>
      </td>

      {/* Interview Count */}
      <td className="px-4 py-3 text-gray-700 border-r border-gray-100">{job.interviewCount}</td>

      {/* Actions */}
      <td className="px-4 py-3 text-right space-x-2">
        {job.interviewId ? (
          <>
            {job.interviewCount > 0 && (
              <Link
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                className="text-purple-600 hover:underline"
              >
                View
              </Link>
            )}

            <button
              onClick={() => copy(job.interviewId, setCopied)}
              className="text-gray-500 hover:text-purple-600"
            >
              {copied ? "Copied" : "Share"}
            </button>
          </>
        ) : (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interview`}
            className="text-green-600 hover:underline"
          >
            Add Interview
          </Link>
        )}
      </td>
    </tr>
  );
};