"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import {
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
  UserGroupIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilIcon,
  EyeIcon,
  ChevronRightIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  DocumentCheckIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../components/common/Loader";
import Button from "@/app/components/ui/Button";

export default function RecruiterDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jobInterviews, setJobInterviews] = useState([]);
  const [interviewAttempts, setInterviewAttempts] = useState([]);
  const [creditsBalance, setCreditsBalance] = useState(0);

  /* ---------------- FETCH DATA ---------------- */

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("created_by_recruiter_id", user.id)
        .order("created_at", { ascending: false });

      const jobIds = jobsData?.map((j) => j.id) || [];

      // 🔹 Fetch application counts per job
      const { data: applicationCounts } = jobIds.length
        ? await supabase
            .from("job_application")
            .select("job_posting_id, id", { count: "exact" })
            .in("job_posting_id", jobIds)
        : { data: [] };

      const { data: applicationsData } = jobIds.length
        ? await supabase
            .from("job_application")
            .select(
              `
        id,
        application_status,
        applied_at,
        candidate_profile (
          first_name,
          last_name
        ),
        job_posting (
          title
        )
      `,
            )
            .in("job_posting_id", jobIds)
            .order("applied_at", { ascending: false })
        : { data: [] };

      const applicationsByJob = {};

      applicationCounts?.forEach((app) => {
        applicationsByJob[app.job_posting_id] =
          (applicationsByJob[app.job_posting_id] || 0) + 1;
      });

      setJobs(
        (jobsData || []).map((job) => ({
          ...job,
          applicationCount: applicationsByJob[job.id] || 0,
        })),
      );

      setApplications(applicationsData || []);

      // Fetch job interviews
      const { data: interviewData } = await supabase
        .from("job_interview")
        .select("id, job_posting_id")
        .eq("created_by_recruiter_id", user.id);

      // Fetch interview attempts
      const interviewIds = interviewData?.map((i) => i.id) || [];

      const { data: attemptsData } = interviewIds.length
        ? await supabase
            .from("interview_attempt")
            .select("id, status, recommendation")
            .in("job_interview_id", interviewIds)
        : { data: [] };

      setJobInterviews(interviewData || []);
      setInterviewAttempts(attemptsData || []);

      const { data: recruiterProfile } = await supabase
        .from("recruiter_profile")
        .select("credits_balance")
        .eq("user_id", user.id)
        .single();

      setCreditsBalance(recruiterProfile?.credits_balance || 0);

      setLoading(false);
    };

    fetchData();
  }, [user]);

  /* ---------------- METRICS ---------------- */

  const stats = useMemo(() => {
    return {
      totalJobs: jobs.length,
      openJobs: jobs.filter((j) => j.status === "open").length,
      draftJobs: jobs.filter((j) => j.status === "draft").length,
      closedJobs: jobs.filter((j) => j.status === "closed").length,
      totalApplications: applications.length,
      newApplications: applications.filter(
        (a) => a.application_status === "applied",
      ).length,
      aiInterviews: jobInterviews.length,
      completedInterviews: interviewAttempts.filter(
        (a) => a.status === "completed",
      ).length,
      strongHires: interviewAttempts.filter(
        (a) =>
          a.recommendation === "hire" || a.recommendation === "strong_hire",
      ).length,
    };
  }, [jobs, applications, jobInterviews, interviewAttempts]);

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading your dashboard..." />
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-8 space-y-4">
        {/* TOP ROW */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500">
              Overview of your hiring activities
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 bg-white border border-gray-100 rounded-2xl">
            {/* LEFT: CREDIT STATUS */}
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
        ${
          creditsBalance > 10
            ? "bg-gray-100 text-gray-900"
            : creditsBalance > 0
              ? " text-gray-700 bg-gray-100 border border-gray-200"
              : "bg-red-100 text-red-700"
        }`}
              >
                {creditsBalance}
              </div>

              <div className="leading-tight">
                <p className="text-xs font-medium text-gray-900">
                  Interview credits
                </p>
                <p className="text-xs text-gray-400">Available</p>
              </div>
            </div>

            {/* RIGHT: ACTION */}
            <Button
              href="/dashboard/recruiter/credits"
              variant="secondary"
              className="text-sm"
              
            >
              Manage →
            </Button>
          </div>
        </div>

        {creditsBalance > 0 && creditsBalance <= 5 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm flex items-start gap-3">
            <SparklesIcon className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-800">
                Low interview credits
              </p>
              <p className="text-yellow-700 mt-0.5">
                You may run out soon. Consider topping up to avoid
                interruptions.
              </p>
            </div>
          </div>
        )}

        {creditsBalance === 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <SparklesIcon className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="font-medium text-red-800">
                No interview credits available
              </p>
              <p className="text-red-700 mt-0.5">
                You’ll need credits to start new interviews.
              </p>
              <Link
                href="/pricing"
                className="inline-block mt-2 text-sm font-medium text-red-800 underline"
              >
                Buy credits
              </Link>
            </div>
          </div>
        )}

        {/* QUICK ACTIONS */}
        <div className="bg-gradient-to-r from-[#39b7fb]/10 to-[#39b7fb]/10 border border-[#39b7fb]/20 rounded-xl p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-medium text-gray-900 mb-1">Ready to hire?</h2>
              <p className="text-sm text-gray-600">
                Create a new job posting or manage existing ones
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/dashboard/recruiter/jobs/new"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#39b7fb] text-white rounded-lg hover:opacity-90 transition font-medium shadow-sm"
              >
                <PlusIcon className="w-4 h-4" />
                New Job
              </Link>

              <Link
                href="/dashboard/recruiter/jobs"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                <BriefcaseIcon className="w-4 h-4" />
                View Jobs
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* KEY METRICS */}
      <div className="mb-10 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Key Metrics</h2>
          <span className="text-xs text-gray-500">Last 7 days</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Active Jobs"
            value={stats.openJobs}
            description={`of ${stats.totalJobs} total`}
            icon={<BriefcaseIcon className="w-5 h-5" />}
            color="blue"
            trend={stats.openJobs > 0 ? "positive" : "neutral"}
          />

          <MetricCard
            title="New Applications"
            value={stats.newApplications}
            description="this week"
            icon={<UserGroupIcon className="w-5 h-5" />}
            color="green"
            trend={stats.newApplications > 0 ? "positive" : "neutral"}
          />

          <MetricCard
            title="AI Interviews"
            value={stats.completedInterviews}
            description="completed"
            icon={<SparklesIcon className="w-5 h-5" />}
            color="#39b7fb"
            trend={stats.completedInterviews > 0 ? "positive" : "neutral"}
          />

          <MetricCard
            title="Strong Hires"
            value={stats.strongHires}
            description="recommended"
            icon={<DocumentCheckIcon className="w-5 h-5" />}
            color="#39b7fb"
            trend={stats.strongHires > 0 ? "positive" : "neutral"}
          />
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-6">
          {/* ACTIVE JOBS */}
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            {/* HEADER */}
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Active Job Postings
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {stats.openJobs} open positions
                </p>
              </div>

              <Link
                href="/dashboard/recruiter/jobs"
                className="text-sm font-medium text-[#39b7fb] hover:underline flex items-center gap-1"
              >
                View all
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>

            {jobs.length === 0 ? (
              <EmptyState
                icon={<BriefcaseIcon className="w-8 h-8" />}
                title="No job postings yet"
                description="Create your first job posting to start receiving applications"
                action={
                  <Link
                    href="/dashboard/recruiter/jobs/new"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#39b7fb] text-white rounded-lg hover:bg-[#39b7fb]/90 transition"
                  >
                    <PlusIcon className="w-4 h-4" />
                    Create Job
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr className="border-b border-gray-100">
                      <th className="px-5 py-3 text-left font-medium">Job</th>
                      <th className="px-5 py-3 text-left font-medium">
                        Status
                      </th>
                      <th className="px-5 py-3 text-left font-medium">
                        Created
                      </th>
                      <th className="px-5 py-3 text-left font-medium">
                        Applications
                      </th>
                      <th className="px-5 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {jobs
                      .filter((job) => job.status === "open")
                      .slice(0, 5)
                      .map((job) => (
                        <tr
                          key={job.id}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="px-5 py-4">
                            <Link
                              href={`/dashboard/recruiter/jobs/${job.id}`}
                              className="font-medium text-gray-900 hover:text-[#39b7fb] capitalize"
                            >
                              <div>{job.title}</div>
                              <div className="text-xs text-gray-500">
                                {job.openings_count} openings
                              </div>
                            </Link>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={job.status} size="sm" />
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {new Date(job.created_at).toLocaleDateString()}
                          </td>

                          <td className="px-5 py-4 font-medium text-gray-700">
                            {job.applicationCount}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <Link
                              href={`/dashboard/recruiter/jobs/${job.id}`}
                              className="inline-flex items-center gap-1 text-sm text-[#39b7fb] hover:underline"
                            >
                              <EyeIcon className="w-4 h-4" />
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* RECENT APPLICATIONS */}
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            {/* HEADER */}
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Recent Applications
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {stats.newApplications} require attention
                </p>
              </div>

              <Link
                href="/dashboard/recruiter/applications"
                className="text-sm font-medium text-[#39b7fb] hover:underline flex items-center gap-1"
              >
                View all
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr className="border-b border-gray-100">
                    <th className="px-5 py-3 text-left font-medium">
                      Candidate
                    </th>
                    <th className="px-5 py-3 text-left font-medium">Job</th>
                    <th className="px-5 py-3 text-left font-medium">Applied</th>
                    <th className="px-5 py-3 text-right font-medium">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {applications.slice(0, 5).map((app) => {
                    const first = app.candidate_profile?.first_name || "";
                    const last = app.candidate_profile?.last_name || "";
                    const initials =
                      `${first[0] || ""}${last[0] || ""}`.toUpperCase();

                    return (
                      <tr
                        key={app.id}
                        className="hover:bg-gray-50 transition cursor-pointer"
                        onClick={() =>
                          (window.location.href = `/dashboard/recruiter/applications`)
                        }
                      >
                        {/* CANDIDATE */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-[#b9e5ff] text-[#39b7fb] font-semibold flex items-center justify-center text-sm">
                              {initials || "?"}
                            </div>
                            <div className="font-medium text-gray-900">
                              <div>
                                {first} {last}
                              </div>
                              {/* <div className="text-xs text-gray-500">{job.openings_count} openings</div> */}
                            </div>
                          </div>
                        </td>

                        {/* JOB */}
                        <td className="px-5 py-4 text-gray-600 capitalize">
                          {app.job_posting?.title}
                        </td>

                        {/* APPLIED */}
                        <td className="px-5 py-4 text-gray-500">
                          {new Date(app.applied_at).toLocaleDateString()} ·{" "}
                          {new Date(app.applied_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4 text-right">
                          <StatusBadge
                            status={app.application_status}
                            size="sm"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SIDEBAR - QUICK LINKS & AI INTERVIEWS */}

        <div className="space-y-4">
          {/* QUICK LINKS */}
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Quick Links</h2>

            <div className="space-y-2">
              <QuickLink
                href="/dashboard/recruiter/jobs"
                icon={<BriefcaseIcon className="w-5 h-5" />}
                label="All Job Postings"
                badge={stats.totalJobs}
              />

              <QuickLink
                href="/dashboard/recruiter/applications"
                icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
                label="Applications"
                badge={stats.totalApplications}
              />

              <QuickLink
                href="/dashboard/recruiter/applications?status=applied"
                icon={<ClockIcon className="w-5 h-5" />}
                label="Pending Review"
                badge={stats.newApplications}
                badgeColor="blue"
              />

              <QuickLink
                href="/dashboard/recruiter/jobs?status=open"
                icon={<CheckCircleIcon className="w-5 h-5" />}
                label="Open Positions"
                badge={stats.openJobs}
                badgeColor="green"
              />

              <QuickLink
                href="/dashboard/recruiter/interviews"
                icon={<SparklesIcon className="w-5 h-5" />}
                label="AI Interviews"
                badge={stats.aiInterviews}
                badgeColor="#39b7fb"
              />
            </div>
          </div>

          {/* AI INTERVIEW STATUS */}
          <div className="bg-white border border-gray-100 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 rounded-lg bg-[#e8f6fe]">
                <SparklesIcon className="w-6 h-6 text-[#39b7fb]" />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  AI Interview Status
                </h2>
                <p className="text-sm text-gray-500">
                  Automated screening insights
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <StatusRow
                label="Configured Jobs"
                subLabel="AI enabled"
                value={stats.aiInterviews}
                valueColor="text-[#39b7fb]"
              />

              <StatusRow
                label="Completed Interviews"
                subLabel="Finished attempts"
                value={stats.completedInterviews}
                valueColor="text-green-600"
              />

              <StatusRow
                label="Strong Hires"
                subLabel="AI recommended"
                value={stats.strongHires}
                valueColor="text-[#39b7fb]"
              />
            </div>

            <Link
              href="/dashboard/recruiter/interviews"
              className="block mt-6 w-full py-3 rounded-lg text-center text-sm font-medium text-white bg-[#39b7fb] hover:bg-[#2ea8e8] transition"
            >
              View All Interviews
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const MetricCard = ({
  title,
  value,
  description,
  icon,
  color = "blue",
  trend,
}) => {
  const colorMap = {
    blue: {
      bg: "bg-[#39b7fb]/10",
      text: "text-[#39b7fb]",
      border: "border-[#39b7fb]/20",
    },
    green: {
      bg: "bg-green-50",
      text: "text-green-600",
      border: "border-green-200",
    },
    purple: {
      bg: "bg-[#39b7fb]",
      text: "text-[#39b7fb]",
      border: "border-[#39b7fb20]",
    },
    indigo: {
      bg: "bg-[#39b7fb]/10",
      text: "text-[#39b7fb]",
      border: "border-[#39b7fb]/20",
    },
  };

  const colors = colorMap[color] || colorMap.blue;

  return (
    <div
      className={`bg-white border ${colors.border} rounded-xl p-5
      transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}
    >
      {/* ICON + TREND */}
      <div className="flex items-start justify-between mb-4">
        <div
          className={`p-2.5 rounded-lg ${colors.bg} ${colors.text} flex items-center justify-center`}
        >
          {icon}
        </div>
        {trend === "positive" && (
          <div className="flex items-center gap-1 text-xs font-medium text-green-600">
            <ArrowTrendingUpIcon className="w-4 h-4" />
            <span>Up</span>
          </div>
        )}
      </div>

      {/* CONTENT */}
      <div className="space-y-1">
        <p className="text-2xl font-semibold text-gray-900 leading-tight">
          {value}{" "}
          <span className="text-sm font-medium text-gray-500">{title}</span>
        </p>
        {description && <p className="text-xs text-gray-400">{description}</p>}
      </div>
    </div>
  );
};

