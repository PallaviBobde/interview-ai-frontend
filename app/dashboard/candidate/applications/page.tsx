"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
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
const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    applied: "bg-[#b9e5ff] text-[#1e9fe6]",
    shortlisted: "bg-yellow-100 text-yellow-700",
    rejected: "bg-red-100 text-red-700",
    hired: "bg-green-100 text-green-700",
  };

  return (
    <span
      className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
        map[status] || "bg-gray-100 text-gray-600"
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

  const [applications, setApplications] = useState<any[]>([]);
  const [status, setStatus] = useState("all");
  const [fetching, setFetching] = useState(true);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);

  /* ---------- AUTH GUARD ---------- */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        "/auth/login?role=candidate&redirect=/dashboard/candidate/applications",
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
            created_at,
            screening_questions
          )
        `,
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

  if (loading || fetching) {
    return (
      <Loader fullScreen text="Loading your applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
        {/* HEADER */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
          <p className="text-sm text-gray-600">
            {applications.length} total applications
          </p>
        </div>

        {/* MAIN CARD */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          {/* FILTERS */}
          <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap gap-2">
            {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                  status === s
                    ? "bg-[#b9e5ff] text-[#1e9fe6]"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-x-auto">
          {/* EMPTY */}
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-gray-700">
                No applications found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Apply to jobs to track them here
              </p>
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3 text-left">Role(Location)</th>
                  <th className="px-5 py-3 text-left">Type</th>
                  <th className="px-5 py-3 text-left">Applied</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filtered.map((app) => (
                  <Fragment key={app.id}>
                    <tr className="hover:bg-gray-50 transition">
                      <td>
                        <div className="px-5 font-semibold text-gray-900 capitalize">
                          {app.job_posting.title}
                        </div>
                        <div className="px-5 text-gray-500">
                          {app.job_posting.location || "Remote"}
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-600 capitalize">
                        {app.job_posting.employment_type?.replace("_", " ")}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={app.application_status} />
                      </td>

                      <td className="px-5 py-4 text-right space-x-2">
                        {app.screening_answers?.length > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setExpandedAppId(
                                expandedAppId === app.id ? null : app.id,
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
                            {expandedAppId === app.id ? "Hide" : "Answers"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setSelectedJob({
                              ...app.job_posting,
                              screening_answers: app.screening_answers,
                            })
                          }
                          rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                        >
                          View
                        </Button>
                      </td>
                    </tr>

                    {expandedAppId === app.id && (
                      <tr className="bg-gray-50">
                        <td colSpan={6} className="px-6 py-6">
                          <div className="space-y-6">
                            {app.screening_answers.map(
                              (item: any, index: number) => (
                                <div key={index} className="space-y-3">
                                  {/* QUESTION (LEFT / SYSTEM) */}
                                  <div className="flex justify-start">
                                    <div className="max-w-[75%] rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-800">
                                      <p className="text-xs font-semibold text-gray-500 mb-1">
                                        Question {index + 1}
                                      </p>
                                      <p>{item.question}</p>
                                    </div>
                                  </div>

                                  {/* ANSWER (RIGHT / USER) */}
                                  <div className="flex justify-end">
                                    <div className="max-w-[75%] rounded-xl bg-[#39b7fb] px-4 py-3 text-sm text-white">
                                      <p className="text-xs font-semibold opacity-80 mb-1 text-right">
                                        Your answer
                                      </p>
                                      <p className="whitespace-pre-line">
                                        {item.answer || "No answer provided"}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ),
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* JOB MODAL */}
      <JobDetailsModal
        open={!!selectedJob}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        viewOnly
        onApply={()=>{}}
      />
    </div>
  );
}
