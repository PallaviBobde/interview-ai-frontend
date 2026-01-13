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

export default function RecruiterDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jobInterviews, setJobInterviews] = useState([]);
  const [interviewAttempts, setInterviewAttempts] = useState([]);

  /* ---------------- FETCH DATA ---------------- */

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("*")
        .eq("created_by_recruiter_id", user.id);

      const jobIds = jobsData?.map((j) => j.id) || [];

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
      `
            )
            .in("job_posting_id", jobIds)
            .order("applied_at", { ascending: false })
        : { data: [] };

      setJobs(jobsData || []);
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
        (a) => a.application_status === "applied"
      ).length,
      aiInterviews: jobInterviews.length,
      completedInterviews: interviewAttempts.filter(
        (a) => a.status === "completed"
      ).length,
      strongHires: interviewAttempts.filter(
        (a) => a.recommendation === "hire" || a.recommendation === "strong_hire"
      ).length,
    };
  }, [jobs, applications, jobInterviews, interviewAttempts]);

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading your dashboard..." />
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Overview of your hiring activities</p>
          </div>
          <div className="text-sm text-gray-500">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-lg p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-gray-900 mb-1">
                Ready to hire?
              </h2>
              <p className="text-sm text-gray-600">
                Create a new job posting or manage existing ones
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/dashboard/recruiter/jobs/new"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
              >
                <PlusIcon className="w-5 h-5" />
                New Job Posting
              </Link>
              <Link
                href="/dashboard/recruiter/jobs"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <BriefcaseIcon className="w-5 h-5" />
                View Jobs
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* KEY METRICS */}
      <div className="mb-10">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">
          Key Metrics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Active Jobs"
            value={stats.openJobs}
            description={`of ${stats.totalJobs} total`}
            icon={<BriefcaseIcon className="w-6 h-6" />}
            color="blue"
            trend={stats.openJobs > 0 ? "positive" : "neutral"}
          />
          <MetricCard
            title="New Applications"
            value={stats.newApplications}
            description={`this week`}
            icon={<UserGroupIcon className="w-6 h-6" />}
            color="green"
            trend={stats.newApplications > 0 ? "positive" : "neutral"}
          />
          <MetricCard
            title="AI Interviews"
            value={stats.completedInterviews}
            description={`completed`}
            icon={<SparklesIcon className="w-6 h-6" />}
            color="purple"
            trend={stats.completedInterviews > 0 ? "positive" : "neutral"}
          />
          <MetricCard
            title="Strong Hires"
            value={stats.strongHires}
            description={`recommended`}
            icon={<DocumentCheckIcon className="w-6 h-6" />}
            color="indigo"
            trend={stats.strongHires > 0 ? "positive" : "neutral"}
          />
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* JOBS SECTION */}
        <div className="lg:col-span-2 space-y-6">
          {/* ACTIVE JOBS */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Active Job Postings
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {stats.openJobs} open positions
                </p>
              </div>
              <Link
                href="/dashboard/recruiter/jobs"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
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
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <PlusIcon className="w-4 h-4" />
                    Create Job
                  </Link>
                }
              />
            ) : (
              // <div className="divide-y divide-gray-100">
              //   {jobs
              //     .filter(job => job.status === "open")
              //     .slice(0, 4)
              //     .map((job) => (
              //       <JobItem key={job.id} job={job} />
              //     ))}

              //   {stats.draftJobs > 0 && (
              //     <div className="px-6 py-4 bg-gray-50">
              //       <div className="flex items-center justify-between">
              //         <div className="flex items-center gap-3">
              //           <PencilIcon className="w-5 h-5 text-gray-400" />
              //           <span className="text-sm text-gray-600">
              //             {stats.draftJobs} draft job{stats.draftJobs !== 1 ? 's' : ''} pending
              //           </span>
              //         </div>
              //         <Link
              //           href="/dashboard/recruiter/jobs?status=draft"
              //           className="text-sm text-blue-600 hover:text-blue-700"
              //         >
              //           Review drafts
              //         </Link>
              //       </div>
              //     </div>
              //   )}
              // </div>

              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                        Job Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                        Created
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {jobs
                      .filter((job) => job.status === "open")
                      .slice(0, 5)
                      .map((job) => (
                        <tr key={job.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <Link
                              href={`/dashboard/recruiter/jobs/${job.id}`}
                              className="font-medium text-gray-900 hover:text-blue-600"
                            >
                              {job.title}
                            </Link>
                          </td>

                          <td className="px-6 py-4">
                            <StatusBadge status={job.status} size="sm" />
                          </td>

                          <td className="px-6 py-4 text-sm text-gray-500">
                            {new Date(job.created_at).toLocaleDateString()}
                          </td>

                          <td className="px-6 py-4 text-right">
                            <Link
                              href={`/dashboard/recruiter/jobs/${job.id}`}
                              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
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
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Recent Applications
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {stats.newApplications} require attention
                </p>
              </div>
              <Link
                href="/dashboard/recruiter/applications"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
              >
                View all
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Candidate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Job
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">
                      Applied On
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {applications.slice(0, 6).map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {app.candidate_profile?.first_name}{" "}
                        {app.candidate_profile?.last_name}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-600">
                        {app.job_posting?.title}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(app.applied_at).toLocaleDateString()}{" "}
                        {new Date(app.applied_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <StatusBadge
                          status={app.application_status}
                          size="sm"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SIDEBAR - QUICK LINKS & AI INTERVIEWS */}
        <div className="space-y-6">
          {/* QUICK LINKS */}
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Quick Links</h2>
            <div className="space-y-3">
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
                badgeColor="purple"
              />
            </div>
          </div>

          {/* AI INTERVIEW STATUS */}
          <div className="bg-gradient-to-b from-indigo-50 to-white border border-indigo-100 rounded-lg p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <SparklesIcon className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">
                  AI Interview Status
                </h2>
                <p className="text-sm text-gray-600">
                  Automated screening results
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Configured Jobs
                  </p>
                  <p className="text-xs text-gray-500">With AI interviews</p>
                </div>
                <div className="text-2xl font-bold text-indigo-600">
                  {stats.aiInterviews}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div>
                  <p className="text-sm font-medium text-gray-700">Completed</p>
                  <p className="text-xs text-gray-500">Interviews done</p>
                </div>
                <div className="text-2xl font-bold text-green-600">
                  {stats.completedInterviews}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Strong Hires
                  </p>
                  <p className="text-xs text-gray-500">AI recommended</p>
                </div>
                <div className="text-2xl font-bold text-purple-600">
                  {stats.strongHires}
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/recruiter/interviews"
              className="block mt-6 w-full py-3 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              View All Interviews
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- UI COMPONENTS ---------------- */

const MetricCard = ({ title, value, description, icon, color, trend }) => {
  const colorMap = {
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-600",
      border: "border-blue-100",
    },
    green: {
      bg: "bg-green-50",
      text: "text-green-600",
      border: "border-green-100",
    },
    purple: {
      bg: "bg-purple-50",
      text: "text-purple-600",
      border: "border-purple-100",
    },
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      border: "border-indigo-100",
    },
  };

  const colors = colorMap[color] || colorMap.blue;

  return (
    <div
      className={`bg-white border ${colors.border} rounded-lg p-5 hover:shadow-sm transition-shadow`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-lg ${colors.bg} ${colors.text}`}>
          {icon}
        </div>
        {trend === "positive" && (
          <div className="flex items-center gap-1 text-xs font-medium text-green-600">
            <ArrowTrendingUpIcon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {description && <p className="text-xs text-gray-500">{description}</p>}
      </div>
    </div>
  );
};

