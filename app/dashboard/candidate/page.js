"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import {
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  SparklesIcon,
  ArrowTrendingUpIcon,
  ChevronRightIcon,
  UserIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../components/common/Loader";
import Button from "../../components/ui/Button";

const INTERVIEW_STATUS = {
  not_started: {
    label: "Not started",
    color: "bg-gray-100 text-gray-700",
  },
  started: {
    label: "Started",
    color: "bg-blue-100 text-blue-700",
  },
  in_progress: {
    label: "In progress",
    color: "bg-yellow-100 text-yellow-700",
  },
  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-700",
  },
};

export default function CandidateDashboard() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState(new Set());
  const [profile, setProfile] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate"
      );
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setFetching(true);

      const { data: profileData } = await supabase
        .from("candidate_profile")
        .select("first_name")
        .eq("user_id", user.id)
        .single();

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id, title, location, employment_type")
        .eq("status", "open");

      const { data: applied } = await supabase
        .from("job_application")
        .select("job_posting_id")
        .eq("candidate_id", user.id);

      const { data: interviewData, error } = await supabase
        .from("job_application")
        .select(
          `
    id,
    job_posting (
      title,
      job_interview (
        id,
        interview_type,
        difficulty_level,
        time_limit_min,
        total_questions,
        status
      )
    ),
    interview_attempt!left (
      id,
      status
    )
  `
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      // const activeInterviews = (interviewData || []).filter(
      //   (row) => row.job_posting?.job_interview?.status === "active"
      // );
      const activePendingInterviews = (interviewData || [])
        .filter((row) => row.job_posting?.job_interview?.status === "active")
        .filter((row) => {
          const attempt = row.interview_attempt?.[0];
          return !attempt || attempt.status !== "completed";
        });

      setInterviews(activePendingInterviews);

      // setInterviews(activeInterviews);

      setProfile(profileData);
      setJobs(jobsData || []);
      setAppliedJobs(new Set(applied?.map((a) => a.job_posting_id)));
      // setInterviews(interviewData || []);

      setFetching(false);
    };

    fetchData();
  }, [user]);

  // const activeInterviews = useMemo(
  //   () => interviews.filter((i) => i.job_interview),
  //   [interviews]
  // );

  const stats = useMemo(() => {
    const recommended = jobs.filter((j) => !appliedJobs.has(j.id));
    const assigned = interviews.filter((i) => i.job_interview);
    const completed = assigned.filter(
      (i) => i.interview_attempt?.[0]?.status === "completed"
    );

    return {
      applications: appliedJobs.size,
      recommended: recommended.length,
      assigned: assigned.length,
      completed: completed.length,
    };
  }, [jobs, appliedJobs, interviews]);

  const recommendedJobs = jobs
    .filter((j) => !appliedJobs.has(j.id))
    .slice(0, 5);

  if (loading || fetching) {
    return (
      <Loader fullScreen role="candidate" text="Loading your dashboard..." />
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Candidate Dashboard
          </h1>
          <p className="text-gray-600">
            Welcome back{profile?.first_name ? `, ${profile.first_name}` : ""}
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>

      {/* METRICS */}
      <div className="bg-white p-4 rounded-sm border border-gray-200">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Your Progress</h2>
          <p className="text-xs text-gray-500">
            Overview of your job search activity
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Applications"
            value={stats.applications}
            subtitle="Jobs you've applied to"
            icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
          />

          <MetricCard
            title="Jobs Available"
            value={stats.recommended}
            subtitle="Open roles matching you"
            icon={<BriefcaseIcon className="w-5 h-5" />}
          />

          <MetricCard
            title="AI Interviews"
            value={stats.assigned}
            subtitle="Pending interviews"
            icon={<SparklesIcon className="w-5 h-5" />}
          />

          <MetricCard
            title="Completed"
            value={stats.completed}
            subtitle="Interviews finished"
            icon={<ArrowTrendingUpIcon className="w-5 h-5" />}
          />
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-4">
          {interviews.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-200 rounded-sm py-12 text-center">
              <p className="text-sm text-gray-500">You’re all caught up!</p>
              <p className="mt-1 text-xs text-gray-400">
                No pending interviews at the moment
              </p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
              <div className="px-4 py-4 border-b flex items-center justify-between bg-gray-50">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">
                    Your Interviews
                  </h2>
                  <p className="text-xs text-gray-500">
                    Interviews waiting for your response
                  </p>
                </div>

                <Button
                  href="/dashboard/candidate/interviews"
                  variant="secondary"
                  size="sm"
                  rightIcon={<ChevronRightIcon className="w-4 h-4"/>}
                >
                  View all
                </Button>
              </div>

              <div className="divide-y">
                {interviews.slice(0, 3).map((row) => {
                  const interview = row.job_posting.job_interview;
                  const attempt = row.interview_attempt?.[0];
                  const statusKey = attempt?.status || "not_started";

                  if (statusKey === "completed") return null;

                  const status = INTERVIEW_STATUS[statusKey];
                  return (
                    <div
                      key={row.id}
                      className="px-4 py-4 flex items-center justify-between gap-4 hover:bg-gray-50 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900 truncate">
                            {row.job_posting.title}
                          </p>

                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium ${status.color}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-gray-500">
                          {interview.interview_type} ·{" "}
                          {interview.difficulty_level} ·{" "}
                          {interview.total_questions} questions ·{" "}
                          {interview.time_limit_min} min
                        </p>
                      </div>

                      <div className="shrink-0">
                        <Button
                          href={`/interviews/${interview.id}?applicationId=${row.id}`}
                          target="_blank"
                          size="sm"
                          variant={attempt ? "primary" : "outline"}
                          rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                        >
                          {attempt ? "Resume" : "Start"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* RECOMMENDED JOBS */}
          <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
            <div className="px-4 py-4 border-b flex items-center justify-between bg-gray-50">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">
                  Recommended Jobs
                </h2>
                <p className="text-xs text-gray-500">
                  Roles that match your profile
                </p>
              </div>

              <Button
                href="/dashboard/candidate/jobs"
                variant="secondary"
                size="sm"
                rightIcon={<ChevronRightIcon className="w-4 h-4"/>}
              >
                View all
              </Button>
            </div>

            {recommendedJobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-gray-500">You’re all caught up!</p>
                <p className="mt-1 text-xs text-gray-400">
                  You’ve applied to all currently open roles
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {recommendedJobs.map((job) => (
                  <div
                    key={job.id}
                    className="px-4 py-4 flex items-center justify-between gap-4
             hover:bg-gray-50 transition"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {job.title}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {job.location || "Remote"} ·{" "}
                        {job.employment_type?.replace("_", " ")}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <Button
                        href="/dashboard/candidate/jobs"
                        size="sm"
                        variant="primary"
                        rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                      >
                        View details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-gray-900">
                Quick Links
              </h2>
              <p className="text-xs text-gray-500">Frequently used actions</p>
            </div>

            <QuickLink
              href="/dashboard/candidate/profile"
              label="My Profile"
              icon={<UserIcon className="w-5 h-5" />}
            />
            <QuickLink
              href="/dashboard/candidate/applications"
              label="Applications"
              icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
            />
            <QuickLink
              href="/dashboard/candidate/jobs"
              label="Browse Jobs"
              icon={<BriefcaseIcon className="w-5 h-5" />}
            />
            <QuickLink
              href="/dashboard/candidate/interviews"
              label="AI Interviews"
              icon={<SparklesIcon className="w-5 h-5" />}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const MetricCard = ({ title, value, icon, subtitle }) => (
  <div
    className="
      bg-white border border-gray-200 rounded-lg
      p-5 flex items-center gap-4
      hover:shadow-sm transition
    "
  >
    {/* Icon */}
    <div className="shrink-0">
      <div
        className="
          w-10 h-10 flex items-center justify-center
          rounded-lg bg-gray-50 text-gray-600
        "
      >
        {icon}
      </div>
    </div>

    {/* Content */}
    <div className="min-w-0">
      <p className="mt-1 text-2xl font-semibold text-gray-900">
        {value}{" "}
        <span className="text-xs font-medium text-gray-500">{title}</span>{" "}
      </p>

      {subtitle && <p className="mt-0.5 text-xs text-gray-400">({subtitle})</p>}
    </div>
  </div>
);

const QuickLink = ({ href, label, icon }) => (
  <Link
    href={href}
    className="
      group flex items-center justify-between
      px-4 py-3 rounded-lg border border-gray-100 mb-1
      hover:border-gray-200 hover:bg-gray-50
      transition
    "
  >
    <div className="flex items-center gap-3">
      <span
        className="
        p-2 rounded-lg bg-gray-50 text-gray-600
        group-hover:bg-white group-hover:text-gray-900
        transition
      "
      >
        {icon}
      </span>

      <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
        {label}
      </span>
    </div>

    <ChevronRightIcon
      className="
      w-4 h-4 text-gray-700
      group-hover:text-gray-900
      transition
    "
    />
  </Link>
);
