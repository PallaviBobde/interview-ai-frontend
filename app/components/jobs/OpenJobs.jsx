"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../components/common/Loader";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";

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

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id, title, description, location, employment_type, created_at")
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (user) {
        const { data: applied } = await supabase
          .from("job_application")
          .select("job_posting_id")
          .eq("candidate_id", user.id);

        setAppliedJobs(new Set(applied?.map(a => a.job_posting_id)));
      }

      setJobs(jobsData || []);
      setLoading(false);
    };

    load();
  }, [user]);

  const visibleJobs = useMemo(() => {
    if (!isDashboard) return jobs;
    return jobs.filter(j => !appliedJobs.has(j.id));
  }, [jobs, appliedJobs, isDashboard]);

  const applyToJob = async (jobId) => {
    if (!user) {
      router.push(
      "/auth/login?role=candidate&redirect=/dashboard/candidate/jobs"
    );
      return;
    }

    if (appliedJobs.has(jobId)) return;

    setApplyingId(jobId);

    await supabase.from("job_application").insert({
      job_posting_id: jobId,
      candidate_id: user.id,
      application_status: "applied",
    });

    setAppliedJobs(prev => new Set([...prev, jobId]));
    setApplyingId(null);
  };

  if (loading) {
    return <Loader fullScreen role="candidate" text="Loading jobs..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            {isDashboard ? "Recommended Jobs" : "Open Jobs"}
          </h1>
          <p className="text-gray-600">{visibleJobs.length} roles available</p>
        </div>

        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setView("grid")}
            className={`p-2 ${view === "grid" && "bg-white rounded-md"}`}
          >
            <Squares2X2Icon className="w-5 h-5 text-gray-700" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-2 ${view === "list" && "bg-white rounded-md"}`}
          >
            <Bars3BottomLeftIcon className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      </div>

      {/* Jobs */}
      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleJobs.map(job => (
  <CandidateJobCard
    key={job.id}
    job={job}
    isApplied={appliedJobs.has(job.id)}
    applying={applyingId === job.id}
    onApply={() => applyToJob(job.id)}
    onView={() => setSelectedJob(job)}
  />
))}

        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y">
          {visibleJobs.map(job => {
            const isApplied = appliedJobs.has(job.id);

            return (
              <div key={job.id} className="p-4 flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-900">{job.title}</p>
                  <p className="text-sm text-gray-500">
                    {job.location || "Remote"} · {job.employment_type?.replace("_", " ")}
                  </p>
                </div>
                {isApplied ? (
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm">
                    Applied
                  </span>
                ) : (
                  <button
                    onClick={() => applyToJob(job.id)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg"
                  >
                    Apply
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <JobDetailsModal
  open={!!selectedJob}
  job={selectedJob}
  onClose={() => setSelectedJob(null)}
  onApply={() => applyToJob(selectedJob.id)}
  isApplied={selectedJob && appliedJobs.has(selectedJob.id)}
  applying={applyingId === (selectedJob && selectedJob.id)}
/>

    </div>
  );
}

const CandidateJobCard = ({ job, isApplied, applying, onApply, onView }) => (
  <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col justify-between hover:shadow">
    <div>
      <h3 className="font-semibold text-lg text-gray-900">{job.title}</h3>

      <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
        <span>{job.location || "Remote"}</span>
        <span>{job.employment_type?.replace("_", " ")}</span>
      </div>

      <p className="text-sm text-gray-600 mt-4 line-clamp-4">
        {job.description}
      </p>
    </div>

    <div
      className="flex justify-between items-center pt-4 mt-4 border-t"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={onView}
        className="text-sm text-blue-600 hover:underline"
      >
        View details
      </button>

      {isApplied ? (
        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm">
          Applied
        </span>
      ) : (
        <button
          onClick={onApply}
          disabled={applying}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          {applying ? "Applying..." : "Apply"}
        </button>
      )}
    </div>
  </div>
);
