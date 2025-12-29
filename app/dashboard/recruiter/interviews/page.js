"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  UserGroupIcon,
  ClockIcon,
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

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("recruiter_id", user.id);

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
    return jobs.map((job) => {
      const interview = interviews.find((i) => i.job_posting_id === job.id);
      return {
        ...job,
        interviewId: interview?.id,
        interviewCount: interview?.count || 0,
      };
    });
  }, [jobs, interviews]);

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading interviews..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6 text-gray-700">
      <div>
        <h1 className="text-2xl font-bold">AI Interviews</h1>
        <p className="text-gray-600">Manage candidate interviews by job</p>
      </div>

      <div className="flex justify-end">
        <div className="flex bg-white border border-gray-200 rounded-xl p-1">
          <Toggle active={view === "grid"} onClick={() => setView("grid")}>
            <Squares2X2Icon className="w-4 h-4" /> Grid
          </Toggle>
          <Toggle active={view === "list"} onClick={() => setView("list")}>
            <Bars3BottomLeftIcon className="w-4 h-4" /> List
          </Toggle>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {byJob.map((job) => (
            <InterviewJobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-200">
          {byJob.map((job) => (
            <InterviewRow key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- UI ---------------- */

const Toggle = ({ active, children, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-sm rounded-lg flex items-center gap-2 ${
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
    <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col justify-between">
      <div>
        <h3 className="font-semibold text-gray-900">{job.title}</h3>
        <span
          className={`inline-block mt-2 px-3 py-1 text-xs rounded-full ${status.color}`}
        >
          {status.label}
        </span>

        <div className="flex gap-4 mt-4 text-sm text-gray-600">
          <UserGroupIcon className="w-4 h-4" />
          {job.interviewCount} interviewed
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {job.interviewId ? (
          <div className="flex justify-end border-t border-gray-200 pt-4">
            {job.interviewCount > 0 && (
              <Link
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                className="text-purple-600 font-medium block mr-4"
              >
                View Results →
              </Link>
            )}

            <button
              onClick={() => copy(job.interviewId, setCopied)}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-purple-600"
            >
              <ShareIcon className="w-4 h-4" />
              {copied ? "Link Copied!" : "Share Interview"}
            </button>
          </div>
        ) : (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interview`}
            className="text-green-600 font-medium"
          >
            Add Interview →
          </Link>
        )}
      </div>
    </div>
  );
};

/* ---------------- LIST ROW ---------------- */

const InterviewRow = ({ job }) => {
  const status = STATUS[job.status];
  const [copied, setCopied] = useState(false);

  return (
    <div className="p-5 flex justify-between items-center">
      <div>
        <p className="font-medium">{job.title}</p>
        <span className={`px-2 py-1 text-xs rounded-full ${status.color}`}>
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <ClockIcon className="w-4 h-4" />
          {job.interviewCount} interviews
        </div>

        {job.interviewId ? (
          <>
            {job.interviewCount > 0 && (
              <Link
                href={`/dashboard/recruiter/jobs/${job.id}/interviews`}
                className="text-purple-600 text-sm"
              >
                View
              </Link>
            )}

            <button
              onClick={() => copy(job.interviewId, setCopied)}
              className="text-sm text-gray-500 hover:text-purple-600"
            >
              {copied ? "Copied" : "Share"}
            </button>
          </>
        ) : (
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}/interview`}
            className="text-green-600 text-sm"
          >
            Add
          </Link>
        )}
      </div>
    </div>
  );
};
