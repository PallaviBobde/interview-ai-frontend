"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";
import JobDetailsModal from "../../../components/jobs/JobDetailsModal";
import Button from "../../../components/ui/Button";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-blue-100 text-blue-800 border-blue-200",
    shortlisted: "bg-yellow-100 text-yellow-800 border-yellow-200",
    rejected: "bg-red-100 text-red-800 border-red-200",
    hired: "bg-green-100 text-green-800 border-green-200",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full border ${
        map[status] || "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

/* ---------------- PAGE ---------------- */
export default function CandidateApplicationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("all");
  const [fetching, setFetching] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [expandedAppId, setExpandedAppId] = useState(null);

  /* ---------- AUTH GUARD ---------- */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/applications"
      );
    }
  }, [user, loading, router]);

  /* ---------- LOAD APPLICATIONS ---------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setFetching(true);

      const { data } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          screening_answers,
          job_posting (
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
            screening_questions
          )
        `
        )
        .eq("candidate_id", user.id)
        .order("applied_at", { ascending: false });

      setApplications(data || []);
      setFetching(false);
    };

    load();
  }, [user]);

  /* ---------- FILTER ---------- */
  const filtered = useMemo(() => {
    return status === "all"
      ? applications
      : applications.filter((a) => a.application_status === status);
  }, [applications, status]);

  const rowBg = {
    applied: "bg-blue-50/40",
    shortlisted: "bg-yellow-50/40",
    rejected: "bg-red-50/40",
    hired: "bg-green-50/40",
  };

  if (loading || fetching) {
    return (
      <Loader fullScreen role="candidate" text="Loading your applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-4">
        {/* ---------- HEADER ---------- */}
        <div>
          <h1 className="text-xl font-bold text-gray-900">My Applications</h1>
          <p className="text-sm text-gray-600">
            {applications.length} total applications
          </p>
        </div>

        {/* ---------- MAIN CARD ---------- */}
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
          {/* ---------- FILTERS ---------- */}
          <div className="px-4 md:px-4 py-3 border-b border-gray-200 flex flex-wrap gap-2">
            {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-1.5 rounded-sm text-sm font-medium transition ${
                  status === s
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {/* ---------- APPLICATION TABLE ---------- */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Job
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Location
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Applied On
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase border-r border-gray-200">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 bg-white">
                {filtered.map((app) => (
                  <>
                    <tr key={app.id} className="">
                      <td className="px-2 py-2  border-r border-gray-100">
                        <p className=" text-gray-700 hover:text-blue-600">
                          {app.job_posting.title}
                        </p>
                      </td>

                      <td className="px-2 py-2 text-sm text-gray-600 border-r border-gray-100">
                        {app.job_posting.location || "Remote"}
                      </td>

                      <td className="px-2 py-2 text-sm text-gray-600 capitalize border-r border-gray-100">
                        {app.job_posting.employment_type?.replace("_", " ")}
                      </td>

                      <td className="px-2 py-2 text-sm text-gray-600 border-r border-gray-100">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>

                      <td className="px-2 py-2 border-r border-gray-100">
                        <StatusBadge status={app.application_status} />
                      </td>

                      <td className="px-2 py-2 text-left space-x-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setSelectedJob({
                              ...app.job_posting,
                              screening_answers: app.screening_answers,
                            })
                          }
                          rightIcon={<ChevronRightIcon className="w-4 h-4"/>}
                        >
                          View Job
                        </Button>

                        {app.screening_answers?.length > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setExpandedAppId(
                                expandedAppId === app.id ? null : app.id
                              )
                            }
                            rightIcon={
                              expandedAppId === app.id ? (
                                <ChevronUpIcon className="w-4 h-4" />
                              ) : (
                                <ChevronDownIcon className="w-4 h-4" />
                              )
                            }
                          >
                            {expandedAppId === app.id
                              ? "Hide Answers"
                              : "Open Answers"}
                          </Button>
                        )}
                      </td>
                    </tr>

                    {/* ---------- EXPANDED SCREENING ANSWERS ---------- */}
                    {expandedAppId === app.id && (
                      <tr
                        className={` bg-gray-50 ${
                          rowBg[app.application_status]
                        }`}
                      >
                        <td colSpan={6} className="px-4 py-4">
                          <div className="space-y-3">
                            {app.screening_answers.map((item, index) => (
                              <div key={index}>
                                <p className="text-sm font-semibold text-gray-800">
                                   Que {index + 1}. {item.question}
                                </p>
                                <p className="text-sm text-gray-700 whitespace-pre-line">
                                  {item.answer || "No answer provided"}
                                </p>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>

            {/* ---------- EMPTY STATE ---------- */}
            {filtered.length === 0 && (
              <div className="p-12 text-center">
                <p className="text-lg font-medium text-gray-700">
                  No applications found
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Apply to jobs and track your progress here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------- JOB MODAL ---------- */}
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        viewOnly
      />
    </div>
  );
}
