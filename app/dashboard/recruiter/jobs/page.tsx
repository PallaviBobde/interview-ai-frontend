"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  PlusIcon,
  Squares2X2Icon,
  Bars3BottomLeftIcon,
  BriefcaseIcon,
  SparklesIcon,
  ChevronRightIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import EditJobModal from "../../../components/dashboard/EditJobModal";
import RecruiterJobCard from "../../../components/jobs/RecruiterJobCard";
import Button from "../../../components/ui/Button";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

/* ---------- Status Badge Component ---------- */
const StatusBadge = ({ status }) => {
  const statusConfig = {
    open: { label: "Active", color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
    draft: { label: "Draft", color: "bg-slate-50 text-slate-600 border-slate-100" },
    closed: { label: "Closed", color: "bg-rose-50 text-rose-600 border-rose-100" },
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-md border
        ${config.color}
      `}
    >
      {config.label}
    </span>
  );
};

/* ---------- View Toggle ---------- */
const ViewToggle = ({ view, onChange }) => {
  const views = [
    { id: "grid", label: "Grid", icon: Squares2X2Icon },
    { id: "list", label: "List", icon: Bars3BottomLeftIcon },
  ];

  return (
    <div className="inline-flex bg-gray-100 rounded-xl p-1">
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`
            px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all
            ${
              view === id
                ? "bg-white shadow-sm text-gray-900"
                : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
            }
          `}
        >
          <Icon className="w-4 h-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
};

/* ---------- Filter Button ---------- */
const FilterButton = ({ label, count, active, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all
      flex items-center gap-2 whitespace-nowrap
      ${
        active
          ? "bg-[#39b7fb]/10 text-[#39b7fb] shadow-sm border border-[#39b7fb]/20"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent"
      }
    `}
  >
    {label}
    {count !== undefined && (
      <span
        className={`
          px-1.5 py-0.5 rounded-full text-xs
          ${active ? "bg-[#39b7fb]/20 text-[#39b7fb]" : "bg-gray-200 text-gray-600"}
        `}
      >
        {count}
      </span>
    )}
  </button>
);

/* ---------- Stat Card ---------- */
const StatCard = ({ icon: Icon, label, value, trend, color = "gray" }) => {
  const colorClasses = {
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    slate: "bg-slate-50 text-slate-600 border-slate-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    gray: "bg-gray-50 text-gray-600 border-gray-100",
    blue: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
  };

  return (
    <div
      className={`
        flex items-center gap-3 p-3 rounded-xl border
        ${colorClasses[color] || colorClasses.gray}
      `}
    >
      <div className="p-2 rounded-lg bg-white/50 backdrop-blur-sm">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs font-medium opacity-75">{label}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-xl font-semibold">{value}</p>
          {trend !== undefined && (
            <span className="text-xs font-medium">
              {trend > 0 ? "+" : ""}
              {trend}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------- List View Row ---------- */
const ListViewRow = ({ job, onEdit, onRowClick }) => {
  const hasAIInterview = job.ai_interview_enabled;
  const daysSincePosted = dayjs(job.created_at).fromNow();

  return (
    <tr
      className="group hover:bg-gray-50 transition-all cursor-pointer border-b border-gray-100 last:border-0"
      onClick={() => onRowClick(job.id)}
    >
      <td className="px-6 py-4">
        <div className="flex items-start gap-3">
          {/* <div className="flex-shrink-0 p-2 rounded-lg bg-gray-50 group-hover:bg-white transition-colors">
            <BriefcaseIcon className="w-5 h-5 text-gray-400 group-hover:text-[#39b7fb]" />
          </div> */}
          <div>
            <Link
              href={`/dashboard/recruiter/jobs/${job.id}`}
              className="font-medium text-gray-900 hover:text-[#39b7fb] transition-colors line-clamp-1"
              onClick={(e) => e.stopPropagation()}
            >
              {job.title}
            </Link>
            <div className="flex items-center gap-2 mt-1">
              <StatusBadge status={job.status} />
              {hasAIInterview && (
                <span className="inline-flex items-center gap-1 text-xs text-[#39b7fb] bg-[#39b7fb]/10 px-2 py-1 rounded-md">
                  <SparklesIcon className="w-3 h-3" />
                  AI Interview
                </span>
              )}
            </div>
          </div>
        </div>
      </td>

      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          {/* <MapPinIcon className="w-4 h-4 text-gray-400 flex-shrink-0" /> */}
          <span className="line-clamp-1">{job.location || "Remote"}</span>
        </div>
      </td>

      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          {/* <AcademicCapIcon className="w-4 h-4 text-gray-400 flex-shrink-0" /> */}
          <span>
            {job.experience_min ?? 0}
            {job.experience_max ? `–${job.experience_max}` : "+"} yrs
          </span>
        </div>
      </td>

      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5 text-sm">
          {/* <CurrencyRupeeIcon className="w-4 h-4 text-gray-400 flex-shrink-0" /> */}
          {job.salary_min ? (
            <span className="font-medium text-[#39b7fb]">
              ₹{job.salary_min / 100000}–{job.salary_max / 100000}L
            </span>
          ) : (
            <span className="text-gray-400">—</span>
          )}
        </div>
      </td>

      <td className="px-6 py-4">
        <div className="flex items-center gap-1.5 text-sm text-gray-500">
          {/* <ClockIcon className="w-4 h-4" /> */}
          <span>{daysSincePosted}</span>
        </div>
      </td>

      <td className="px-6 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(job);
            }}
            className="p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-white transition-colors"
            aria-label="Edit job"
          >
            <PencilIcon className="w-4 h-4 ml-1" />
          </button>
          <ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-[#39b7fb] transition-colors" />
        </div>
      </td>
    </tr>
  );
};

export default function RecruiterJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [editingJob, setEditingJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  /* ---------- Load Jobs ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("job_posting")
        .select(
          `
          *,
          job_interview (
            id,
            interview_attempt ( id )
          )
        `
        )
        .eq("created_by_recruiter_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        return;
      }

      const normalizedJobs = (data || []).map((job) => {
        const interview = job.job_interview?.[0];
        return {
          ...job,
          interviewId: interview?.id ?? null,
          interviewCount: interview?.interview_attempt?.length ?? 0,
        };
      });

      setJobs(normalizedJobs);
      setIsLoading(false);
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
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    if (filter === "all") return jobs;
    return jobs.filter((j) => j.status === filter);
  }, [jobs, filter]);

  const saveJob = async (updated, jobId) => {
    await supabase.from("job_posting").update(updated).eq("id", jobId);
    setJobs(jobs.map((j) => (j.id === updated.id ? updated : j)));
  };

  const handleRowClick = (jobId) => {
    router.push(`/dashboard/recruiter/jobs/${jobId}`);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-4 py-8">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-[#39b7fb] rounded-full animate-spin" />
          <p className="mt-4 text-sm text-gray-500">Loading your jobs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-4 py-6 space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900 tracking-tight">
            Job Postings
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage all your openings in one place
          </p>
        </div>

        <Button
          href="/dashboard/recruiter/jobs/new"
          leftIcon={<PlusIcon className="w-5 h-5" />}
          className="shadow-sm bg-[#39b7fb] hover:bg-[#39b7fb]/90 text-white border-0"
        >
          Create new job
        </Button>
      </div>

      {/* FILTERS + VIEW TOGGLE */}
      <div className="bg-white border border-gray-200 rounded-xl p-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
          <FilterButton
            label="All jobs"
            count={stats.total}
            active={filter === "all"}
            onClick={() => setFilter("all")}
          />
          <FilterButton
            label="Active"
            count={stats.open}
            active={filter === "open"}
            onClick={() => setFilter("open")}
          />
          <FilterButton
            label="Drafts"
            count={stats.draft}
            active={filter === "draft"}
            onClick={() => setFilter("draft")}
          />
          <FilterButton
            label="Closed"
            count={stats.closed}
            active={filter === "closed"}
            onClick={() => setFilter("closed")}
          />
        </div>

        <ViewToggle view={view} onChange={setView} />
      </div>

      {/* EMPTY STATE */}
      {filteredJobs.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <div className="flex flex-col items-center max-w-sm mx-auto">
            <div className="p-3 bg-gray-50 rounded-full mb-4">
              <BriefcaseIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {jobs.length === 0 ? "No jobs created yet" : "No jobs in this category"}
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              {jobs.length === 0
                ? "Get started by creating your first job posting"
                : "Try adjusting your filter to see more jobs"}
            </p>
            {jobs.length === 0 && (
              <Button
                href="/dashboard/recruiter/jobs/new"
                leftIcon={<PlusIcon className="w-5 h-5" />}
                className="bg-[#39b7fb] hover:bg-[#39b7fb]/90 text-white"
              >
                Create your first job
              </Button>
            )}
          </div>
        </div>
      )}

      {/* JOBS GRID VIEW */}
      {view === "grid" && filteredJobs.length > 0 && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJobs.map((job) => (
            <RecruiterJobCard
              key={job.id}
              job={job}
              onEdit={() => setEditingJob(job)}
            />
          ))}
        </div>
      )}

      {/* JOBS LIST VIEW */}
      {view === "list" && filteredJobs.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Job Title
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Experience
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Salary
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Posted
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredJobs.map((job) => (
                  <ListViewRow
                    key={job.id}
                    job={job}
                    onEdit={setEditingJob}
                    onRowClick={handleRowClick}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingJob && (
        <EditJobModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSave={saveJob}
        />
      )}
    </div>
  );
}