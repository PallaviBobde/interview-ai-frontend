"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  InformationCircleIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import Button from "../../../components/ui/Button";
import { calculateMatch } from "@/lib/matchUtils";
import { createPortal } from "react-dom";

const StatusBadge = ({ status }) => {
  const map = {
    applied: "bg-[#39b7fb]/20 text-[#39b7fb]",
    shortlisted: "bg-yellow-50 text-yellow-700",
    rejected: "bg-red-50 text-red-600",
    hired: "bg-green-50 text-green-600",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-medium rounded-full ${map[status]}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

const CircularProgress = ({ value, size = 36 }) => {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle
        cx="18"
        cy="18"
        r={radius}
        stroke="#e5e7eb"
        strokeWidth="4"
        fill="none"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        stroke={value >= 75 ? "#22c55e" : value >= 50 ? "#eab308" : "#ef4444"}
        strokeWidth="4"
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
};

const getMatchDetails = (job, app) => {
  if (!job) {
    return {
      matchedRequired: [],
      missingRequired: [],
      matchedOptional: [],
      screeningAnswered: 0,
    };
  }

  const normalize = (skills = []) =>
    skills
      .map((s) =>
        typeof s === "string"
          ? s.toLowerCase().trim()
          : s?.name?.toLowerCase().trim(),
      )
      .filter(Boolean);

  const required = normalize(job.skills_required || []);
  const optional = normalize(job.skills_optional || []);
  const candidate = normalize(app.candidate_profile?.skills || []);

  return {
    matchedRequired: required.filter((s) => candidate.includes(s)),
    missingRequired: required.filter((s) => !candidate.includes(s)),
    matchedOptional: optional.filter((s) => candidate.includes(s)),
    screeningAnswered:
      job.screening_questions?.filter((q) =>
        app.screening_answers?.some(
          (a) => a.question === q.question && a.answer?.trim(),
        ),
      ).length || 0,
  };
};

export default function RecruiterApplicationsPage() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [openMatchId, setOpenMatchId] = useState(null);
  const [popupPos, setPopupPos] = useState(null);
  const [openScreeningId, setOpenScreeningId] = useState(null);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select(
          "id,title,screening_questions,skills_required,skills_optional,experience_min",
        )

        .eq("created_by_recruiter_id", user.id);

      const jobIds = jobsData?.map((j) => j.id) || [];

      const { data: applications } = jobIds.length
        ? await supabase
            .from("job_application")
            .select(
              `
              id,
              application_status,
              applied_at,
              screening_answers,
              job_posting_id,
              candidate_profile (
                first_name,
                last_name,
                experience_years,
                skills,
                public_slug
              )
            `,
            )
            .in("job_posting_id", jobIds)
            .order("applied_at", { ascending: false })
        : { data: [] };

      const grouped = jobsData.map((job) => ({
        ...job,
        applications: applications.filter((a) => a.job_posting_id === job.id),
      }));

      setJobs(grouped.filter((j) => j.applications.length > 0));
      setLoading(false);
    };

    load();
  }, [user]);

  /* ---------------- UPDATE STATUS ---------------- */
  const updateApplicationStatus = async (applicationId, newStatus) => {
    if (newStatus === "shortlisted") {
      const res = await fetch("/api/recruiter/shortlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
        body: JSON.stringify({ application_id: applicationId }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to shortlist");
        return;
      }
    } else {
      await supabase
        .from("job_application")
        .update({
          application_status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", applicationId);
    }

    // Optimistic UI update
    setJobs((prev) =>
      prev.map((job) => ({
        ...job,
        applications: job.applications.map((app) =>
          app.id === applicationId
            ? { ...app, application_status: newStatus }
            : app,
        ),
      })),
    );
  };

  const totalApplications = useMemo(
    () => jobs.reduce((sum, j) => sum + j.applications.length, 0),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    return jobs
      .map((job) => {
        const filteredApplications = job.applications.filter((a) => {
          const name = `${a.candidate_profile?.first_name || ""} ${
            a.candidate_profile?.last_name || ""
          }`.toLowerCase();

          return (
            (status === "all" || a.application_status === status) &&
            (!search || name.includes(search.toLowerCase()))
          );
        });

        return {
          ...job,
          applications: filteredApplications,
        };
      })
      .filter((job) => job.applications.length > 0);
  }, [jobs, search, status]);

  useEffect(() => {
    const close = (e) => {
      if (e.target.closest("[data-match-popup]")) return;
      if (e.target.closest("[data-match-trigger]")) return;
      setOpenMatchId(null);
    };

    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Applications
            </h1>
            <p className="text-sm text-gray-500">
              {totalApplications} total candidates
            </p>
          </div>

          <div className="relative w-full sm:w-72 bg-white">
            <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              placeholder="Search candidate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>
        </div>

        {/* STATUS FILTER */}
        <div className="flex gap-6 border-b border-gray-100">
          {["all", "applied", "shortlisted", "rejected", "hired"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`pb-3 text-sm font-medium transition border-b-2 ${
                status === s
                  ? "border-[#39b7fb] text-[#39b7fb]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {/* JOB SECTIONS */}
        <div className="space-y-4">
          {loading && (
            <div className="animate-pulse space-y-4">
              <div className="h-32 bg-white border border-gray-100 rounded-xl" />
              <div className="h-32 bg-white border border-gray-100 rounded-xl" />
            </div>
          )}
          {!loading &&
            filteredJobs.map((job) => {
            const questions = job.screening_questions || [];

            const visibleApplications = job.applications.slice(0, 5);
            const hasMore = job.applications.length > 5;

            return (
              <div
                key={job.id}
                className="bg-white border border-gray-100 rounded-xl overflow-hidden"
              >
                {/* JOB HEADER */}
                <a
                  href={`/dashboard/recruiter/jobs/${job.id}`}
                  className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between"
                >
                  <Link href={`/dashboard/recruiter/jobs/${job.id}`}>
                    <h3 className="font-semibold text-gray-900">{job.title}</h3>
                    <p className="text-sm text-gray-500">
                      {job.applications.length} applications
                    </p>
                  </Link>

                  <div className="flex items-center gap-3">
                    <Button
                      href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                      variant="link"
                    >
                      View all →
                    </Button>
                  </div>
                </a>

                {/* TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-separate border-spacing-0">
                    <thead className="bg-white border-b border-gray-100 text-gray-500">
                      <tr className="border-b border-gray-100">
                        <th className="px-4 py-3 text-left">Candidate</th>

                        <th className="px-4 py-3 border-l border-gray-100">
                          Experience
                        </th>
                        <th className="px-4 py-3 border-l border-gray-100">
                          Status
                        </th>
                        <th className="px-4 py-3 border-l border-gray-100">
                          Match
                        </th>

                        {/* {questions.map((_, i) => (
                          <th
                            key={i}
                            className="px-4 py-3 border-l border-gray-100"
                          >
                            Q{i + 1}
                          </th>
                        ))} */}

                        <th className="px-4 py-3 border-l border-gray-100">
                          Screening
                        </th>

                        <th className="px-4 py-3 border-l border-gray-100">
                          Applied
                        </th>

                        <th className="px-4 py-3 border-l border-gray-100 text-center">
                          Shortlist
                        </th>
                        <th className="px-4 py-3 border-l border-gray-100 text-center">
                          Reject
                        </th>
                        <th className="px-4 py-3 border-l border-gray-100 text-center">
                          Hire
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y">
                      {visibleApplications.slice(0, 3).map((app) => (
                        <Fragment key={app.id}>
                          <tr className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-medium">
                              <Link
                                href={`/candidates/${app.candidate_profile?.public_slug}`}
                                target="_blank"
                                className="text-[#39b7fb] hover:underline"
                              >
                                {app.candidate_profile?.first_name}{" "}
                                {app.candidate_profile?.last_name}
                              </Link>
                            </td>

                            <td className="px-4 py-4 border-l border-gray-100">
                              {app.candidate_profile?.experience_years ?? "—"}{" "}
                              yrs
                            </td>

                            <td className="px-4 py-4 border-l border-gray-100">
                              <StatusBadge status={app.application_status} />
                            </td>

                            <td className="px-4 py-4 border-l border-gray-100 relative">
                              {(() => {
                                const match = calculateMatch(job, app);
                                const details = getMatchDetails(job, app);
                                const isOpen = openMatchId === app.id;

                                return (
                                  <div className="flex items-center gap-2">
                                    {/* CIRCULAR PROGRESS */}
                                    <div className="relative">
                                      <CircularProgress value={match} />
                                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium text-gray-700">
                                        {match}%
                                      </span>
                                    </div>

                                    {/* LABEL */}
                                    <span
                                      className={`text-xs font-medium ${
                                        match >= 75
                                          ? "text-green-600"
                                          : match >= 50
                                            ? "text-yellow-600"
                                            : "text-red-600"
                                      }`}
                                    >
                                      {match >= 75
                                        ? "Strong"
                                        : match >= 50
                                          ? "Partial"
                                          : "Low"}
                                    </span>

                                    {/* INFO ICON */}
                                    <button
                                      data-match-trigger
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const rect =
                                          e.currentTarget.getBoundingClientRect();

                                        setPopupPos({
                                          top: rect.bottom + 8,
                                          left: rect.left,
                                        });

                                        setOpenMatchId(app.id);
                                      }}
                                    >
                                      <InformationCircleIcon className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                                    </button>

                                    {/* POPUP */}
                                    {isOpen &&
                                      popupPos &&
                                      createPortal(
                                        <div
                                          className="fixed z-[9999] w-80 bg-white border border-gray-200 rounded-xl shadow-lg p-4 text-xs text-gray-700"
                                          style={{
                                            top: popupPos.top,
                                            left: popupPos.left,
                                          }}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {/* HEADER */}
                                          <p className="font-semibold text-gray-900 mb-3">
                                            Match score breakdown
                                          </p>

                                          {/* REQUIRED SKILLS */}
                                          <div className="mb-3">
                                            <p className="font-medium text-gray-800 mb-1">
                                              Required skills
                                            </p>

                                            <div className="flex flex-wrap gap-1">
                                              {details.matchedRequired.map(
                                                (s) => (
                                                  <span
                                                    key={s}
                                                    className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full"
                                                  >
                                                    {s}
                                                  </span>
                                                ),
                                              )}

                                              {details.missingRequired.map(
                                                (s) => (
                                                  <span
                                                    key={s}
                                                    className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full"
                                                  >
                                                    {s}
                                                  </span>
                                                ),
                                              )}
                                            </div>

                                            <p className="mt-1 text-[11px]">
                                              {details.matchedRequired
                                                .length ===
                                              job.skills_required.length ? (
                                                <span className="text-green-600 font-medium">
                                                  All required skills matched
                                                </span>
                                              ) : (
                                                <span className="text-red-600 font-medium">
                                                  Missing{" "}
                                                  {
                                                    details.missingRequired
                                                      .length
                                                  }{" "}
                                                  required skill
                                                  {details.missingRequired
                                                    .length > 1
                                                    ? "s"
                                                    : ""}
                                                </span>
                                              )}
                                            </p>
                                          </div>

                                          {/* OPTIONAL SKILLS */}

                                          {/* OPTIONAL SKILLS (only if job has them) */}
                                          {Array.isArray(job.skills_optional) &&
                                            job.skills_optional.length > 0 && (
                                              <div className="mb-3">
                                                <p className="font-medium text-gray-800 mb-1">
                                                  Optional skills
                                                </p>

                                                {details.matchedOptional
                                                  .length > 0 ? (
                                                  <div className="flex flex-wrap gap-1">
                                                    {details.matchedOptional.map(
                                                      (s) => (
                                                        <span
                                                          key={s}
                                                          className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full"
                                                        >
                                                          {s}
                                                        </span>
                                                      ),
                                                    )}
                                                  </div>
                                                ) : (
                                                  <p className="text-[11px] text-gray-400">
                                                    No optional skills matched
                                                  </p>
                                                )}
                                              </div>
                                            )}

                                          {/* EXPERIENCE */}
                                          <div className="mb-3">
                                            <p className="font-medium text-gray-800 mb-1">
                                              Experience
                                            </p>

                                            {(() => {
                                              const candidateExp =
                                                app.candidate_profile
                                                  ?.experience_years ?? 0;
                                              const requiredExp =
                                                job.experience_min ?? 0;

                                              if (candidateExp > requiredExp) {
                                                return (
                                                  <p className="text-green-600 font-medium text-[11px]">
                                                    {candidateExp} yrs (required{" "}
                                                    {requiredExp})
                                                  </p>
                                                );
                                              }

                                              if (
                                                candidateExp === requiredExp
                                              ) {
                                                return (
                                                  <p className="text-yellow-700 font-medium text-[11px]">
                                                    {candidateExp} yrs
                                                  </p>
                                                );
                                              }

                                              return (
                                                <p className="text-red-700 font-medium text-[11px]">
                                                  {candidateExp} yrs (required{" "}
                                                  {requiredExp})
                                                </p>
                                              );
                                            })()}
                                          </div>

                                          {/* SCREENING */}
                                          <div className="mb-3">
                                            <p className="font-medium text-gray-800 mb-1">
                                              Screening questions
                                            </p>

                                            <p className="text-[11px]">
                                              {details.screeningAnswered}/
                                              {job.screening_questions
                                                ?.length || 0}{" "}
                                              answered
                                              {details.screeningAnswered ===
                                              job.screening_questions
                                                ?.length ? (
                                                <span className="ml-1 text-green-600 font-medium">
                                                  (All answered)
                                                </span>
                                              ) : (
                                                <span className="ml-1 text-yellow-600 font-medium">
                                                  (Partial)
                                                </span>
                                              )}
                                            </p>
                                          </div>

                                          {/* DIVIDER */}
                                          <div className="my-3 border-t border-dashed border-gray-100" />

                                          {/* FORMULA */}
                                          {job.skills_optional.length === 0 ? (
                                            <p className="text-[11px] text-gray-400 leading-snug">
                                              Final score = Required skills
                                              (45%) + Experience (20%) +
                                              Screening responses (20%)
                                            </p>
                                          ) : (
                                            <p className="text-[11px] text-gray-400 leading-snug">
                                              Final score = Required skills
                                              (45%) + Optional skills (15%) +
                                              Experience (20%) + Screening
                                              responses (20%)
                                            </p>
                                          )}
                                        </div>,
                                        document.body,
                                      )}
                                  </div>
                                );
                              })()}
                            </td>

                            {/* {questions.map((q, idx) => {
                            const answer = app.screening_answers?.find(
                              (a) => a.question === q.question,
                            )?.answer;
                            return (
                              <td
                                key={idx}
                                className="px-4 py-4 border-l border-gray-100 max-w-[220px] truncate"
                              >
                                {answer || "—"}
                              </td>
                            );
                          })} */}

                            {/* <td className="px-4 py-4 border-l border-gray-100">
                            {(() => {
                              const answered =
                                app.screening_answers?.filter((a) =>
                                  a.answer?.trim(),
                                ).length || 0;
                              const total =
                                job.screening_questions?.length || 0;

                              return total === 0 ? (
                                <span className="text-gray-400 text-xs">—</span>
                              ) : (
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-medium">
                                    {answered}/{total}
                                  </span>
                                  <span className="text-gray-400">
                                    answered
                                  </span>
                                </div>
                              );
                            })()}
                          </td> */}

                            <td className="px-4 py-4 border-l border-gray-100">
                              {(() => {
                                const answered =
                                  app.screening_answers?.filter((a) =>
                                    a.answer?.trim(),
                                  ).length || 0;
                                const total =
                                  job.screening_questions?.length || 0;

                                if (total === 0) {
                                  return (
                                    <span className="text-gray-400 text-xs">
                                      —
                                    </span>
                                  );
                                }

                                return (
                                  <button
                                    onClick={() =>
                                      setOpenScreeningId(
                                        openScreeningId === app.id
                                          ? null
                                          : app.id,
                                      )
                                    }
                                    className="flex items-center gap-2 text-xs text-[#39b7fb] hover:underline"
                                  >
                                    <span className="font-medium">
                                      {answered}/{total}
                                    </span>
                                    <span className="text-gray-400">
                                      answered
                                    </span>
                                  </button>
                                );
                              })()}
                            </td>

                            <td className="px-4 py-4 border-l border-gray-100">
                              {new Date(app.applied_at).toLocaleDateString()}
                            </td>

                            {/* SHORTLIST */}
                            <td className="px-4 py-4 border-l border-gray-100">
                              <input
                                type="checkbox"
                                checked={
                                  app.application_status === "shortlisted"
                                }
                                disabled={app.application_status !== "applied"}
                                onChange={() =>
                                  updateApplicationStatus(app.id, "shortlisted")
                                }
                                className="h-4 w-4 accent-[#39b7fb]"
                              />
                            </td>

                            {/* REJECT */}
                            <td className="px-4 py-4 border-l border-gray-100">
                              <input
                                type="checkbox"
                                checked={app.application_status === "rejected"}
                                disabled={
                                  app.application_status === "rejected" ||
                                  app.application_status === "hired"
                                }
                                onChange={() =>
                                  updateApplicationStatus(app.id, "rejected")
                                }
                                className="h-4 w-4 accent-[#39b7fb]"
                              />
                            </td>

                            {/* HIRE */}
                            <td className="px-4 py-4 border-l border-gray-100">
                              <input
                                type="checkbox"
                                checked={app.application_status === "hired"}
                                disabled={
                                  app.application_status !== "shortlisted"
                                }
                                onChange={() =>
                                  updateApplicationStatus(app.id, "hired")
                                }
                                className="h-4 w-4 accent-[#39b7fb]"
                              />
                            </td>
                          </tr>

                          {openScreeningId === app.id && (
                            <tr className="bg-gray-50">
                              <td colSpan={100} className="px-6 py-4 text-sm">
                                <div className="space-y-3">
                                  {job.screening_questions.map((q, i) => {
                                    const answer = app.screening_answers?.find(
                                      (a) => a.question === q.question,
                                    )?.answer;

                                    return (
                                      <div key={i}>
                                        <p className="font-medium text-gray-800">
                                          Q{i + 1}. {q.question}
                                        </p>
                                        <p className="mt-1 text-gray-600 text-sm">
                                          {answer || "—"}
                                        </p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
            })
          }
          {!loading && filteredJobs.length === 0 && (
            <div className="bg-white border border-dashed border-gray-200 rounded-xl py-16 text-center">
              <p className="text-sm text-gray-600">No applications found</p>
              <p className="mt-1 text-xs text-gray-400">
                Try adjusting filters or search
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