const QuickLink = ({ href, icon, label, badge, badgeColor = "gray" }) => {
  const badgeColors = {
    gray: "bg-gray-100 text-gray-700",
    blue: "bg-blue-100 text-blue-700",
    green: "bg-green-100 text-green-700",
    purple: "bg-purple-100 text-[#39b7fb]",
  };

  return (
    <Link
      href={href}
      className="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-gray-50 transition group"
    >
      <div className="flex items-center gap-3">
        <div className="text-gray-400 group-hover:text-[#39b7fb] transition">
          {icon}
        </div>

        <span className="font-medium text-gray-700 group-hover:text-[#39b7fb] transition">
          {label}
        </span>
      </div>

      {badge !== undefined && (
        <span
          className={`min-w-[28px] text-center px-2 py-0.5 rounded-full text-xs font-medium ${badgeColors[badgeColor]}`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
};

const StatusBadge = ({ status, size = "default" }) => {
  const statusConfig = {
    open: {
      color: "bg-green-100 text-green-800 border border-green-200",
      icon: <CheckCircleIcon className="w-3 h-3" />,
    },
    draft: {
      color: "bg-gray-100 text-gray-800 border border-gray-200",
      icon: <PencilIcon className="w-3 h-3" />,
    },
    closed: {
      color: "bg-red-100 text-red-800 border border-red-200",
      icon: <XCircleIcon className="w-3 h-3" />,
    },
    applied: {
      color: "bg-blue-100 text-blue-800 border border-blue-200",
      icon: <ClockIcon className="w-3 h-3" />,
    },
    shortlisted: {
      color: "bg-green-100 text-green-800 border border-green-200",
      icon: <CheckCircleIcon className="w-3 h-3" />,
    },
    rejected: {
      color: "bg-red-100 text-red-800 border border-red-200",
      icon: <XCircleIcon className="w-3 h-3" />,
    },
  };

  const config = statusConfig[status] || {
    color: "bg-gray-100 text-gray-800 border border-gray-200",
    icon: <ClockIcon className="w-3 h-3" />,
  };

  const sizeClasses =
    size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${sizeClasses} ${config.color}`}
    >
      {config.icon}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

const EmptyState = ({ icon, title, description, action }) => (
  <div className="p-8 text-center">
    <div className="inline-flex items-center justify-center w-12 h-12 bg-gray-100 rounded-full text-gray-400 mb-4">
      {icon}
    </div>
    <h3 className="font-medium text-gray-900 mb-2">{title}</h3>
    <p className="text-sm text-gray-500 mb-4 max-w-sm mx-auto">{description}</p>
    {action}
  </div>
);

const StatusRow = ({ label, subLabel, value, valueColor }) => (
  <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-lg">
    <div>
      <p className="text-sm font-medium text-gray-700">{label}</p>
      <p className="text-xs text-gray-500">{subLabel}</p>
    </div>
    <div className={`text-xl font-bold ${valueColor}`}>{value}</div>
  </div>
);
