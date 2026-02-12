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
  BuildingOffice2Icon,
} from "@heroicons/react/24/outline";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";
import CandidateJobCard from "../../components/jobs/CandidateJobCard";
import Button from "../ui/Button";
import Image from "next/image";

dayjs.extend(relativeTime);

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
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [debouncedLocation, setDebouncedLocation] = useState("");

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

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedLocation(filters.location), 300);
    return () => clearTimeout(t);
  }, [filters.location]);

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
            location,
            description,
            website
          )
        `,
        )
        .eq("status", "open")
        .order("created_at", { ascending: false });

      if (debouncedSearch) query = query.ilike("title", `%${debouncedSearch}%`);
      if (debouncedLocation)
        query = query.ilike("location", `%${debouncedLocation}%`);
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
  }, [
    user,
    debouncedSearch,
    debouncedLocation,
    filters.work_mode,
    filters.employment_type,
    filters.salary_period,
    filters.featured_only,
    filters.min_exp,
  ]);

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
        "/auth/login?role=candidate&redirect=/dashboard/candidate/jobs",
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
    <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isDashboard ? "Recommended Jobs" : "Open Jobs"}
          </h1>
          <p className="text-sm text-gray-500">
            {visibleJobs.length} roles available
          </p>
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

      <div className="bg-white border border-gray-100 rounded-xl p-4 grid gap-3 md:grid-cols-6 text-sm text-gray-600">
        <input
          placeholder="Search role"
          className=" border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />

        <input
          placeholder="Location"
          className="border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
          value={filters.location}
          onChange={(e) => setFilters({ ...filters, location: e.target.value })}
        />

        <select
          className="border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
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
          className="border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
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
          className="border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
          value={filters.salary_period}
          onChange={(e) =>
            setFilters({ ...filters, salary_period: e.target.value })
          }
        >
          <option value="">Salary Period</option>
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>

        <select
          className="border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
          value={filters.application_status}
          onChange={(e) =>
            setFilters({ ...filters, application_status: e.target.value })
          }
        >
          <option value="all">All Jobs</option>
          <option value="not_applied">Not Applied</option>
          <option value="applied">Applied</option>
        </select>

        {/* Featured checkbox */}
        <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg md:col-span-2">
          <input
            type="checkbox"
            checked={filters.featured_only}
            onChange={(e) =>
              setFilters({ ...filters, featured_only: e.target.checked })
            }
            className="accent-[#39b7fb]"
          />
          Featured only
        </label>
      </div>

      {loading && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          <div className="h-44 bg-white border border-gray-100 rounded-xl" />
          <div className="h-44 bg-white border border-gray-100 rounded-xl" />
          <div className="h-44 bg-white border border-gray-100 rounded-xl" />
        </div>
      )}

      {!loading && visibleJobs.length === 0 && (
        <div className="bg-white border border-dashed border-gray-200 rounded-lg py-16 text-center">
          <p className="text-sm text-gray-600">No jobs match your filters</p>
          <p className="mt-1 text-xs text-gray-400">
            Try adjusting filters or clearing search
          </p>
        </div>
      )}

      {/* GRID VIEW */}
      {!loading && view === "grid" && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleJobs.map((job) => (
            <CandidateJobCard
              key={job.id}
              job={job}
              isApplied={appliedJobs.has(job.id)}
              applying={applyingId === job.id}
              onApply={() => setSelectedJob(job)}
            />
          ))}
        </div>
      )}

      {!loading && view === "list" && (
        <div className="bg-white border border-gray-100 rounded-xl overflow-x-auto">
          <table className="min-w-full text-sm">
            {/* TABLE HEAD */}
            <thead className="bg-gray-50 text-gray-500">
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left">Company</th>
                <th className="px-5 py-3 text-left">Role</th>
                <th className="px-5 py-3 text-center">Experience</th>
                <th className="px-5 py-3 text-center">Salary</th>
                <th className="px-5 py-3 text-center">Posted</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody className="divide-y divide-gray-100 text-gray-600">
              {visibleJobs.map((job) => {
                const isApplied = appliedJobs.has(job.id);

                return (
                  <tr
                    key={job.id}
                    className="hover:bg-gray-50 cursor-pointer transition"
                    onClick={() => router.push(`/jobs/${job.id}`)}
                  >
                    {/* COMPANY */}
                    <td
                      className="px-5 py-4 flex items-center gap-3"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/companies/${job.company.id}`);
                      }}
                    >
                      {job.company?.logo_url ? (
                        <Image
                          src={job.company.logo_url}
                          alt={job.company?.name}
                          width={40}
                          height={40}
                          unoptimized
                          className="h-10 w-10 rounded-lg object-contain border border-gray-100 bg-white"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <BuildingOffice2Icon className="h-6 w-6 text-gray-400" />
                        </div>
                      )}

                      <div className="leading-tight">
                        <p className="text-sm font-medium text-gray-900 hover:underline">
                          {job.company?.name || "Company"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {job.company?.location || job.location || "Remote"}
                        </p>
                      </div>
                    </td>

                    {/* ROLE */}
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900 capitalize">
                        {job.title}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {job.work_mode} ·{" "}
                        {job.employment_type?.replace("_", " ")}
                      </p>
                    </td>

                    {/* EXPERIENCE */}
                    <td className="px-5 py-4 text-center">
                      {job.experience_min ?? 0}
                      {job.experience_max ? `–${job.experience_max}` : "+"} yrs
                    </td>

                    {/* SALARY */}
                    <td className="px-5 py-4 text-center text-gray-500 font-medium">
                      {job.salary_min && job.salary_max && (
                        <>
                          ₹
                          {(
                            (job.salary_period === "monthly"
                              ? job.salary_min * 12
                              : job.salary_min) / 100000
                          ).toFixed(1)}
                          {" - "}
                          {(
                            (job.salary_period === "monthly"
                              ? job.salary_max * 12
                              : job.salary_max) / 100000
                          ).toFixed(1)}{" "}
                          LPA
                        </>
                      )}
                    </td>

                    {/* POSTED */}
                    <td className="px-5 py-4 text-center text-gray-500">
                      {dayjs(job.created_at).fromNow()}
                    </td>

                    {/* ACTION */}
                    <td
                      className="px-5 py-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isApplied ? (
                        <span className="inline-flex px-3 py-1 text-xs rounded-lg bg-green-100 text-green-700">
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
