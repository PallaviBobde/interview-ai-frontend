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
  MagnifyingGlassIcon,
  MapPinIcon,
  BriefcaseIcon,
  CurrencyRupeeIcon,
  ClockIcon,
  SparklesIcon,
  FunnelIcon,
  XMarkIcon,
  ChevronDownIcon,
  AdjustmentsHorizontalIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";
import CandidateJobCard from "../../components/jobs/CandidateJobCard";
import Button from "../ui/Button";
import Image from "next/image";
import Link from "next/link";

dayjs.extend(relativeTime);

/* ---------------- VIEW TOGGLE ---------------- */
const ViewToggle = ({ view, onChange }) => {
  return (
    <div className="inline-flex bg-gray-100 rounded-lg p-1">
      <button
        onClick={() => onChange("grid")}
        className={`
          px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all
          ${
            view === "grid"
              ? "bg-white shadow-sm text-gray-900"
              : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
          }
        `}
      >
        <Squares2X2Icon className="w-4 h-4" />
        <span className="hidden sm:inline">Grid</span>
      </button>
      <button
        onClick={() => onChange("list")}
        className={`
          px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all
          ${
            view === "list"
              ? "bg-white shadow-sm text-gray-900"
              : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
          }
        `}
      >
        <Bars3BottomLeftIcon className="w-4 h-4" />
        <span className="hidden sm:inline">List</span>
      </button>
    </div>
  );
};

/* ---------------- FILTER BADGE ---------------- */
const FilterBadge = ({ label, onRemove }) => {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#39b7fb]/10 text-[#39b7fb] rounded-lg">
      {label}
      <button
        onClick={onRemove}
        className="hover:bg-[#39b7fb]/20 rounded-full p-0.5 transition-colors"
      >
        <XMarkIcon className="w-3.5 h-3.5" />
      </button>
    </span>
  );
};

/* ---------------- FILTER SECTION ---------------- */
const FilterSection = ({ title, children }) => {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
        {title}
      </h4>
      {children}
    </div>
  );
};