const JobItem = ({ job }) => {
  const applicationCount = 0; // You would need to calculate this from your data

  return (
    <div className="block px-6 py-4 hover:bg-gray-50 transition-colors group">
      <div className="flex justify-between items-start">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={`/dashboard/recruiter/jobs/${job.id}`}
              className="font-medium text-gray-900 truncate group-hover:text-blue-600"
            >
              {job.title}
            </Link>
            {/* <StatusBadge status={job.status} /> */}
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Created {new Date(job.created_at).toLocaleDateString()}</span>
            {applicationCount > 0 && (
              <span>
                • {applicationCount} application
                {applicationCount !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
        {/* <ChevronRightIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-600 flex-shrink-0" /> */}
      </div>
    </div>
  );
};

const ApplicationItem = ({ application }) => {
  return (
    <div
      // href={`/dashboard/recruiter/applications/${application.id}`}
      className="block px-6 py-4 hover:bg-gray-50 transition-colors group"
    >
      <div className="flex justify-between items-start">
        <div className="flex-1 flex justify-between min-w-0">
          {/* <div className="flex items-center gap-2 mb-1"> */}
          <h3 className="font-medium text-gray-900 group-hover:text-blue-600">
            {application.candidate_profile?.first_name}{" "}
            {application.candidate_profile?.last_name}
          </h3>
          {/* <StatusBadge status={application.application_status} size="sm" /> */}
          {/* </div> */}
          <div className=" items-center gap-2 mb-1">
            <p className="text-sm text-gray-600 truncate mb-1">
              {application.job_posting?.title}
            </p>
            <div className="text-xs text-gray-500">
              Applied {new Date(application.applied_at).toLocaleDateString()} at{" "}
              {new Date(application.applied_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        </div>
        {/* <ChevronRightIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-600 flex-shrink-0" /> */}
      </div>
    </div>
  );
};

const QuickLink = ({ href, icon, label, badge, badgeColor = "gray" }) => {
  const badgeColors = {
    gray: "bg-gray-100 text-gray-700",
    blue: "bg-blue-100 text-blue-700",
    green: "bg-green-100 text-green-700",
    purple: "bg-purple-100 text-purple-700",
  };

  return (
    <Link
      href={href}
      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors group"
    >
      <div className="flex items-center gap-3">
        <div className="text-gray-500 group-hover:text-blue-600">{icon}</div>
        <span className="font-medium text-gray-700 group-hover:text-blue-600">
          {label}
        </span>
      </div>
      {badge !== undefined && (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${badgeColors[badgeColor]}`}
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
