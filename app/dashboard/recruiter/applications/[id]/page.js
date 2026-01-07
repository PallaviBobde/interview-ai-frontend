"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import { CheckCircleIcon, XCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import Loader from "../../../../components/common/Loader";

/* ---------------- STATUS BADGE ---------------- */

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border border-blue-200",
    shortlisted: "bg-green-100 text-green-800 border border-green-200",
    rejected: "bg-red-100 text-red-800 border border-red-200",
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${map[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

/* ---------------- PAGE ---------------- */

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("job_application")
        .select(
          `
          *,
          candidate_profile (
            first_name,
            last_name,
            email,
            experience_years,
            bio
          ),
          job_posting (
            title
          )
        `
        )
        .eq("id", id)
        .single();

      setApplication(data);
      setLoading(false);
    };

    load();
  }, [id]);

  const updateStatus = async (status) => {
    setUpdating(true);
    await supabase
      .from("job_application")
      .update({ application_status: status })
      .eq("id", id);

    setApplication((prev) => ({ ...prev, application_status: status }));
    setUpdating(false);
  };

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading application..." />;
  }

  if (!application) {
    return <div className="p-10 text-center text-gray-500">Application not found.</div>;
  }

  const candidate = application.candidate_profile;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">

        {/* HEADER */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {candidate.first_name} {candidate.last_name}
            </h1>
            <p className="text-gray-600">
              Applied for {application.job_posting?.title}
            </p>
          </div>

          <StatusBadge status={application.application_status} />
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT */}
          <div className="lg:col-span-2 space-y-6">

            {/* Candidate Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
              <h2 className="font-semibold text-gray-900">Candidate Profile</h2>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Email</p>
                  <p className="font-medium text-gray-900">{candidate.email}</p>
                </div>
                <div>
                  <p className="text-gray-500">Experience</p>
                  <p className="font-medium text-gray-900">
                    {candidate.experience_years || "—"} years
                  </p>
                </div>
              </div>

              {candidate.bio && (
                <div>
                  <p className="text-gray-500 text-sm">Bio</p>
                  <p className="text-gray-700 mt-1">{candidate.bio}</p>
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Application Timeline</h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Applied</span>
                  <span className="text-gray-500">
                    {new Date(application.applied_at).toLocaleString()}
                  </span>
                </div>

                {application.application_status !== "applied" && (
                  <div className="flex justify-between">
                    <span>Status updated</span>
                    <span className="text-gray-500">Recently</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="space-y-6">

            {/* ACTIONS */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
              <h2 className="font-semibold text-gray-900">Actions</h2>

              <button
                disabled={updating}
                onClick={() => updateStatus("shortlisted")}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 transition"
              >
                <CheckCircleIcon className="w-5 h-5" />
                Shortlist
              </button>

              <button
                disabled={updating}
                onClick={() => updateStatus("rejected")}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
              >
                <XCircleIcon className="w-5 h-5" />
                Reject
              </button>

              <button
                onClick={() => router.push("/dashboard/recruiter/interviews")}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
              >
                <ClockIcon className="w-5 h-5" />
                View Interviews
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
