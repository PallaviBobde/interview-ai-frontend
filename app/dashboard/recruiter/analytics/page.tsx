"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  BriefcaseIcon,
  UsersIcon,
  SparklesIcon,
  DocumentCheckIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ChevronDownIcon,
  CalendarIcon,
  InformationCircleIcon,
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChartBarIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Button from "../../../components/ui/Button";

/* ---------------- CONSTANTS ---------------- */
const JOB_STATUS_COLORS = {
  open: "#22c55e",
  draft: "#f59e0b",
  closed: "#ef4444",
};

const OUTCOME_COLORS = {
  "strong hire": "#16a34a",
  hire: "#2563eb",
  maybe: "#f59e0b",
  reject: "#dc2626",
};

const STATUS_CONFIG = {
  open: {
    label: "Active",
    color: "bg-emerald-50 text-emerald-700 border-emerald-100",
    icon: CheckCircleIcon,
  },
  draft: {
    label: "Draft",
    color: "bg-amber-50 text-amber-700 border-amber-100",
    icon: ClockIcon,
  },
  closed: {
    label: "Closed",
    color: "bg-rose-50 text-rose-700 border-rose-100",
    icon: XCircleIcon,
  },
};

/* ---------------- METRIC CARD ---------------- */
const MetricCard = ({ title, value, change, icon: Icon, trend, subtitle }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && (
            <span className="text-xs text-gray-500">{subtitle}</span>
          )}
        </div>
        {change && <p className="text-xs text-gray-500 mt-2">{change}</p>}
      </div>
      <div className="flex items-start justify-end mb-2">
        {trend !== undefined && (
          <span
            className={`text-xs font-medium px-2 py-1 rounded-full ${
              trend >= 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {trend > 0 ? "+" : ""}
            {trend}%
          </span>
        )}
      </div>
    </div>
  );
};

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border ${config.color}`}
    >
      <config.icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
};

/* ---------------- SECTION HEADER ---------------- */
const SectionHeader = ({ title, subtitle, action }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
          <ChartBarIcon className="w-5 h-5 text-[#39b7fb]" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

/* ---------------- CHART WRAPPER ---------------- */
const BarChartWrapper = ({ children, title, subtitle }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {(title || subtitle) && (
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-6">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
const PieChartWrapper = ({ children, title, subtitle }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {(title || subtitle) && (
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-6">
        <div className="h-72">
          {/* <ResponsiveContainer width="100%" height="100%"> */}
          {children}
          {/* </ResponsiveContainer> */}
        </div>
      </div>
    </div>
  );
};

/* ---------------- INSIGHT CARD ---------------- */
const InsightCard = ({
  icon: Icon,
  title,
  value,
  description,
  color = "blue",
}) => {
  const colorClasses = {
    blue: "bg-[#39b7fb]/10 text-[#39b7fb] border-[#39b7fb]/20",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
  };

  return (
    <div className={`p-5 rounded-xl border ${colorClasses[color]}`}>
      <div className="flex items-start gap-4">
        <div className="p-2.5 rounded-lg bg-white shadow-sm">
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mb-1">{value}</p>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
      </div>
    </div>
  );
};

/* ---------------- EMPTY STATE ---------------- */
const EmptyState = () => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
      <div className="flex flex-col items-center max-w-sm mx-auto">
        <div className="p-4 bg-gray-50 rounded-full mb-4">
          <ChartBarIcon className="w-10 h-10 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No analytics data yet
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Publish your first job posting and start receiving applications to see
          insights and metrics here.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            href="/dashboard/recruiter/jobs/new"
            leftIcon={<BriefcaseIcon className="w-4 h-4" />}
            className="bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
          >
            Create Job Posting
          </Button>
          <Button
            href="/dashboard/recruiter/credits"
            variant="outline"
            leftIcon={<SparklesIcon className="w-4 h-4" />}
          >
            Buy Credits
          </Button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- SKELETON LOADER ---------------- */
const AnalyticsSkeleton = () => {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-gray-200 rounded-lg" />
          <div className="h-5 w-64 bg-gray-200 rounded-lg" />
        </div>
        <div className="h-10 w-32 bg-gray-200 rounded-xl" />
      </div>

      {/* Metrics Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white border border-gray-200 rounded-xl p-6"
          >
            <div className="flex justify-between mb-4">
              <div className="w-10 h-10 bg-gray-200 rounded-xl" />
              <div className="w-16 h-6 bg-gray-200 rounded-full" />
            </div>
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-8 w-16 bg-gray-200 rounded" />
          </div>
        ))}
      </div>

      {/* Chart Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6">
          <div className="h-72 bg-gray-100 rounded-lg" />
        </div>
        <div className="space-y-5">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="bg-white border border-gray-200 rounded-xl p-6"
            >
              <div className="h-64 bg-gray-100 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- TIME RANGE SELECTOR ---------------- */
const TimeRangeSelector = ({ range, onChange }) => {
  const ranges = [
    { value: "7", label: "7d" },
    { value: "30", label: "30d" },
    { value: "90", label: "90d" },
    { value: "365", label: "1y" },
  ];

  return (
    <div className="inline-flex bg-gray-100 rounded-xl p-1">
      {ranges.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onChange(value)}
          className={`
            px-4 py-2 rounded-lg text-sm font-medium transition-all
            ${
              range === value
                ? "bg-white shadow-sm text-gray-900"
                : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
            }
          `}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

/* ---------------- MAIN PAGE ---------------- */
export default function RecruiterAnalyticsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");
  const [selectedMetric, setSelectedMetric] = useState("applications");

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      // Fetch jobs
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id, title, status, created_at, openings_count")
        .eq("created_by_recruiter_id", user.id)
        .order("created_at", { ascending: false });

      const jobIds = jobsData?.map((j) => j.id) || [];

      // Fetch applications
      const { data: appsData } = jobIds.length
        ? await supabase
            .from("job_application")
            .select("id, application_status, applied_at, job_posting_id")
            .in("job_posting_id", jobIds)
        : { data: [] };

      // Fetch interviews
      const { data: interviewData } = await supabase
        .from("job_interview")
        .select("id, job_posting_id, created_at")
        .eq("created_by_recruiter_id", user.id);

      const interviewIds = interviewData?.map((i) => i.id) || [];

      // Fetch attempts
      const { data: attemptsData } = interviewIds.length
        ? await supabase
            .from("interview_attempt")
            .select("id, status, recommendation, created_at")
            .in("job_interview_id", interviewIds)
        : { data: [] };

      setJobs(jobsData || []);
      setApplications(appsData || []);
      setInterviews(interviewData || []);
      setAttempts(attemptsData || []);
      setLoading(false);
    };

    load();
  }, [user]);

  // Calculate metrics
  const metrics = useMemo(() => {
    const completed = attempts.filter((a) => a.status === "completed").length;
    const strongHires = attempts.filter(
      (a) => a.recommendation === "hire" || a.recommendation === "strong_hire",
    ).length;
    const conversionRate = applications.length
      ? Math.round((completed / applications.length) * 100)
      : 0;
    const interviewRate = applications.length
      ? Math.round((interviews.length / applications.length) * 100)
      : 0;
    const activeJobs = jobs.filter((j) => j.status === "open").length;
    const avgApplicationsPerJob = jobs.length
      ? Math.round(applications.length / jobs.length)
      : 0;

    return {
      totalApplications: applications.length,
      totalInterviews: interviews.length,
      completedInterviews: completed,
      strongHires,
      conversionRate,
      interviewRate,
      activeJobs,
      avgApplicationsPerJob,
      totalJobs: jobs.length,
    };
  }, [jobs, applications, interviews, attempts]);

  // Funnel data
  const funnelData = useMemo(
    () => [
      {
        stage: "Applications",
        value: metrics.totalApplications,
        fill: "#39b7fb",
      },
      { stage: "Interviews", value: metrics.totalInterviews, fill: "#8b5cf6" },
      {
        stage: "Completed",
        value: metrics.completedInterviews,
        fill: "#f59e0b",
      },
      { stage: "Strong Hires", value: metrics.strongHires, fill: "#22c55e" },
    ],
    [metrics],
  );

  // Job status distribution
  const jobStatusData = useMemo(() => {
    const map = { open: 0, draft: 0, closed: 0 };
    jobs.forEach((j) => map[j.status]++);
    return Object.entries(map).map(([name, value]) => ({
      name: STATUS_CONFIG[name]?.label || name,
      value,
      color: JOB_STATUS_COLORS[name],
    }));
  }, [jobs]);

  // Interview outcomes
  const interviewOutcomeData = useMemo(() => {
    const map = { strong_hire: 0, hire: 0, maybe: 0, reject: 0 };
    attempts.forEach((a) => {
      if (a.recommendation) map[a.recommendation]++;
    });
    return Object.entries(map).map(([name, value]) => ({
      name: name.replace("_", " "),
      value,
      color: OUTCOME_COLORS[name.replace("_", " ")],
    }));
  }, [attempts]);

  // Top performing jobs
  const topJobs = useMemo(() => {
    const jobMap = new Map();
    applications.forEach((app) => {
      const count = jobMap.get(app.job_posting_id) || 0;
      jobMap.set(app.job_posting_id, count + 1);
    });

    return jobs
      .map((job) => ({
        ...job,
        applicationCount: jobMap.get(job.id) || 0,
      }))
      .filter((job) => job.applicationCount > 0)
      .sort((a, b) => b.applicationCount - a.applicationCount)
      .slice(0, 5);
  }, [jobs, applications]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <AnalyticsSkeleton />
        </div>
      </div>
    );
  }

  if (!metrics.totalApplications && !metrics.totalInterviews) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                  <ChartBarIcon className="w-6 h-6 text-[#39b7fb]" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Hiring Analytics
                </h1>
              </div>
              <p className="text-sm text-gray-500 ml-2">
                Track your recruitment performance and candidate pipeline
              </p>
            </div>
          </div>
          <EmptyState />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
      <div className="max-w-7xl mx-auto px-4 py-4 space-y-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                <ChartBarIcon className="w-6 h-6 text-[#39b7fb]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Hiring Analytics
                </h1>
                <p className="text-sm text-gray-500">
                  Insights and metrics across your hiring pipeline
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <TimeRangeSelector range={range} onChange={setRange} />
            <div className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-600">
              <CalendarIcon className="w-4 h-4 text-gray-400" />
              <span>Last {range} days</span>
            </div>
          </div>
        </div>

        {/* KEY METRICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <MetricCard
            title="Applications"
            value={metrics.totalApplications}
            icon={UsersIcon}
            trend={+12}
            subtitle="total"
          />
          <MetricCard
            title="AI Interviews"
            value={metrics.totalInterviews}
            icon={SparklesIcon}
            trend={+8}
            subtitle="created"
          />
          <MetricCard
            title="Completed"
            value={metrics.completedInterviews}
            icon={DocumentCheckIcon}
            trend={+15}
            subtitle="interviews"
          />
          <MetricCard
            title="Strong Hires"
            value={metrics.strongHires}
            icon={CheckCircleIcon}
            trend={+5}
            subtitle="candidates"
          />
        </div>

        {/* INSIGHTS ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">
                  Conversion Insight
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Application to hire
                </p>
              </div>
              <div className="p-2 rounded-lg bg-[#39b7fb]/10">
                <ArrowTrendingUpIcon className="w-5 h-5 text-[#39b7fb]" />
              </div>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-gray-900">
                {metrics.conversionRate}%
              </span>
              <span className="text-sm text-gray-500">
                of applicants complete AI interviews
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#39b7fb] rounded-full"
                  style={{ width: `${metrics.conversionRate}%` }}
                />
              </div>
              <span className="text-xs font-medium text-gray-600">
                {metrics.completedInterviews}/{metrics.totalApplications}
              </span>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900">
                  Interview Insight
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Candidate screening
                </p>
              </div>
              <div className="p-2 rounded-lg bg-purple-50">
                <SparklesIcon className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-gray-900">
                {metrics.interviewRate}%
              </span>
              <span className="text-sm text-gray-500">
                of applications get AI interviews
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 rounded-full"
                  style={{ width: `${metrics.interviewRate}%` }}
                />
              </div>
              <span className="text-xs font-medium text-gray-600">
                {metrics.totalInterviews}/{metrics.totalApplications}
              </span>
            </div>
          </div>
        </div>

        {/* CHARTS GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Hiring Funnel */}
          <div className="lg:col-span-2">
            <BarChartWrapper
              title="Hiring Funnel"
              subtitle="Candidate progression through stages"
            >
              <BarChart
                data={funnelData}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="stage"
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  axisLine={{ stroke: "#e5e7eb" }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  axisLine={{ stroke: "#e5e7eb" }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </BarChartWrapper>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            {/* Job Status Distribution */}
            <PieChartWrapper
              title="Job Status"
              subtitle="Current job posting status"
            >
              <div className="h-full flex flex-col items-center justify-center">
                <PieChart width={300} height={250}>
                  <Pie
                    data={jobStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={40}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {jobStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>

                <div className="grid grid-cols-3 gap-3 mt-4 w-full">
                  {jobStatusData.map((item) => (
                    <div key={item.name} className="text-center">
                      <div className="flex items-center justify-center gap-1.5 mb-1">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs font-medium text-gray-700">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-gray-900">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </PieChartWrapper>

            {/* Interview Outcomes */}
            {interviewOutcomeData.some((item) => item.value > 0) && (
              <PieChartWrapper
                title="Interview Outcomes"
                subtitle="AI recommendations"
              >
                <div className="h-full flex flex-col">
                  <div className="flex-1">
                    <PieChart width={300} height={200}>
                      <Pie
                        data={interviewOutcomeData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        label={({ name, percent }) =>
                          `${name} ${(percent * 100).toFixed(0)}%`
                        }
                        labelLine={false}
                      >
                        {interviewOutcomeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {interviewOutcomeData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-gray-600 capitalize">
                            {item.name}
                          </span>
                        </div>
                        <span className="font-semibold text-gray-900">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </PieChartWrapper>
            )}
          </div>
        </div>

        {/* TOP PERFORMING JOBS */}
        {topJobs.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    Top Performing Jobs
                  </h3>
                  <p className="text-sm text-gray-500">
                    Highest application volume
                  </p>
                </div>
                <Link
                  href="/dashboard/recruiter/jobs"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#39b7fb] hover:text-[#2aaae9] transition"
                >
                  View all jobs
                  <ChevronDownIcon className="w-4 h-4 rotate-[-90deg]" />
                </Link>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {topJobs.map((job) => (
                <Link
                  key={job.id}
                  href={`/dashboard/recruiter/jobs/${job.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-white transition-colors">
                        <BriefcaseIcon className="w-5 h-5 text-gray-500 group-hover:text-[#39b7fb]" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 group-hover:text-[#39b7fb] transition">
                          {job.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <StatusBadge status={job.status} />
                          <span className="text-xs text-gray-500">
                            {job.openings_count}{" "}
                            {job.openings_count === 1 ? "opening" : "openings"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {job.applicationCount}
                      </p>
                      <p className="text-xs text-gray-500">applications</p>
                    </div>
                    <EyeIcon className="w-5 h-5 text-gray-300 group-hover:text-[#39b7fb] transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* QUICK STATS FOOTER */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Avg. per job</p>
              <p className="text-xl font-bold text-gray-900">
                {metrics.avgApplicationsPerJob}
              </p>
              <p className="text-xs text-gray-400 mt-1">applications</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Active jobs</p>
              <p className="text-xl font-bold text-gray-900">
                {metrics.activeJobs}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                of {metrics.totalJobs}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Hire rate</p>
              <p className="text-xl font-bold text-gray-900">
                {metrics.totalApplications
                  ? Math.round(
                      (metrics.strongHires / metrics.totalApplications) * 100,
                    )
                  : 0}
                %
              </p>
              <p className="text-xs text-gray-400 mt-1">strong candidates</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Completion</p>
              <p className="text-xl font-bold text-gray-900">
                {metrics.conversionRate}%
              </p>
              <p className="text-xs text-gray-400 mt-1">interview rate</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
