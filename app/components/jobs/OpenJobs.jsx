'use client';

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
} from "@heroicons/react/24/outline";
import Loader from "../common/Loader";
import JobDetailsModal from "./JobDetailsModal";
// import Loader from "../components/common/Loader";
// import JobDetailsModal from "../components/jobs/JobDetailsModal";

/* ============================
   PAGE
============================ */
export default function OpenJobsPage() {
  const { user } = useAuth();
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");

  const [jobs, setJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState(new Set());
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  /* ============================
     FETCH DATA
  ============================ */
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      // Fetch open jobs
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select(`
          id,
          title,
          description,
          location,
          employment_type,
          created_at
        `)
        .eq("status", "open")
        .order("created_at", { ascending: false });

      setJobs(jobsData || []);

      // Fetch applied jobs
      if (user) {
        const { data: applied } = await supabase
          .from("job_application")
          .select("job_posting_id")
          .eq("candidate_id", user.id);

        setAppliedJobs(new Set(applied?.map(a => a.job_posting_id)));
      }

      setLoading(false);
    };

    fetchData();
  }, [user]);

  /* ============================
     FILTER FOR DASHBOARD
  ============================ */
  const visibleJobs = useMemo(() => {
    if (!isDashboard) return jobs;
    return jobs.filter(job => !appliedJobs.has(job.id));
  }, [jobs, appliedJobs, isDashboard]);

  /* ============================
     APPLY LOGIC
  ============================ */
  const applyToJob = async (jobId) => {
    if (!user) {
      window.location.href =
        "/auth/login?role=candidate&redirect=/jobs";
      return;
    }

    if (appliedJobs.has(jobId)) return;

    try {
      setApplyingId(jobId);

      const { error } = await supabase
        .from("job_application")
        .insert({
          job_posting_id: jobId,
          candidate_id: user.id,
          application_status: "applied",
        });

      if (error) {
        console.error(error);
        return;
      }

      setAppliedJobs(prev => {
        const updated = new Set(prev);
        updated.add(jobId);
        return updated;
      });
    } finally {
      setApplyingId(null);
    }
  };

  /* ============================
     LOADING
  ============================ */
  if (loading) {
    return (
      <Loader
        fullScreen
        role="candidate"
        text="Loading open jobs..."
      />
    );
  }

  /* ============================
     UI
  ============================ */
  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">

          {/* HEADER */}
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {isDashboard ? "Recommended Jobs" : "Open Jobs"}
              </h1>
              <p className="text-gray-600">
                {visibleJobs.length} opportunities available
              </p>
            </div>

            {/* VIEW TOGGLE */}
            <div className="flex bg-white border rounded-xl p-1">
              <ToggleBtn
                active={view === "grid"}
                onClick={() => setView("grid")}
              >
                <Squares2X2Icon className="w-4 h-4" />
                Grid
              </ToggleBtn>
              <ToggleBtn
                active={view === "list"}
                onClick={() => setView("list")}
              >
                <Bars3BottomLeftIcon className="w-4 h-4" />
                List
              </ToggleBtn>
            </div>
          </div>

          {/* CONTENT */}
          {visibleJobs.length === 0 ? (
            isDashboard ? <DashboardEmpty /> : <EmptyState />
          ) : view === "grid" ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isApplied={appliedJobs.has(job.id)}
                  applying={applyingId === job.id}
                  onApply={() => applyToJob(job.id)}
                  setSelectedJob={setSelectedJob}
                />
              ))}
            </div>
          ) : (
            <JobTable
              jobs={visibleJobs}
              appliedJobs={appliedJobs}
              applyingId={applyingId}
              onApply={applyToJob}
            />
          )}
        </div>
      </div>

      {/* MODAL */}
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApply={() => applyToJob(selectedJob.id)}
        isApplied={selectedJob && appliedJobs.has(selectedJob.id)}
        applying={applyingId === (selectedJob && selectedJob.id)}
      />
    </>
  );
}

/* ============================
   UI COMPONENTS
============================ */

const ToggleBtn = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-sm rounded-lg flex items-center gap-2 transition
      ${
        active
          ? "bg-gray-100 text-gray-900"
          : "text-gray-500 hover:bg-gray-100"
      }`}
  >
    {children}
  </button>
);

/* ============================
   JOB CARD
============================ */

const JobCard = ({
  job,
  isApplied,
  applying,
  onApply,
  setSelectedJob,
}) => {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/jobs/${job.id}`)}
      className="bg-white border rounded-2xl p-5 flex flex-col justify-between
                 cursor-pointer hover:shadow-md transition"
    >
      <div>
        <h3 className="font-semibold text-gray-900">
          {job.title}
        </h3>

        <p className="text-sm text-gray-600 mt-1">
          {job.location || "Remote"} ·{" "}
          {job.employment_type?.replace("_", " ")}
        </p>

        <p className="text-sm text-gray-700 mt-4 line-clamp-3">
          {job.description}
        </p>
      </div>

      <div
        className="mt-6 flex items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setSelectedJob(job)}
          className="text-sm text-blue-600 hover:underline"
        >
          View details
        </button>

        {isApplied ? (
          <span className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg">
            Applied
          </span>
        ) : (
          <button
            onClick={onApply}
            disabled={applying}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {applying ? "Applying..." : "Apply Now"}
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================
   TABLE VIEW
============================ */

const JobTable = ({ jobs, appliedJobs, applyingId, onApply }) => (
  <div className="bg-white border rounded-2xl overflow-hidden">
    <table className="w-full">
      <thead className="bg-gray-100 text-sm text-gray-700">
        <tr>
          <th className="px-6 py-3 text-left">Job</th>
          <th className="px-6 py-3">Location</th>
          <th className="px-6 py-3">Type</th>
          <th className="px-6 py-3 text-right">Action</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {jobs.map((job) => {
          const isApplied = appliedJobs.has(job.id);

          return (
            <tr key={job.id} className="hover:bg-gray-50">
              <td className="px-6 py-4">
                <Link
                  href={`/jobs/${job.id}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {job.title}
                </Link>
              </td>
              <td className="px-6 py-4 text-gray-700">
                {job.location || "Remote"}
              </td>
              <td className="px-6 py-4 text-gray-700 capitalize">
                {job.employment_type?.replace("_", " ")}
              </td>
              <td className="px-6 py-4 text-right">
                {isApplied ? (
                  <span className="px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg">
                    Applied
                  </span>
                ) : (
                  <button
                    onClick={() => onApply(job.id)}
                    disabled={applyingId === job.id}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                  >
                    {applyingId === job.id
                      ? "Applying..."
                      : "Apply"}
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

/* ============================
   EMPTY STATES
============================ */

const EmptyState = () => (
  <div className="text-center py-24">
    <p className="text-gray-600 text-lg">
      No open jobs available
    </p>
    <p className="text-gray-400 mt-2">
      Please check back later.
    </p>
  </div>
);

const DashboardEmpty = () => (
  <div className="text-center py-24">
    <p className="text-gray-700 text-lg font-medium">
      🎉 You’ve applied to all available jobs
    </p>
    <p className="text-gray-500 mt-2">
      Check your applications for updates.
    </p>
    <Link
      href="/candidate/applications"
      className="inline-block mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
    >
      View My Applications
    </Link>
  </div>
);
