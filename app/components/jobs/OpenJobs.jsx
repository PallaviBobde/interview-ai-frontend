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
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../components/common/Loader";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";
import CandidateJobCard from "../../components/jobs/CandidateJobCard";
import Button from "../ui/Button";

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
    application_status: "all", // 👈 NEW: all | applied | not_applied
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
          screening_questions,
          company:companies (
            id,
            name,
            logo_url,
            location
          )
        `
        )
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (filters.search) query = query.ilike("title", `%${filters.search}%`);
      if (filters.location)
        query = query.ilike("location", `%${filters.location}%`);
      if (filters.work_mode) query = query.eq("work_mode", filters.work_mode);
      if (filters.employment_type)
        query = query.eq("employment_type", filters.employment_type);
      if (filters.salary_period)
        query = query.eq("salary_period", filters.salary_period);
      if (filters.featured_only) query = query.eq("is_featured", true);
      if (filters.min_exp) query = query.gte("experience_min", filters.min_exp);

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
  // const visibleJobs = useMemo(() => {
  //   if (!isDashboard) return jobs;
  //   return jobs.filter((job) => !appliedJobs.has(job.id));
  // }, [jobs, appliedJobs, isDashboard]);

  const visibleJobs = useMemo(() => {
    let list = jobs;

    // dashboard filter (existing)
    if (isDashboard) {
      list = list.filter((job) => !appliedJobs.has(job.id));
    }

    // applied / not applied filter (NEW)
    if (filters.application_status === "applied") {
      list = list.filter((job) => appliedJobs.has(job.id));
    }

    if (filters.application_status === "not_applied") {
      list = list.filter((job) => !appliedJobs.has(job.id));
    }

    return list;
  }, [jobs, appliedJobs, isDashboard, filters.application_status]);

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
      screening_answers: screeningPayload,
    });

    if (!error) {
      setAppliedJobs((prev) => new Set([...prev, jobId]));
      setSelectedJob(null);
    }

    setApplyingId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-8">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {isDashboard ? "Recommended Jobs" : "Open Jobs"}
          </h1>
          <p className="text-sm text-gray-500">
            {visibleJobs.length} roles available
          </p>
        </div>

        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setView("grid")}
            className={`p-2 rounded-md ${
              view === "grid" ? "bg-white shadow-sm" : "hover:bg-gray-200"
            }`}
          >
            <Squares2X2Icon className="w-5 h-5 text-gray-500" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-2 rounded-md ${
              view === "list" ? "bg-white shadow-sm" : "hover:bg-gray-200"
            }`}
          >
            <Bars3BottomLeftIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 grid md:grid-cols-6 gap-4 text-gray-500">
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

        <select
          className="border border-gray-200 p-2 rounded-lg"
          value={filters.application_status}
          onChange={(e) =>
            setFilters({ ...filters, application_status: e.target.value })
          }
        >
          <option value="all">All Jobs</option>
          <option value="not_applied">Not Applied</option>
          <option value="applied">Applied</option>
        </select>
      </div>

      {loading && <Loader fullScreen role="candidate" text="Loading jobs..." />}

      {/* GRID VIEW */}
      {view === "grid" && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleJobs.map((job) => (
            <CandidateJobCard
              key={job.id}
              job={job}
              company={job.company}
              isApplied={appliedJobs.has(job.id)}
              applying={applyingId === job.id}
              onApply={() => setSelectedJob(job)}
              // onView={() => setSelectedJob(job)}
              onView={() => router.push(`/jobs/${job.id}`)}
            />
          ))}
        </div>
      )}

      {/* TABLE LIST VIEW */}
      {view === "list" && (
        <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr className="border-b border-gray-200">
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Company
                </th>
                <th className="px-4 py-3 text-left border-r border-gray-200">
                  Role
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Experience
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Salary
                </th>
                <th className="px-4 py-3 text-center border-r border-gray-200">
                  Posted
                </th>
                <th className="px-4 py-3 text-right border-r border-gray-200">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-gray-500">
              {visibleJobs.map((job) => {
                const isApplied = appliedJobs.has(job.id);

                return (
                  <tr
                    key={job.id}
                    className="hover:bg-gray-50 cursor-pointer"
                    // onClick={() => setSelectedJob(job)}
                    onClick={() => router.push(`/jobs/${job.id}`)} // ✅ OPEN JOB PAGE
                  >
                    {/* COMPANY */}
                    <td
                      className="px-4 py-3 flex items-center gap-3 border-r border-gray-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/companies/${job.company.id}`);
                      }}
                    >
                      {job.company?.logo_url ? (
                        <img
                          src={job.company.logo_url}
                          className="h-8 w-8 rounded-md border border-gray-200 bg-white"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-md bg-gray-100 flex items-center justify-center font-semibold">
                          {job.company?.name?.[0] || "C"}
                        </div>
                      )}
                      <span>{job.company?.name}</span>
                    </td>

                    {/* ROLE */}
                    <td className="px-4 py-3 border-r border-gray-100">
                      <p className="font-medium text-gray-900">{job.title}</p>
                      <p className="text-xs text-gray-500">
                        {job.work_mode} ·{" "}
                        {job.employment_type?.replace("_", " ")}
                      </p>
                    </td>

                    {/* EXPERIENCE */}
                    <td className="px-4 py-3 text-center border-r border-gray-100">
                      {job.experience_min ?? 0}
                      {job.experience_max ? `–${job.experience_max}` : "+"} yrs
                    </td>

                    {/* SALARY */}
                    <td className="px-4 py-3 text-center text-indigo-600 border-r border-gray-100">
                      {job.salary_min
                        ? `₹${job.salary_min}–${job.salary_max}${
                            job.salary_period === "monthly" ? "/mo" : "/yr"
                          }`
                        : "—"}
                    </td>

                    {/* POSTED */}
                    <td className="px-4 py-3 text-center border-r border-gray-100">
                      {dayjs(job.created_at).fromNow()}
                    </td>

                    {/* ACTION */}
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isApplied ? (
                        <span className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg">
                          Applied
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => setSelectedJob(job)}
                          rightIcon={<ArrowRightIcon className="w-4 h-4" />}
                        >
                          Apply
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApply={(answers) => applyToJob(selectedJob.id, answers)}
        isApplied={selectedJob && appliedJobs.has(selectedJob.id)}
        applying={applyingId === selectedJob?.id}
      />
    </div>
  );
}
