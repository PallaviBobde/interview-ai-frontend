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
  FireIcon,
  CalendarIcon,
  ArrowPathIcon,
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
    return <Loader fullScreen text="Loading your dashboard..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
      <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
        {/* HEADER SECTION */}
        <div className="space-y-6">
          {/* Welcome & Credits Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Welcome!</h1>
              <p className="text-gray-600">
                Here&apos;s what&apos;s happening with your hiring today
              </p>
            </div>

            {/* Credits Card */}
            <div className="bg-white border border-gray-200 rounded-xl px-2 py-2 flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold
                    ${
                      creditsBalance > 10
                        ? "bg-emerald-100 text-emerald-700"
                        : creditsBalance > 0
                          ? "bg-amber-100 text-amber-700"
                          : "bg-rose-100 text-rose-700"
                    }`}
                >
                  {creditsBalance}
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    AI Interview Credits
                  </p>
                  <p className="text-xs text-gray-500">
                    {creditsBalance > 0 ? "Available to use" : "Out of credits"}
                  </p>
                </div>
              </div>

              <Button
                href="/dashboard/recruiter/credits"
                variant="outline"
                className="whitespace-nowrap"
                rightIcon={<ChevronRightIcon className="w-4 h-4" />}
              >
                Manage
              </Button>
            </div>
          </div>

          {/* Credit Warnings */}
          {creditsBalance > 0 && creditsBalance <= 5 && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <FireIcon className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-amber-900 mb-1">
                    Running low on interview credits
                  </p>
                  <p className="text-sm text-amber-700">
                    You have {creditsBalance} credits left. Top up now to keep
                    your AI interviews running smoothly.
                  </p>
                </div>
                <Link
                  href="/dashboard/recruiter/credits"
                  className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition text-sm font-medium whitespace-nowrap"
                >
                  Buy More
                </Link>
              </div>
            </div>
          )}

          {creditsBalance === 0 && (
            <div className="bg-gradient-to-r from-rose-50 to-red-50 border border-rose-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-rose-100 rounded-lg">
                  <XCircleIcon className="w-5 h-5 text-rose-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-rose-900 mb-1">
                    No interview credits available
                  </p>
                  <p className="text-sm text-rose-700">
                    Purchase credits to enable AI-powered candidate screening
                    and interviews.
                  </p>
                </div>
                <Link
                  href="/pricing"
                  className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition text-sm font-medium whitespace-nowrap"
                >
                  Buy Credits
                </Link>
              </div>
            </div>
          )}

          {/* Quick Actions Banner */}
          <div className="bg-[#39b7fb]/10 border border-[#39b7fb]/20 rounded-xl p-6 text-gray-900">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">
                  Ready to hire top talent?
                </h2>
                <p className="text-sm text-gray-700">
                  Create a new job posting or manage your existing openings
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  className=" px-6 py-4 font-semibold"
                  leftIcon={<PlusIcon className="w-5 h-5" />}
                  href="/dashboard/recruiter/jobs/new"
                >
                  Post New Job
                </Button>
                <Button
                  className="bg-white px-6 py-4 font-semibold"
                  variant="secondary"
                  leftIcon={<BriefcaseIcon className="w-5 h-5" />}
                  href="/dashboard/recruiter/jobs"
                >
                  View All Jobs
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* KEY METRICS GRID */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Overview</h2>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <CalendarIcon className="w-4 h-4" />
              <span>Last 30 days</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <MetricCard
              title="Active Jobs"
              value={stats.openJobs}
              subtitle={`${stats.draftJobs} drafts • ${stats.closedJobs} closed`}
              icon={<BriefcaseIcon className="w-6 h-6" />}
              bgGradient="from-blue-500 to-blue-600"
              trend={stats.openJobs > 0 ? "positive" : "neutral"}
              trendValue="+12%"
            />

            <MetricCard
              title="New Applications"
              value={stats.newApplications}
              subtitle={`${stats.totalApplications} total applications`}
              icon={<UserGroupIcon className="w-6 h-6" />}
              bgGradient="from-emerald-500 to-emerald-600"
              trend={stats.newApplications > 0 ? "positive" : "neutral"}
              trendValue="+8%"
            />

            <MetricCard
              title="AI Interviews"
              value={stats.completedInterviews}
              subtitle={`${stats.aiInterviews} jobs enabled`}
              icon={<SparklesIcon className="w-6 h-6" />}
              bgGradient="from-purple-500 to-purple-600"
              trend={stats.completedInterviews > 0 ? "positive" : "neutral"}
              trendValue="+24%"
            />

            <MetricCard
              title="Top Candidates"
              value={stats.strongHires}
              subtitle="AI recommended hires"
              icon={<DocumentCheckIcon className="w-6 h-6" />}
              bgGradient="from-orange-500 to-orange-600"
              trend={stats.strongHires > 0 ? "positive" : "neutral"}
              trendValue="+5%"
            />
          </div>
        </div>

        {/* MAIN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN - JOBS & APPLICATIONS */}
          <div className="lg:col-span-2 space-y-6">
            {/* ACTIVE JOBS TABLE */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {/* HEADER */}
              <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 mb-1">
                      Active Job Postings
                    </h2>
                    <p className="text-sm text-gray-600">
                      {stats.openJobs} positions currently open
                    </p>
                  </div>

                  <Link
                    href="/dashboard/recruiter/jobs"
                    className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-[#39b7fb] hover:bg-[#39b7fb]/5 rounded-lg transition"
                  >
                    View all
                    <ChevronRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {jobs.length === 0 ? (
                <EmptyState
                  icon={<BriefcaseIcon className="w-10 h-10" />}
                  title="No job postings yet"
                  description="Get started by creating your first job posting and start attracting top talent"
                  action={
                    <Link
                      href="/dashboard/recruiter/jobs/new"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#39b7fb] text-white rounded-lg hover:bg-[#2ea8e8] transition font-medium"
                    >
                      <PlusIcon className="w-5 h-5" />
                      Create Your First Job
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Job Title
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Posted
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Applications
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Actions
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
                            className="hover:bg-gray-50 transition-colors group"
                          >
                            <td className="px-6 py-4">
                              <Link
                                href={`/dashboard/recruiter/jobs/${job.id}`}
                                className="block"
                              >
                                <div className="font-semibold text-gray-900 group-hover:text-[#39b7fb] transition">
                                  {job.title}
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5">
                                  {job.openings_count}{" "}
                                  {job.openings_count === 1
                                    ? "opening"
                                    : "openings"}
                                </div>
                              </Link>
                            </td>

                            <td className="px-6 py-4">
                              <StatusBadge status={job.status} />
                            </td>

                            <td className="px-6 py-4 text-sm text-gray-600">
                              {new Date(job.created_at).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                },
                              )}
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#39b7fb]/10 text-[#39b7fb] text-sm font-bold">
                                  {job.applicationCount}
                                </span>
                              </div>
                            </td>

                            <td className="px-6 py-4 text-right">
                              <Link
                                href={`/dashboard/recruiter/jobs/${job.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#39b7fb] hover:bg-[#39b7fb]/5 rounded-lg transition font-medium"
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
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {/* HEADER */}
              <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 mb-1">
                      Recent Applications
                    </h2>
                    <p className="text-sm text-gray-600">
                      {stats.newApplications} awaiting review
                    </p>
                  </div>

                  <Link
                    href="/dashboard/recruiter/applications"
                    className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-[#39b7fb] hover:bg-[#39b7fb]/5 rounded-lg transition"
                  >
                    View all
                    <ChevronRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {applications.length === 0 ? (
                <EmptyState
                  icon={<ClipboardDocumentListIcon className="w-10 h-10" />}
                  title="No applications yet"
                  description="Applications will appear here once candidates start applying to your jobs"
                  action={null}
                />
              ) : (
                <div className="divide-y divide-gray-100">
                  {applications.slice(0, 5).map((app) => {
                    const first = app.candidate_profile?.first_name || "";
                    const last = app.candidate_profile?.last_name || "";
                    const initials =
                      `${first[0] || ""}${last[0] || ""}`.toUpperCase();

                    return (
                      <Link
                        key={app.id}
                        href="/dashboard/recruiter/applications"
                        className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group"
                      >
                        {/* Avatar */}
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#39b7fb] to-[#2ea8e8] text-white font-bold flex items-center justify-center text-sm">
                          {initials || "?"}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 group-hover:text-[#39b7fb] transition">
                            {first} {last}
                          </p>
                          <p className="text-sm text-gray-600 truncate">
                            Applied for {app.job_posting?.title}
                          </p>
                        </div>

                        {/* Time & Status */}
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-gray-500 mb-1">
                            {new Date(app.applied_at).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                              },
                            )}
                          </p>
                          <StatusBadge
                            status={app.application_status}
                            size="sm"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="space-y-6">
            {/* QUICK LINKS */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                <h3 className="text-lg font-bold text-gray-900">
                  Quick Actions
                </h3>
              </div>

              <div className="p-2">
                <QuickLink
                  href="/dashboard/recruiter/jobs"
                  icon={<BriefcaseIcon className="w-5 h-5" />}
                  label="All Jobs"
                  badge={stats.totalJobs}
                />

                <QuickLink
                  href="/dashboard/recruiter/applications"
                  icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
                  label="All Applications"
                  badge={stats.totalApplications}
                />

                <QuickLink
                  href="/dashboard/recruiter/applications?status=applied"
                  icon={<ClockIcon className="w-5 h-5" />}
                  label="Pending Review"
                  badge={stats.newApplications}
                  badgeColor="amber"
                />

                <QuickLink
                  href="/dashboard/recruiter/jobs?status=open"
                  icon={<CheckCircleIcon className="w-5 h-5" />}
                  label="Open Positions"
                  badge={stats.openJobs}
                  badgeColor="emerald"
                />

                <QuickLink
                  href="/dashboard/recruiter/interviews"
                  icon={<SparklesIcon className="w-5 h-5" />}
                  label="AI Interviews"
                  badge={stats.aiInterviews}
                  badgeColor="purple"
                />
              </div>
            </div>

            {/* AI INTERVIEW INSIGHTS */}
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-200 rounded-xl overflow-hidden">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-[#39b7fb] to-[#2ea8e8]">
                    <SparklesIcon className="w-6 h-6 text-white" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      AI Insights
                    </h3>
                    <p className="text-sm text-gray-600">Automated screening</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <InsightRow
                    icon={<BriefcaseIcon className="w-4 h-4" />}
                    label="Active AI Interviews"
                    value={stats.aiInterviews}
                    bgColor="bg-blue-100"
                    textColor="text-blue-700"
                  />

                  <InsightRow
                    icon={<CheckCircleIcon className="w-4 h-4" />}
                    label="Completed"
                    value={stats.completedInterviews}
                    bgColor="bg-emerald-100"
                    textColor="text-emerald-700"
                  />

                  <InsightRow
                    icon={<DocumentCheckIcon className="w-4 h-4" />}
                    label="Recommended"
                    value={stats.strongHires}
                    bgColor="bg-purple-100"
                    textColor="text-purple-700"
                  />
                </div>

                <Link
                  href="/dashboard/recruiter/interviews"
                  className="block mt-6 w-full py-3 rounded-xl text-center text-sm font-bold text-white bg-gradient-to-r from-[#39b7fb] to-[#2ea8e8] transition-all"
                >
                  View All Interviews
                </Link>
              </div>
            </div>

            {/* HELP & RESOURCES */}
            {/* <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Need Help?
                </h3>

                <div className="space-y-3 text-sm">
                  <a
                    href="#"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                      📚
                    </div>
                    <span className="font-medium text-gray-700 group-hover:text-[#39b7fb]">
                      Documentation
                    </span>
                  </a>

                  <a
                    href="#"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                      💬
                    </div>
                    <span className="font-medium text-gray-700 group-hover:text-[#39b7fb]">
                      Contact Support
                    </span>
                  </a>

                  <a
                    href="#"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                      🎥
                    </div>
                    <span className="font-medium text-gray-700 group-hover:text-[#39b7fb]">
                      Video Tutorials
                    </span>
                  </a>
                </div>
              </div>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}

const MetricCard = ({
  title,
  value,
  subtitle,
  icon,
  bgGradient,
  trend,
  trendValue,
}) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-1">
      {/* Gradient Header */}
      <div className={` p-4 text-gray-700`}>
        <div className="text-3xl font-bold">{value}</div>
        <div className="text-sm font-medium">{title}</div>
      </div>

      {/* White Footer */}
      <div className="px-4 py-3 bg-white">
        <p className="text-xs text-gray-600">{subtitle}</p>
      </div>
    </div>
  );
};

const QuickLink = ({ href, icon, label, badge, badgeColor = "gray" }) => {
  const badgeColors = {
    gray: "bg-gray-100 text-gray-700",
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
    purple: "bg-purple-100 text-purple-700",
  };

  return (
    <Link
      href={href}
      className="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors group"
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
          className={`min-w-[32px] text-center px-2.5 py-1 rounded-lg text-xs font-bold ${badgeColors[badgeColor]}`}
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
      color: "bg-emerald-100 text-emerald-700 border border-emerald-200",
      label: "Active",
      icon: "●",
    },
    draft: {
      color: "bg-gray-100 text-gray-700 border border-gray-200",
      label: "Draft",
      icon: "○",
    },
    closed: {
      color: "bg-rose-100 text-rose-700 border border-rose-200",
      label: "Closed",
      icon: "●",
    },
    applied: {
      color: "bg-blue-100 text-blue-700 border border-blue-200",
      label: "New",
      icon: "●",
    },
    shortlisted: {
      color: "bg-emerald-100 text-emerald-700 border border-emerald-200",
      label: "Shortlisted",
      icon: "✓",
    },
    rejected: {
      color: "bg-rose-100 text-rose-700 border border-rose-200",
      label: "Rejected",
      icon: "✕",
    },
  };

  const config = statusConfig[status] || statusConfig.applied;
  const sizeClasses =
    size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg font-semibold ${sizeClasses} ${config.color}`}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
};

const EmptyState = ({ icon, title, description, action }) => (
  <div className="p-12 text-center">
    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl text-gray-400 mb-5">
      {icon}
    </div>
    <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">{description}</p>
    {action}
  </div>
);

const InsightRow = ({ icon, label, value, bgColor, textColor }) => (
  <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
    <div className="flex items-center gap-3">
      <div className={`p-2 ${bgColor} rounded-lg ${textColor}`}>{icon}</div>
      <span className="text-sm font-medium text-gray-700">{label}</span>
    </div>
    <span className={`text-lg font-bold ${textColor}`}>{value}</span>
  </div>
);
