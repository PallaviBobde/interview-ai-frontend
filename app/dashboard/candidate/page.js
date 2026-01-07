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
      router.replace("/auth/login?role=candidate&redirect=/dashboard/candidate");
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

      const { data: interviewData } = await supabase
        .from("job_application")
        .select(
          `
            id,
            job_posting ( title ),
            job_interview ( id ),
            interview_attempt ( id, status )
          `
        )
        .eq("candidate_id", user.id);

      setProfile(profileData);
      setJobs(jobsData || []);
      setAppliedJobs(new Set(applied?.map((a) => a.job_posting_id)));
      setInterviews(interviewData || []);

      setFetching(false);
    };

    fetchData();
  }, [user]);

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

  const recommendedJobs = jobs.filter((j) => !appliedJobs.has(j.id)).slice(0, 5);

  if (loading || fetching) {
    return <Loader fullScreen role="candidate" text="Loading your dashboard..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Candidate Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Welcome back{profile?.first_name ? `, ${profile.first_name}` : ""} 👋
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
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Progress</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard title="Applications" value={stats.applications} icon={<ClipboardDocumentListIcon />} />
          <MetricCard title="Jobs Available" value={stats.recommended} icon={<BriefcaseIcon />} />
          <MetricCard title="AI Interviews" value={stats.assigned} icon={<SparklesIcon />} />
          <MetricCard title="Completed" value={stats.completed} icon={<ArrowTrendingUpIcon />} />
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-6">
          {/* RECOMMENDED JOBS */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="font-semibold text-gray-900">Recommended Jobs</h2>
              <Link href="/dashboard/candidate/jobs" className="text-sm text-blue-600 flex items-center gap-1">
                View all <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>

            {recommendedJobs.length === 0 ? (
              <p className="p-6 text-gray-500">You have applied to all open jobs 🎉</p>
            ) : (
              <div className="divide-y">
                {recommendedJobs.map((job) => (
                  <div key={job.id} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50">
                    <div>
                      <p className="font-medium text-gray-900">{job.title}</p>
                      <p className="text-sm text-gray-500">
                        {job.location || "Remote"} · {job.employment_type?.replace("_", " ")}
                      </p>
                    </div>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      View
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {
            interviews.length > 0 && <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="font-semibold text-gray-900">AI Interviews</h2>
              <Link href="/dashboard/candidate/interviews" className="text-sm text-blue-600">
                View all
              </Link>
            </div>

            <div className="divide-y">
              {interviews.filter(i => i.job_interview).slice(0, 4).map((i) => {
                const attempt = i.interview_attempt?.[0];
                return (
                  <div key={i.id} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50">
                    <div>
                      <p className="font-medium text-gray-900">{i.job_posting?.title}</p>
                      <p className="text-sm text-gray-500">
                        {attempt ? `Status: ${attempt.status}` : "Not started"}
                      </p>
                    </div>
                    {attempt?.status === "completed" ? (
                      <Link href={`/dashboard/candidate/interviews/${attempt.id}/feedback`} className="text-green-600">
                        View Feedback
                      </Link>
                    ) : (
                      <Link
                        href={`/dashboard/candidate/applications/${i.id}/interview`}
                        className="px-4 py-2 bg-purple-600 text-white rounded-lg"
                      >
                        Start
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          }
        </div>

        <div className="space-y-6">
          <div className="bg-white border rounded-lg p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Quick Links</h2>
            <QuickLink href="/dashboard/candidate/profile" label="My Profile" icon={<UserIcon className="w-5 h-5" />} />
            <QuickLink href="/dashboard/candidate/applications" label="Applications" icon={<ClipboardDocumentListIcon className="w-5 h-5" />} />
            <QuickLink href="/dashboard/candidate/jobs" label="Browse Jobs" icon={<BriefcaseIcon className="w-5 h-5" />} />
            <QuickLink href="/dashboard/candidate/interviews" label="AI Interviews" icon={<SparklesIcon className="w-5 h-5" />} />
          </div>
        </div>
      </div>
    </div>
  );
}

const MetricCard = ({ title, value, icon }) => (
  <div className="bg-white border rounded-lg p-5">
    <div className="flex items-center justify-between mb-3">
      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">{icon}</div>
    </div>
    <p className="text-sm text-gray-600">{title}</p>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
  </div>
);

const QuickLink = ({ href, label, icon }) => (
  <Link href={href} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50">
    <div className="flex items-center gap-3 text-gray-700">
      {icon}
      <span className="font-medium">{label}</span>
    </div>
    <ChevronRightIcon className="w-4 h-4 text-gray-400" />
  </Link>
);
