"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";
import JobDetailsModal from "../../../components/jobs/JobDetailsModal";
import Button from "../../../components/ui/Button";
import {
  BriefcaseIcon,
  MapPinIcon,
  ClockIcon,
  BuildingOffice2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  FunnelIcon,
  CalendarIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Link from "next/link";

dayjs.extend(relativeTime);

/* ---------------- STATUS BADGE ---------------- */
const STATUS_CONFIG = {
  applied: {
    label: "Applied",
    color: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
    icon: ClockIcon,
  },
  shortlisted: {
    label: "Shortlisted",
    color: "bg-amber-50 text-amber-700 border-amber-200",
    icon: CheckCircleIcon,
  },
  rejected: {
    label: "Rejected",
    color: "bg-rose-50 text-rose-700 border-rose-200",
    icon: XCircleIcon,
  },
  hired: {
    label: "Hired",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircleSolid,
  },
};

const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || {
    label: status,
    color: "bg-gray-50 text-gray-700 border-gray-200",
    icon: ClockIcon,
  };
  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium
        rounded-md border whitespace-nowrap
        ${config.color}
      `}
    >
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
};

/* ---------------- FILTER BUTTON ---------------- */
const FilterButton = ({ label, active, count, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`
        inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
        transition-all whitespace-nowrap
        ${
          active
            ? "bg-[#39b7fb] text-white shadow-sm"
            : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
        }
      `}
    >
      {label}
      {count !== undefined && (
        <span
          className={`
          px-1.5 py-0.5 rounded-full text-xs
          ${active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"}
        `}
        >
          {count}
        </span>
      )}
    </button>
  );
};

/* ---------------- ANSWER BUBBLE ---------------- */
const AnswerBubble = ({ question, answer, index }) => {
  return (
    <div className="space-y-3">
      {/* Question */}
      <div className="flex justify-start">
        <div className="max-w-[80%] rounded-2xl bg-gray-100 px-5 py-3.5 text-sm text-gray-800">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-semibold text-gray-500">
              Question {index + 1}
            </span>
          </div>
          <p className="text-gray-900">{question}</p>
        </div>
      </div>

      {/* Answer */}
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl bg-[#39b7fb] px-5 py-3.5 text-sm text-white">
          <div className="flex items-center justify-end gap-2 mb-1.5">
            <span className="text-xs font-semibold text-white/80">
              Your answer
            </span>
          </div>
          <p className="whitespace-pre-line text-white/95">
            {answer || "No answer provided"}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ---------------- EMPTY STATE ---------------- */
const EmptyState = () => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl py-16 px-4">
      <div className="flex flex-col items-center max-w-sm mx-auto text-center">
        <div className="p-4 bg-gray-50 rounded-full mb-4">
          <BriefcaseIcon className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No applications yet
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Start applying to jobs and track your applications here
        </p>
        <Button
          href="/jobs"
          leftIcon={<BriefcaseIcon className="w-4 h-4" />}
          className="bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
        >
          Browse Open Jobs
        </Button>
      </div>
    </div>
  );
};

/* ---------------- STATS CARD ---------------- */
const StatCard = ({ icon: Icon, label, value, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    gray: "bg-gray-50 text-gray-700 border-gray-200",
  };

  return (
    <div
      className={`
      bg-white border rounded-xl p-5
      transition-all duration-200 hover:shadow-md
      ${colorClasses[color]}
    `}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-white shadow-sm border border-gray-100">
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

/* ---------------- MAIN PAGE ---------------- */
export default function CandidateApplicationsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("all");
  const [fetching, setFetching] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [expandedAppId, setExpandedAppId] = useState(null);

  /* ---------- AUTH GUARD ---------- */
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/applications",
      );
    }
  }, [user, authLoading, router]);

  /* ---------- LOAD APPLICATIONS ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setFetching(true);

      const { data } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          screening_answers,
          job_posting (
            id,
            title,
            location,
            employment_type,
            work_mode,
            experience_min,
            experience_max,
            salary_min,
            salary_max,
            salary_period,
            salary_currency,
            created_at,
            screening_questions,
            ai_interview_enabled,
            company:companies (
              id,
              name,
              logo_url,
              location
            )
          )
        `,
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      setApplications(data || []);
      setFetching(false);
    };

    load();
  }, [user]);

  /* ---------- FILTER ---------- */
  const filtered = useMemo(() => {
    return status === "all"
      ? applications
      : applications.filter((a) => a.application_status === status);
  }, [applications, status]);

  /* ---------- STATS ---------- */
  const stats = useMemo(() => {
    return {
      total: applications.length,
      applied: applications.filter((a) => a.application_status === "applied")
        .length,
      shortlisted: applications.filter(
        (a) => a.application_status === "shortlisted",
      ).length,
      rejected: applications.filter((a) => a.application_status === "rejected")
        .length,
      hired: applications.filter((a) => a.application_status === "hired")
        .length,
    };
  }, [applications]);

  const toggleExpand = (appId) => {
    setExpandedAppId(expandedAppId === appId ? null : appId);
  };

  const handleViewJob = (app) => {
    setSelectedJob({
      ...app.job_posting,
      screening_answers: app.screening_answers,
    });
  };

  const formatSalary = (job) => {
    if (!job.salary_min || !job.salary_max) return "—";

    if (job.salary_currency === "INR") {
      const minLPA =
        job.salary_period === "monthly"
          ? (job.salary_min * 12) / 100000
          : job.salary_min / 100000;
      const maxLPA =
        job.salary_period === "monthly"
          ? (job.salary_max * 12) / 100000
          : job.salary_max / 100000;
      return `₹${minLPA.toFixed(1)}–${maxLPA.toFixed(1)}L`;
    }
    return `${job.salary_currency} ${job.salary_min}–${job.salary_max}`;
  };

  if (authLoading || fetching) {
    return <Loader fullScreen text="Loading your applications..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              {/* <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                <BriefcaseIcon className="w-6 h-6 text-[#39b7fb]" />
              </div> */}
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  My Applications
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Track and manage your job applications
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* STATS CARDS */}
        {/* <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <StatCard 
            icon={BriefcaseIcon} 
            label="Total" 
            value={stats.total} 
            color="blue"
          />
          <StatCard 
            icon={ClockIcon} 
            label="Applied" 
            value={stats.applied} 
            color="gray"
          />
          <StatCard 
            icon={CheckCircleIcon} 
            label="Shortlisted" 
            value={stats.shortlisted} 
            color="amber"
          />
          <StatCard 
            icon={XCircleIcon} 
            label="Rejected" 
            value={stats.rejected} 
            color="rose"
          />
          <StatCard 
            icon={CheckCircleSolid} 
            label="Hired" 
            value={stats.hired} 
            color="emerald"
          />
        </div> */}

        {/* FILTERS */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-4 overflow-x-auto pb-1 scrollbar-hide">
            {/* <div className="flex items-center gap-2 text-sm text-gray-500">
              <FunnelIcon className="w-4 h-4" />
              <span>Filter:</span>
            </div> */}
            <FilterButton
              label="All"
              active={status === "all"}
              count={stats.total}
              onClick={() => setStatus("all")}
            />
            <FilterButton
              label="Applied"
              active={status === "applied"}
              count={stats.applied}
              onClick={() => setStatus("applied")}
            />
            <FilterButton
              label="Shortlisted"
              active={status === "shortlisted"}
              count={stats.shortlisted}
              onClick={() => setStatus("shortlisted")}
            />
            <FilterButton
              label="Rejected"
              active={status === "rejected"}
              count={stats.rejected}
              onClick={() => setStatus("rejected")}
            />
            <FilterButton
              label="Hired"
              active={status === "hired"}
              count={stats.hired}
              onClick={() => setStatus("hired")}
            />
          </div>
        </div>

        {/* APPLICATIONS TABLE */}
        {filtered.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Job Title & Company
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Salary
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Applied
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((app) => {
                    const job = app.job_posting;
                    const hasScreeningAnswers =
                      app.screening_answers?.length > 0;
                    const isExpanded = expandedAppId === app.id;

                    return (
                      <Fragment key={app.id}>
                        {/* Main Row */}
                        <tr className="hover:bg-gray-50 transition-colors group">
                          {/* Job Title & Company */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-shrink-0">
                                {job.company?.logo_url ? (
                                  <div className="h-10 w-10 rounded-lg border border-gray-200 bg-white overflow-hidden">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={job.company.logo_url}
                                      alt={job.company.name}
                                      className="h-full w-full object-contain p-1.5"
                                    />
                                  </div>
                                ) : (
                                  <div className="h-10 w-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
                                    <BuildingOffice2Icon className="h-5 w-5 text-gray-400" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 group-hover:text-[#39b7fb] transition-colors capitalize">
                                  {job.title}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {job.company?.name || "Company"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Location */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              {/* <MapPinIcon className="w-4 h-4 text-gray-400 flex-shrink-0" /> */}
                              <span>{job.location || "Remote"}</span>
                            </div>
                          </td>

                          {/* Employment Type */}
                          <td className="px-6 py-4">
                            <span className="text-sm text-gray-600 capitalize">
                              {job.employment_type?.replace("_", " ") ||
                                "Full time"}
                            </span>
                          </td>

                          {/* Salary */}
                          <td className="px-6 py-4 ">
                            <span className="text-sm font-medium text-gray-900">
                              {formatSalary(job)}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4">
                            <StatusBadge status={app.application_status} />
                          </td>

                          {/* Applied Date */}
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                {/* <CalendarIcon className="w-4 h-4 text-gray-400" /> */}
                                <span>
                                  {dayjs(app.applied_at).format("MMM D, YYYY")}
                                </span>
                              </div>
                              <span className="text-xs text-gray-400 mt-0.5">
                                {dayjs(app.applied_at).fromNow()}
                              </span>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {hasScreeningAnswers && (
                                <button
                                  onClick={() => toggleExpand(app.id)}
                                  className="p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-white transition-colors"
                                  aria-label={
                                    isExpanded ? "Hide answers" : "View answers"
                                  }
                                  title={
                                    isExpanded ? "Hide answers" : "View answers"
                                  }
                                >
                                  {isExpanded ? (
                                    <ChevronUpIcon className="w-5 h-5" />
                                  ) : (
                                    <ChevronDownIcon className="w-5 h-5" />
                                  )}
                                </button>
                              )}
                              <Link
                                href={`/jobs/${job.id}`}
                                target="_blank"
                                className="p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-white transition-colors"
                                aria-label="View job details"
                                title="View job details"
                              >
                                <EyeIcon className="w-5 h-5" />
                              </Link>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Answers Row */}
                        {isExpanded && hasScreeningAnswers && (
                          <tr className="bg-gray-50/80">
                            <td colSpan={7} className="px-6 py-6">
                              <div className="max-w-4xl mx-auto">
                                <div className="flex items-center gap-2 mb-5">
                                  {/* <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                                    <DocumentTextIcon className="w-5 h-5 text-[#39b7fb]" />
                                  </div> */}
                                  <h4 className="text-base font-semibold text-gray-900">
                                    Your Screening Answers
                                  </h4>
                                  <span className="text-xs text-gray-500 ml-2">
                                    {app.screening_answers.length}{" "}
                                    {app.screening_answers.length === 1
                                      ? "question"
                                      : "questions"}
                                  </span>
                                </div>
                                <div className="space-y-6">
                                  {app.screening_answers.map((item, index) => (
                                    <AnswerBubble
                                      key={index}
                                      question={item.question}
                                      answer={item.answer}
                                      index={index}
                                    />
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Showing {filtered.length} of {applications.length}{" "}
                  applications
                </p>
                {filtered.length > 0 && (
                  <p className="text-xs text-gray-400">
                    Last updated {dayjs().format("MMM D, YYYY")}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* JOB MODAL */}
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        viewOnly
        onApply={() => {}}
      />
    </div>
  );
}
