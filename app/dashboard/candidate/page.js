"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
import Loader from "@/app/components/common/Loader";
// import Loader from '@/components/common/Loader';

/* ============================
   CANDIDATE DASHBOARD
============================ */
export default function CandidateDashboard() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState(new Set());
  const [fetching, setFetching] = useState(true);
  const [profile, setProfile] = useState(null);

  /* ============================
     AUTH GUARD
  ============================ */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate"
      );
    }
  }, [user, loading, router]);

  /* ============================
     FETCH DATA
  ============================ */
  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setFetching(true);

      const { data: profileData } = await supabase
        .from("candidate_profile")
        .select("first_name, last_name")
        .eq("user_id", user.id)
        .single();

      setProfile(profileData);

      // Open jobs
      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id, title, location, employment_type")
        .eq("status", "open")
        .order("created_at", { ascending: false });

      // Applied jobs
      const { data: applied } = await supabase
        .from("job_application")
        .select("job_posting_id")
        .eq("candidate_id", user.id);

      setJobs(jobsData || []);
      setAppliedJobs(new Set(applied?.map((a) => a.job_posting_id)));
      setFetching(false);
    };

    fetchData();
  }, [user]);

  /* ============================
     DERIVED DATA
  ============================ */
  const recommendedJobs = useMemo(() => {
    return jobs.filter((job) => !appliedJobs.has(job.id)).slice(0, 5);
  }, [jobs, appliedJobs]);

  /* ============================
     LOADING
  ============================ */
  if (loading || fetching) {
    return (
      <Loader fullScreen role="candidate" text="Loading your dashboard..." />
    );
  }

  /* ============================
     UI
  ============================ */
  return (
    <div className="min-h-screen bg-gray-50 px-2 py-2">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* CANDIDATE INFO */}
        <div className="bg-white border rounded-2xl p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Hi{profile?.first_name ? `, ${profile.first_name}` : ""} 👋
            </h2>

            <p className="text-sm text-gray-600 mt-1">{user.email}</p>

            <span className="inline-block mt-2 px-3 py-1 text-xs rounded-full bg-green-100 text-green-700">
              Candidate
            </span>
          </div>

          <Link
            href="/dashboard/candidate/profile"
            className="text-sm text-blue-600 hover:underline"
          >
            Edit profile
          </Link>
        </div>

        {/* STATS */}
        <div className="grid sm:grid-cols-2 gap-6">
          <StatCard
            label="Applications Submitted"
            value={appliedJobs.size}
            href="/dashboard/candidate/applications"
          />
          <StatCard
            label="New Jobs Available"
            value={recommendedJobs.length}
            href="/dashboard/candidate/jobs"
          />
        </div>

        {/* RECOMMENDED JOBS */}
        <div className="bg-white border rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Recommended Jobs
            </h2>
            <Link
              href="/dashboard/candidate/jobs"
              className="text-sm text-blue-600 hover:underline"
            >
              View all
            </Link>
          </div>

          {recommendedJobs.length === 0 ? (
            <p className="text-gray-500">
              🎉 You’ve applied to all available jobs.
            </p>
          ) : (
            <ul className="space-y-3">
              {recommendedJobs.map((job) => (
                <li
                  key={job.id}
                  className="flex justify-between items-center border rounded-xl p-4 hover:bg-gray-50 transition"
                >
                  <div>
                    <p className="font-medium text-gray-900">{job.title}</p>
                    <p className="text-sm text-gray-600">
                      {job.location || "Remote"} ·{" "}
                      {job.employment_type?.replace("_", " ")}
                    </p>
                  </div>

                  <Link
                    href={`/jobs/${job.id}`}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    View
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* QUICK ACTIONS */}
        <div className="flex gap-4 flex-wrap">
          <Link
            href="/dashboard/candidate/jobs"
            className="px-6 py-3 bg-gray-900 text-white rounded-xl hover:bg-black"
          >
            Browse All Jobs
          </Link>
          <Link
            href="/dashboard/candidate/applications"
            className="px-6 py-3 border border-gray-500 rounded-xl hover:bg-gray-100 text-gray-500"
          >
            My Applications
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ============================
   UI HELPERS
============================ */

function StatCard({ label, value, href }) {
  return (
    <Link
      href={href}
      className="bg-white border rounded-2xl p-6 hover:shadow-sm transition"
    >
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
    </Link>
  );
}
