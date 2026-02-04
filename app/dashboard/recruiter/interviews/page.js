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
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";

const getPublicUrl = (interviewId) =>
  `${window.location.origin}/interview/${interviewId}`;

const STATUS = {
  open: { label: "Open", color: "bg-green-50 text-green-600" },
  draft: { label: "Draft", color: "bg-gray-100 text-gray-600" },
  closed: { label: "Closed", color: "bg-red-50 text-red-600" },
};

export default function RecruiterInterviewsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [jobStatus, setJobStatus] = useState("all");
  const [interviewProgress, setInterviewProgress] = useState("all");
  const [sortOrder, setSortOrder] = useState("recent");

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
              interviewData.map((i) => i.id),
            )
        : { data: [] };

      setJobs(jobsData || []);
      setInterviews(
        interviewData.map((i) => ({
          ...i,
          count: attempts.filter((a) => a.job_interview_id === i.id).length,
        })),
      );

      setLoading(false);
    };

    load();
  }, [user]);

  const filteredJobs = useMemo(() => {
    let result = jobs.map((job) => {
      const interview = interviews.find((i) => i.job_posting_id === job.id);

      return {
        ...job,
        interviewId: interview?.id,
        interviewCount: interview?.count || 0,
      };
    });

    // Search by job title
    if (search) {
      result = result.filter((job) =>
        job.title.toLowerCase().includes(search.toLowerCase()),
      );
    }

    // Job status filter
    if (jobStatus !== "all") {
      result = result.filter((job) => job.status === jobStatus);
    }

    // Interview progress filter
    if (interviewProgress === "needs") {
      result = result.filter((job) => job.interviewCount === 0);
    }

    if (interviewProgress === "has") {
      result = result.filter((job) => job.interviewCount > 0);
    }

    // Sorting
    if (sortOrder === "interviews") {
      result.sort((a, b) => b.interviewCount - a.interviewCount);
    } else {
      result.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    }

    return result;
  }, [jobs, interviews, search, jobStatus, interviewProgress, sortOrder]);

  const jobsNeedingInterviews = filteredJobs.filter((job) => !job.interviewId);
  const otherJobs = filteredJobs.filter((job) => job.interviewId);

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
        <div className="relative w-full md:w-96 bg-white">
          <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            placeholder="Search jobs…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          {/* JOB STATUS */}
          <select
            value={jobStatus}
            onChange={(e) => setJobStatus(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="all">All jobs</option>
            <option value="open">Open jobs</option>
            <option value="closed">Closed jobs</option>
            <option value="draft">Draft jobs</option>
          </select>

          {/* INTERVIEW PROGRESS */}
          <select
            value={interviewProgress}
            onChange={(e) => setInterviewProgress(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="all">All interview states</option>
            <option value="needs">No interview yet</option>
            <option value="has">Has interviews</option>
          </select>

          {/* SORT */}
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="recent">Recently created</option>
            <option value="interviews">Most interviews</option>
          </select>
        </div>

        <div className="inline-flex bg-gray-100 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </Toggle>
        </div>
      </div>

      {view === "grid" ? (
        <div className="space-y-10">
          {/* NEEDS INTERVIEWS */}
          {jobsNeedingInterviews.length > 0 && (
            <section>
              <h2 className="text-md font-semibold mb-4 text-red-600">
                Need to Add Interview ({jobsNeedingInterviews.length})
              </h2>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {jobsNeedingInterviews.map((job) => (
                  <InterviewJobCard key={job.id} job={job} />
                ))}
              </div>
            </section>
          )}

          {/* 📋 ALL OTHER JOBS */}
          <section>
            <h2 className="text-md font-semibold mb-4">All Jobs</h2>

            {otherJobs.length ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {otherJobs.map((job) => (
                  <InterviewJobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No jobs found</p>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-10">
          {jobsNeedingInterviews.length > 0 && (
            <InterviewTable
              title={`Needs Interviews (${jobsNeedingInterviews.length})`}
              jobs={jobsNeedingInterviews}
            />
          )}

          <InterviewTable title="All Jobs" jobs={otherJobs} />
        </div>
      )}
    </div>
  );
}

/* ---------------- UI ---------------- */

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
    <div
      className={`group bg-white border-2 rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition
    ${!job.interviewId ? "border-red-100 bg-red-50/20" : "border-[#39b7fb]/20"}
  `}
    >
      <div>
        <div className="flex justify-between items-start gap-3">
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}`}
            className="font-semibold text-gray-900 text-md capitalize"
          >
            {job.title}
          </Link>

          <span
            className={`shrink-0 px-3 py-1 text-xs rounded-full ${status.color}`}
          >
            {status.label}
          </span>
        </div>
        <p className="mt-2 text-xs text-gray-500 line-clamp-2">
          {job.description || "No description provided"}
        </p>

        {
          job.interviewId && <div className="flex items-center gap-2 mt-4 text-sm text-gray-600">
          {/* <UserGroupIcon className="w-4 h-4 text-gray-400" /> */}
          <span>
            <span className="font-semibold text-gray-900">
              {job.interviewCount}
            </span>{" "}
            interviewed
          </span>
        </div>
        }
      </div>

      {/* ACTIONS */}
      <div className="mt-4 border-t border-gray-100 pt-2 flex justify-end items-center">
        {job.interviewId ? (
          <>
            <Button
              onClick={() => copy(job.interviewId, setCopied)}
              leftIcon={<ShareIcon className="w-4 h-4" />}
              variant="link"
            >
              {" "}
              {copied ? "Copied!" : "Copy link"}
            </Button>
             {job.interviewCount > 0 ? (
              <Button
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                variant="link"
              >
                {" "}
                View Results →
              </Button>
            ) : (
              <span className="text-sm text-gray-400">No interviews yet</span>
            )}
          </>
        ) : (
          <Button href={`/dashboard/recruiter/jobs/${job.id}/interview`}>
            + Add AI Interview
          </Button>
        )}
      </div>
    </div>
  );
};

const InterviewTable = ({ title, jobs }) => {
  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">{title}</h2>

      <div className="overflow-x-auto bg-white border border-gray-100 rounded-xl">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left border-r border-gray-200">
                Job Title
              </th>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Status
              </th>
              <th className="px-4 py-3 text-left border-r border-gray-100">
                Interviews
              </th>
              <th className="px-4 py-3 text-right border-r border-gray-100">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {jobs.length ? (
              jobs.map((job) => <InterviewTableRow key={job.id} job={job} />)
            ) : (
              <tr>
                <td colSpan="4" className="px-4 py-6 text-center text-gray-500">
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
      <td className="px-4 py-3 border-r border-gray-100 w-150">
        <Link
          href={`/dashboard/recruiter/jobs/${job.id}`}
          className="font-medium text-gray-900 hover:underline capitalize"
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
      <td className="px-4 py-3 text-gray-700 border-r border-gray-100">
        {job.interviewCount}
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right space-x-2">
        {job.interviewId ? (
          <div className="flex items-center justify-center">
            {/* {job.interviewCount > 0 ? (
              <Button
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                variant="secondary"
                className="mb-1 w-full mr-2"
              >
                Results →
              </Button>
            ) : (
              <span className="text-sm text-gray-400 w-full mr-2 text-center">No interviews yet</span>
            )}
            <Button
              onClick={() => copy(job.interviewId, setCopied)}
              leftIcon={<ShareIcon className="w-4 h-4" />}
              variant="outline"
              className="w-full"
            >
              {copied ? "Copied!" : "Share"}
            </Button> */}

            <Button
              onClick={() => copy(job.interviewId, setCopied)}
              leftIcon={<ShareIcon className="w-4 h-4" />}
              variant="link"
            >
              {" "}
              {copied ? "Copied!" : "Copy link"}
            </Button>
             {job.interviewCount > 0 ? (
              <Button
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                variant="link"
              >
                {" "}
                View Results →
              </Button>
            ) : (
              <span className="text-sm text-gray-400">No interviews yet</span>
            )}
          </div>
        ) : (
          <Button href={`/dashboard/recruiter/jobs/${job.id}/interview`}>
            + Add AI Interview
          </Button>
        )}
      </td>
    </tr>
  );
};
