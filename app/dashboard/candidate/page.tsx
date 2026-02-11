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
        "/auth/login?role=candidate&redirect=/dashboard/candidate",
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
  `,
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      const activePendingInterviews = (interviewData || [])
        .filter((row) => {
          const interview = row.job_posting?.[0]?.job_interview?.[0];
          return interview && interview.status === "active";
        })
        .filter((row) => {
          const attempt = row.interview_attempt?.[0];
          return !attempt || attempt.status !== "completed";
        });

      setInterviews(activePendingInterviews);

      setProfile(profileData);
      setJobs(jobsData || []);
      setAppliedJobs(new Set(applied?.map((a) => a.job_posting_id)));

      setFetching(false);
    };

    fetchData();
  }, [user]);

  const stats = useMemo(() => {
    const recommended = jobs.filter((j) => !appliedJobs.has(j.id));
    const assigned = interviews.filter(
      (i) => i.job_posting?.[0]?.job_interview?.[0],
    );
    const completed = assigned.filter(
      (i) => i.interview_attempt?.[0]?.status === "completed",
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
    return <Loader fullScreen text="Loading your dashboard..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/60 max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back{profile?.first_name ? `, ${profile.first_name}` : ""}
          </h1>
          <p className="text-gray-600 text-sm">
            Track your applications and complete AI interviews
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>

      {/* METRICS */}
      <div className="bg-white p-5 rounded-xl border border-gray-100">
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
          {interviews.length !== 0 && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Pending AI Interviews
                  </h2>
                  <p className="text-sm text-gray-600">
                    Complete them to boost your chances
                  </p>
                </div>

                <Button
                  href="/dashboard/candidate/interviews"
                  variant="secondary"
                  rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                >
                  View all
                </Button>
              </div>

              <div className="divide-y">
                {interviews.slice(0, 3).map((row) => {
                  const interview = row.job_posting?.[0]?.job_interview?.[0];
                  const attempt = row.interview_attempt?.[0];
                  const statusKey = attempt?.status || "not_started";

                  if (statusKey === "completed") return null;

                  const status = INTERVIEW_STATUS[statusKey];
                  return (
                    <div
                      key={row.id}
                      className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition group"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold text-gray-900 group-hover:text-[#39b7fb] transition truncate">
                            {row.job_posting.title}
                          </h3>

                          <span
                            className={`px-3 py-1 text-xs rounded-lg font-semibold ${status.color}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        <p className="text-sm text-gray-600">
                          {interview.interview_type} •{" "}
                          {interview.difficulty_level}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {interview.total_questions} Questions •{" "}
                          {interview.time_limit_min} min
                        </p>
                      </div>

                      <Button
                        href={`/interviews/${interview.id}?applicationId=${row.id}`}
                        target="_blank"
                        size="sm"
                        className="whitespace-nowrap"
                        rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                      >
                        {attempt ? "Resume" : "Start"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* RECOMMENDED JOBS */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Recommended Jobs
                </h2>
                <p className="text-sm text-gray-600">
                  Roles that match your profile
                </p>
              </div>

              <Button
                href="/dashboard/candidate/jobs"
                variant="secondary"
                rightIcon={<ChevronRightIcon className="w-4 h-4" />}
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
                    className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition group"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 group-hover:text-[#39b7fb] transition truncate">
                        {job.title}
                      </p>
                      <p className="text-sm text-gray-600">
                        {job.location || "Remote"} •{" "}
                        {job.employment_type?.replace("_", " ")}
                      </p>
                    </div>

                    <Button
                      href="/dashboard/candidate/jobs"
                      size="sm"
                      variant="primary"
                      rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Quick Links
                </h2>
                <p className="text-sm text-gray-600">
                  Frequently used actions
                </p>
              </div>
            </div>

            <QuickLink
              href="/dashboard/candidate/profile"
              label="My Profile"
              icon={<UserIcon className="w-5 h-5" />}
              badge={stats.completed}
            />
            <QuickLink
              href="/dashboard/candidate/applications"
              label="Applications"
              icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
              badge={stats.applications}
            />
            <QuickLink
              href="/dashboard/candidate/jobs"
              label="Browse Jobs"
              icon={<BriefcaseIcon className="w-5 h-5" />}
              badge={stats.recommended}
            />
            <QuickLink
              href="/dashboard/candidate/interviews"
              label="AI Interviews"
              icon={<SparklesIcon className="w-5 h-5" />}
              badge={stats.assigned}
            /> 
          </div>
        </div>
      </div>
    </div>
  );
}

const MetricCard = ({ title, value, subtitle, icon }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 bg-gray-100 rounded-xl text-gray-600">{icon}</div>
        <ArrowTrendingUpIcon className="w-4 h-4 text-gray-400" />
      </div>

      <div>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        <p className="text-sm font-medium text-gray-700">{title}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};

const QuickLink = ({ href, label, icon, badge }) => {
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
        <span className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 text-xs font-semibold">
          {badge}
        </span>
      )}
    </Link>
  );
};