/* ---------------- SORT SELECTOR ---------------- */
const SortSelector = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const options = [
    { value: "recent", label: "Most Recent" },
    { value: "recommended", label: "Recommended" },
    { value: "salary_high", label: "Highest Salary" },
    { value: "salary_low", label: "Lowest Salary" },
    { value: "deadline", label: "Closing Soon" },
  ];

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
      >
        <span>Sort: {selectedOption.label}</span>
        <ChevronDownIcon
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg z-50 py-1">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  w-full text-left px-4 py-2.5 text-sm transition-colors
                  ${
                    value === option.value
                      ? "bg-[#39b7fb]/10 text-[#39b7fb] font-medium"
                      : "text-gray-700 hover:bg-gray-50"
                  }
                `}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/* ---------------- FILTER DRAWER ---------------- */
const FilterDrawer = ({
  isOpen,
  onClose,
  filters,
  setFilters,
  jobs,
  appliedJobs,
}) => {
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleApply = () => {
    setFilters(localFilters);
    onClose();
  };

  const handleReset = () => {
    const reset = {
      search: "",
      location: "",
      work_mode: "",
      employment_type: "",
      salary_period: "",
      min_exp: "",
      max_exp: "",
      featured_only: false,
      application_status: "all",
      sort_by: "recent",
    };
    setLocalFilters(reset);
    setFilters(reset);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/25 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-xl transform transition-transform">
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                <FunnelIcon className="w-5 h-5 text-[#39b7fb]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Refine your job search
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-8">
              {/* Application Status */}
              <FilterSection title="Application Status">
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "all", label: "All Jobs", count: jobs.length },
                    {
                      value: "not_applied",
                      label: "Not Applied",
                      count: jobs.filter((j) => !appliedJobs.has(j.id)).length,
                    },
                    {
                      value: "applied",
                      label: "Applied",
                      count: jobs.filter((j) => appliedJobs.has(j.id)).length,
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() =>
                        setLocalFilters({
                          ...localFilters,
                          application_status: option.value,
                        })
                      }
                      className={`
                        px-4 py-2 rounded-lg text-sm font-medium transition-all
                        ${
                          localFilters.application_status === option.value
                            ? "bg-[#39b7fb] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }
                      `}
                    >
                      {option.label}
                      <span
                        className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
                          localFilters.application_status === option.value
                            ? "bg-white/20 text-white"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {option.count}
                      </span>
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Work Mode */}
              <FilterSection title="Work Mode">
                <div className="flex flex-wrap gap-2">
                  {["remote", "hybrid", "onsite"].map((mode) => (
                    <button
                      key={mode}
                      onClick={() =>
                        setLocalFilters({
                          ...localFilters,
                          work_mode:
                            localFilters.work_mode === mode ? "" : mode,
                        })
                      }
                      className={`
                        px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all
                        ${
                          localFilters.work_mode === mode
                            ? "bg-[#39b7fb] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }
                      `}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Employment Type */}
              <FilterSection title="Employment Type">
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "full_time", label: "Full Time" },
                    { value: "part_time", label: "Part Time" },
                    { value: "contract", label: "Contract" },
                    { value: "internship", label: "Internship" },
                  ].map((type) => (
                    <button
                      key={type.value}
                      onClick={() =>
                        setLocalFilters({
                          ...localFilters,
                          employment_type:
                            localFilters.employment_type === type.value
                              ? ""
                              : type.value,
                        })
                      }
                      className={`
                        px-4 py-2 rounded-lg text-sm font-medium transition-all
                        ${
                          localFilters.employment_type === type.value
                            ? "bg-[#39b7fb] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }
                      `}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Experience Range */}
              <FilterSection title="Experience (years)">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Min
                    </label>
                    <select
                      value={localFilters.min_exp}
                      onChange={(e) =>
                        setLocalFilters({
                          ...localFilters,
                          min_exp: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-white
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]"
                    >
                      <option value="">Any</option>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y) => (
                        <option key={y} value={y}>
                          {y}+ years
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Max
                    </label>
                    <select
                      value={localFilters.max_exp}
                      onChange={(e) =>
                        setLocalFilters({
                          ...localFilters,
                          max_exp: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-white
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]"
                    >
                      <option value="">Any</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15].map((y) => (
                        <option key={y} value={y}>
                          {y} years
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </FilterSection>

              {/* Salary Period */}
              <FilterSection title="Salary Period">
                <div className="flex gap-2">
                  {[
                    { value: "yearly", label: "Yearly" },
                    { value: "monthly", label: "Monthly" },
                  ].map((period) => (
                    <button
                      key={period.value}
                      onClick={() =>
                        setLocalFilters({
                          ...localFilters,
                          salary_period: period.value,
                        })
                      }
                      className={`
                        flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all
                        ${
                          localFilters.salary_period === period.value
                            ? "bg-[#39b7fb] text-white shadow-sm"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }
                      `}
                    >
                      {period.label}
                    </button>
                  ))}
                </div>
              </FilterSection>

              {/* Featured Only */}
              <FilterSection title="Job Type">
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={localFilters.featured_only}
                    onChange={(e) =>
                      setLocalFilters({
                        ...localFilters,
                        featured_only: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-[#39b7fb] border-gray-300 rounded focus:ring-[#39b7fb]/30"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      Featured jobs only
                    </p>
                    <p className="text-xs text-gray-500">
                      Show premium job postings
                    </p>
                  </div>
                  <SparklesIcon className="w-5 h-5 text-amber-500" />
                </label>
              </FilterSection>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 px-6 py-5 bg-gray-50/80">
            <div className="flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                onClick={handleReset}
                className="flex-1"
              >
                Reset All
              </Button>
              <Button
                onClick={handleApply}
                className="flex-1 bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- EMPTY STATE ---------------- */
const EmptyState = ({ hasFilters, onClearFilters }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl py-16 px-4">
      <div className="flex flex-col items-center max-w-sm mx-auto text-center">
        <div className="p-4 bg-gray-50 rounded-full mb-4">
          <BriefcaseIcon className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {hasFilters ? "No matching jobs" : "No jobs available"}
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          {hasFilters
            ? "Try adjusting your filters or clearing your search criteria"
            : "Check back later for new opportunities"}
        </p>
        {hasFilters && (
          <Button onClick={onClearFilters} variant="outline">
            Clear all filters
          </Button>
        )}
      </div>
    </div>
  );
};

/* ---------------- ACTIVE FILTERS BAR ---------------- */
const ActiveFiltersBar = ({ filters, setFilters, totalResults }) => {
  const activeFilters = [];

  if (filters.search)
    activeFilters.push({ label: `Search: "${filters.search}"`, key: "search" });
  if (filters.location)
    activeFilters.push({
      label: `Location: ${filters.location}`,
      key: "location",
    });
  if (filters.work_mode)
    activeFilters.push({ label: `${filters.work_mode}`, key: "work_mode" });
  if (filters.employment_type)
    activeFilters.push({
      label: filters.employment_type.replace("_", " "),
      key: "employment_type",
    });
  if (filters.min_exp)
    activeFilters.push({
      label: `Min ${filters.min_exp}+ yrs`,
      key: "min_exp",
    });
  if (filters.max_exp)
    activeFilters.push({ label: `Max ${filters.max_exp} yrs`, key: "max_exp" });
  if (filters.salary_period)
    activeFilters.push({
      label:
        filters.salary_period === "yearly" ? "Yearly salary" : "Monthly salary",
      key: "salary_period",
    });
  if (filters.featured_only)
    activeFilters.push({ label: "Featured only", key: "featured_only" });
  if (filters.application_status && filters.application_status !== "all") {
    activeFilters.push({
      label:
        filters.application_status === "applied" ? "Applied" : "Not applied",
      key: "application_status",
    });
  }

  if (activeFilters.length === 0) return null;

  const removeFilter = (key) => {
    setFilters({ ...filters, [key]: "" });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-gray-500">
          {totalResults} {totalResults === 1 ? "job" : "jobs"} found
        </span>
        <div className="w-px h-4 bg-gray-200" />
        <div className="flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <FilterBadge
              key={filter.key}
              label={filter.label}
              onRemove={() => removeFilter(filter.key)}
            />
          ))}
        </div>
        {activeFilters.length > 1 && (
          <button
            onClick={() =>
              setFilters({
                search: "",
                location: "",
                work_mode: "",
                employment_type: "",
                salary_period: "",
                min_exp: "",
                max_exp: "",
                featured_only: false,
                application_status: "all",
                sort_by: filters.sort_by,
              })
            }
            className="text-xs font-medium text-gray-500 hover:text-gray-700 underline-offset-2 hover:underline ml-auto"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
};

/* ---------------- MAIN PAGE ---------------- */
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
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  /* ---------------- FILTER STATE ---------------- */
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    work_mode: "",
    employment_type: "",
    salary_period: "",
    min_exp: "",
    max_exp: "",
    featured_only: false,
    application_status: "all",
    sort_by: "recent", 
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
        .eq("status", "open");

      // Apply filters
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
      if (filters.max_exp) query = query.lte("experience_max", filters.max_exp);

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

  /* ---------------- FILTER & SORT JOBS ---------------- */
  const visibleJobs = useMemo(() => {
    let list = [...jobs];

    // Dashboard filter - hide applied jobs
    if (isDashboard) {
      list = list.filter((job) => !appliedJobs.has(job.id));
    }

    // Application status filter
    if (filters.application_status === "applied") {
      list = list.filter((job) => appliedJobs.has(job.id));
    }
    if (filters.application_status === "not_applied") {
      list = list.filter((job) => !appliedJobs.has(job.id));
    }

    // Apply sorting
    switch (filters.sort_by) {
      case "recent":
        list.sort(
          (a, b) =>
            new Date(b.created_at as string).getTime() -
            new Date(a.created_at as string).getTime(),
        );

        break;
      case "recommended":
        // Simple recommendation: featured + AI interviews first
        list.sort((a, b) => {
          const aScore =
            (a.is_featured ? 2 : 0) + (a.ai_interview_enabled ? 1 : 0);
          const bScore =
            (b.is_featured ? 2 : 0) + (b.ai_interview_enabled ? 1 : 0);
          return bScore - aScore;
        });
        break;
      case "salary_high":
        list.sort((a, b) => {
          const aSalary = a.salary_max || 0;
          const bSalary = b.salary_max || 0;
          return bSalary - aSalary;
        });
        break;
      case "salary_low":
        list.sort((a, b) => {
          const aSalary = a.salary_min || 0;
          const bSalary = b.salary_min || 0;
          return aSalary - bSalary;
        });
        break;
      case "deadline":
        list.sort((a, b) => {
          if (!a.application_deadline) return 1;
          if (!b.application_deadline) return -1;
          list.sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          );
        });
        break;
    }

    return list;
  }, [
    jobs,
    appliedJobs,
    isDashboard,
    filters.application_status,
    filters.sort_by,
  ]);

  /* ---------------- APPLY TO JOB ---------------- */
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

  const handleClearFilters = () => {
    setFilters({
      search: "",
      location: "",
      work_mode: "",
      employment_type: "",
      salary_period: "",
      min_exp: "",
      max_exp: "",
      featured_only: false,
      application_status: "all",
      sort_by: filters.sort_by,
    });
  };

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) =>
      key !== "sort_by" && value !== "" && value !== "all" && Boolean(value),
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isDashboard ? "Recommended Jobs" : "Find Your Next Role"}
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  {isDashboard
                    ? "Personalized job recommendations based on your profile"
                    : `${visibleJobs.length} ${visibleJobs.length === 1 ? "job" : "jobs"} available for you`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Sort Selector */}
            <SortSelector
              value={filters.sort_by}
              onChange={(value) => setFilters({ ...filters, sort_by: value })}
            />

            {/* Filter Button */}
            <button
              onClick={() => setIsFilterDrawerOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <FunnelIcon className="w-4 h-4 text-gray-500" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-[#39b7fb] text-white text-xs rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* View Toggle */}
            <ViewToggle view={view} onChange={setView} />
          </div>
        </div>

        {/* Search Bar - Mobile/Desktop */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              <input
                placeholder="Search by job title or keyword"
                className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-lg
                  focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                  transition-shadow"
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
              />
            </div>
            <div className="flex-1 relative">
              <MapPinIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              <input
                placeholder="Location"
                className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-lg
                  focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                  transition-shadow"
                value={filters.location}
                onChange={(e) =>
                  setFilters({ ...filters, location: e.target.value })
                }
              />
            </div>
          </div>
        </div>

        {/* Active Filters Bar */}
        <ActiveFiltersBar
          filters={filters}
          setFilters={setFilters}
          totalResults={visibleJobs.length}
        />

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-[#39b7fb] rounded-full animate-spin" />
          </div>
        )}

        {/* Empty State */}
        {!loading && visibleJobs.length === 0 && (
          <EmptyState
            hasFilters={activeFilterCount > 0}
            onClearFilters={handleClearFilters}
          />
        )}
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
        {!loading && !loading && view === "grid" && visibleJobs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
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

        {!loading && /* LIST VIEW */}
        {!loading && view === "list" && visibleJobs.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Position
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
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleJobs.map((job) => {
                    const isApplied = appliedJobs.has(job.id);
                    const isClosingSoon =
                      job.application_deadline &&
                      dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

                    return (
                      <tr
                        key={job.id}
                        className="hover:bg-gray-50 transition-colors group cursor-pointer"
                        onClick={() => router.push(`/jobs/${job.id}`)}
                      >
                        {/* Company */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-shrink-0">
                              {job.company?.logo_url ? (
                                <div className="relative h-10 w-10 rounded-lg border border-gray-200 bg-white overflow-hidden">
                                  <Image
                                    src={job.company.logo_url}
                                    alt={job.company.name}
                                    fill
                                    unoptimized
                                    className="object-contain p-1.5"
                                  />
                                </div>
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
                                  <BuildingOffice2Icon className="h-5 w-5 text-gray-400" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 group-hover:text-[#39b7fb] transition-colors">
                                {job.company?.name || "Company"}
                              </p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {job.company?.location ||
                                  job.location ||
                                  "Remote"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Position */}
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900 capitalize">
                              {job.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500 capitalize">
                                {job.work_mode?.replace("_", " ")}
                              </span>
                              <span className="w-1 h-1 bg-gray-300 rounded-full" />
                              <span className="text-xs text-gray-500 capitalize">
                                {job.employment_type?.replace("_", " ")}
                              </span>
                              {job.is_featured && (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-medium bg-amber-50 text-amber-700 rounded-full">
                                  <SparklesIcon className="w-3 h-3" />
                                  Featured
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Experience */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <BriefcaseIcon className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-700">
                              {job.experience_min ?? 0}
                              {job.experience_max
                                ? `–${job.experience_max}`
                                : "+"}{" "}
                              yrs
                            </span>
                          </div>
                        </td>

                        {/* Salary */}
                        <td className="px-6 py-4">
                          {job.salary_min && job.salary_max ? (
                            <div className="flex items-center gap-1.5">
                              <CurrencyRupeeIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-sm font-medium text-gray-900">
                                {(
                                  (job.salary_period === "monthly"
                                    ? job.salary_min * 12
                                    : job.salary_min) / 100000
                                ).toFixed(1)}{" "}
                                -{" "}
                                {(
                                  (job.salary_period === "monthly"
                                    ? job.salary_max * 12
                                    : job.salary_max) / 100000
                                ).toFixed(1)}{" "}
                                LPA
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">
                              Not disclosed
                            </span>
                          )}
                        </td>

                        {/* Posted */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <ClockIcon className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">
                              {dayjs(job.created_at).fromNow()}
                            </span>
                          </div>
                          {isClosingSoon && (
                            <p className="text-xs text-amber-600 mt-1">
                              Closing soon
                            </p>
                          )}
                        </td>

                        {/* Action */}
                        <td className="px-6 py-4 text-right">
                          {isApplied ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 rounded-lg">
                              <CheckCircleIcon className="w-4 h-4" />
                              Applied
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedJob(job);
                              }}
                              rightIcon={<ArrowRightIcon className="w-4 h-4" />}
                              className="bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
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
          </div>
        )}

        {/* Job Details Modal */}
        <JobDetailsModal
          open={!!selectedJob}
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onApply={(answers) => applyToJob(selectedJob.id, answers)}
          isApplied={selectedJob && appliedJobs.has(selectedJob.id)}
          applying={applyingId === selectedJob?.id}
        />

        {/* Filter Drawer */}
        <FilterDrawer
          isOpen={isFilterDrawerOpen}
          onClose={() => setIsFilterDrawerOpen(false)}
          filters={filters}
          setFilters={setFilters}
          jobs={jobs}
          appliedJobs={appliedJobs}
        />
      </div>
    </div>
  );
}
