"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import {
  Squares2X2Icon,
  Bars3BottomLeftIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../components/common/Loader";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";
import CandidateJobCard from "../../components/jobs/CandidateJobCard";

dayjs.extend(relativeTime);

export default function OpenJobsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");

  const [jobs, setJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState(new Set());
  const [view, setView] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  /* ---------------- FILTER STATE ---------------- */
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    work_mode: "",
    employment_type: "",
    salary_period: "",
    min_exp: "",
    featured_only: false,
  });

  /* ---------------- LOAD JOBS ---------------- */
  useEffect(() => {
    const loadJobs = async () => {
      setLoading(true);

      let query = supabase
        .from("job_posting")
        .select(
          `
          id,
          title,
          description,
          location,
          employment_type,
          work_mode,
          experience_min,
          experience_max,
          salary_min,
          salary_max,
          salary_period,
          is_featured,
          ai_interview_enabled,
          application_deadline,
          created_at,
          skills_required,
          skills_optional,
          screening_questions
        `
        )
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (filters.search) {
        query = query.ilike("title", `%${filters.search}%`);
      }

      if (filters.location) {
        query = query.ilike("location", `%${filters.location}%`);
      }

      if (filters.work_mode) {
        query = query.eq("work_mode", filters.work_mode);
      }

      if (filters.employment_type) {
        query = query.eq("employment_type", filters.employment_type);
      }

      if (filters.salary_period) {
        query = query.eq("salary_period", filters.salary_period);
      }

      if (filters.featured_only) {
        query = query.eq("is_featured", true);
      }

      if (filters.min_exp) {
        query = query.gte("experience_min", filters.min_exp);
      }

      const { data: jobsData } = await query;

      if (user) {
        const { data: applied } = await supabase
          .from("job_application")
          .select("job_posting_id")
          .eq("candidate_id", user.id);

        setAppliedJobs(new Set(applied?.map((a) => a.job_posting_id)));
      }

      setJobs(jobsData || []);
      setLoading(false);
    };

    loadJobs();
  }, [user, filters]);

  /* ---------------- DASHBOARD FILTER ---------------- */
  const visibleJobs = useMemo(() => {
    if (!isDashboard) return jobs;
    return jobs.filter((job) => !appliedJobs.has(job.id));
  }, [jobs, appliedJobs, isDashboard]);

  /* ---------------- APPLY ---------------- */
  const applyToJob = async (jobId, screeningAnswers = {}) => {
    if (!user) {
      router.push(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/jobs"
      );
      return;
    }

    if (appliedJobs.has(jobId)) return;

    setApplyingId(jobId);

    // build screening answers payload
    let screeningPayload = null;

    if (selectedJob?.screening_questions?.length && screeningAnswers) {
      screeningPayload = selectedJob.screening_questions.map((q, index) => ({
        question: q.question,
        answer: screeningAnswers[index] || "",
      }));
    }

    const { error } = await supabase.from("job_application").insert({
      job_posting_id: jobId,
      candidate_id: user.id,
      application_status: "applied",
      screening_answers: screeningPayload, // 👈 stored here
    });

    if (!error) {
      setAppliedJobs((prev) => new Set([...prev, jobId]));
      setSelectedJob(null)
    }

    setApplyingId(null);
  };

  if (loading) {
    return <Loader fullScreen role="candidate" text="Loading jobs..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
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
            <Squares2X2Icon className="w-5 h-5 text-gray-500" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-2 ${view === "list" && "bg-white rounded-md"}`}
          >
            <Bars3BottomLeftIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 grid md:grid-cols-6 gap-4 text-gray-500">
        <input
          placeholder="Search role"
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />

        <input
          placeholder="Location"
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.location}
          onChange={(e) => setFilters({ ...filters, location: e.target.value })}
        />

        <select
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.work_mode}
          onChange={(e) =>
            setFilters({ ...filters, work_mode: e.target.value })
          }
        >
          <option value="">Work Mode</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">Onsite</option>
        </select>

        <select
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.employment_type}
          onChange={(e) =>
            setFilters({ ...filters, employment_type: e.target.value })
          }
        >
          <option value="">Employment</option>
          <option value="full_time">Full Time</option>
          <option value="part_time">Part Time</option>
          <option value="contract">Contract</option>
        </select>

        <select
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.salary_period}
          onChange={(e) =>
            setFilters({ ...filters, salary_period: e.target.value })
          }
        >
          <option value="">Salary Period</option>
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>

        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={filters.featured_only}
            onChange={(e) =>
              setFilters({ ...filters, featured_only: e.target.checked })
            }
          />
          Featured
        </label>
      </div>

      {/* JOBS */}
      {view === "grid" ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleJobs.map((job) => (
            <CandidateJobCard
              key={job.id}
              job={job}
              isApplied={appliedJobs.has(job.id)}
              applying={applyingId === job.id}
              onApply={() => setSelectedJob(job)}
              onView={() => setSelectedJob(job)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl divide-y">
          {visibleJobs.map((job) => {
            const isApplied = appliedJobs.has(job.id);

            return (
              <div
                key={job.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-gray-50 transition"
              >
                {/* LEFT */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-900">{job.title}</p>

                    {job.is_featured && (
                      <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded-full">
                        Featured
                      </span>
                    )}

                    {/* {job.ai_interview_enabled && (
                      <span className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded-full">
                        AI Interview
                      </span>
                    )} */}
                  </div>

                  <p className="text-sm text-gray-500">
                    {job.location || "Remote"}
                    {job.work_mode && ` · ${job.work_mode}`}
                    {job.employment_type &&
                      ` · ${job.employment_type.replace("_", " ")}`}
                  </p>

                  <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                    {job.experience_min !== null && (
                      <span>
                        {job.experience_min}
                        {job.experience_max
                          ? `–${job.experience_max}`
                          : "+"}{" "}
                        yrs
                      </span>
                    )}

                    {job.salary_min && job.salary_max && (
                      <span className="font-medium text-indigo-600">
                        ₹{job.salary_min} – {job.salary_max}
                        {job.salary_period === "monthly" ? "/mo" : "/yr"}
                      </span>
                    )}

                    <span>Posted {dayjs(job.created_at).fromNow()}</span>
                  </div>
                </div>

                {/* RIGHT */}
                <div className="flex items-center gap-3">
                  {isApplied ? (
                    <span className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg">
                      Applied
                    </span>
                  ) : (
                    <button
                      onClick={() => applyToJob(job.id)}
                      disabled={applyingId === job.id}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {applyingId === job.id ? "Applying..." : "Apply"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        // onApply={() => applyToJob(selectedJob?.id)}
        onApply={(answers) => applyToJob(selectedJob.id, answers)}
        isApplied={selectedJob && appliedJobs.has(selectedJob.id)}
        applying={applyingId === selectedJob?.id}
        // viewOnly
      />
    </div>
  );
}

/* ---------------- JOB CARD ---------------- */
// const CandidateJobCard = ({ job, isApplied, applying, onApply, onView }) => {
//   const isClosingSoon =
//     job.application_deadline &&
//     dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

//   return (
//     <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col justify-between hover:shadow-lg transition-all">
//       <div>
//         <div className="flex justify-between items-start">
//           <h3 className="font-semibold text-lg text-gray-900">{job.title}</h3>

//           {job.is_featured && (
//             <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded-full">
//               Featured
//             </span>
//           )}
//         </div>

//         <div className="mt-2 text-sm text-gray-500 flex flex-wrap gap-3">
//           <span>{job.location || "Remote"}</span>
//           {job.work_mode && <span className="capitalize">{job.work_mode}</span>}
//           {job.employment_type && (
//             <span className="capitalize">
//               {job.employment_type.replace("_", " ")}
//             </span>
//           )}
//         </div>

//         <div className="flex flex-wrap gap-3 mt-3 text-xs">
//           {job.experience_min !== null && (
//             <span className="px-3 py-1 bg-gray-100 rounded-full text-gray-500">
//               {job.experience_min}
//               {job.experience_max ? ` - ${job.experience_max}` : "+"} yrs
//             </span>
//           )}

//           {job.salary_min && job.salary_max && (
//             <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full font-medium">
//               ₹{job.salary_min} – {job.salary_max}
//               {job.salary_period === "monthly" ? "/mo" : "/yr"}
//             </span>
//           )}

//           {/* {job.ai_interview_enabled && (
//             <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full">
//               AI Interview
//             </span>
//           )} */}

//           {isClosingSoon && (
//             <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full">
//               Closes Soon
//             </span>
//           )}
//         </div>

//         <p className="text-sm text-gray-600 mt-4 line-clamp-3">
//           {job.description}
//         </p>
//       </div>

//       <div className="flex justify-between items-center pt-4 mt-6 border-t">
//         <span className="text-xs text-gray-400">
//           Posted {dayjs(job.created_at).fromNow()}
//         </span>

//         {isApplied ? (
//           <span className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg">
//             Applied
//           </span>
//         ) : (
//           <button
//             onClick={onApply}
//             disabled={applying}
//             className="px-5 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
//           >
//             {applying ? "Applying..." : "Apply"}
//           </button>
//         )}
//       </div>

//       <button
//         onClick={onView}
//         className="mt-3 text-sm text-blue-600 font-medium hover:underline text-left"
//       >
//         View details
//       </button>
//     </div>
//   );
// };
