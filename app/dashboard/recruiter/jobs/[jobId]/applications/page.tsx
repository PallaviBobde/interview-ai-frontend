"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../../../../lib/supabaseClient";
import {
  InformationCircleIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../../../components/common/Loader";
import { createPortal } from "react-dom";

/* ---------------- STATUS BADGE ---------------- */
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

/* ---------------- MATCH LOGIC ---------------- */
const normalizeSkillNames = (skills = []) => {
  // candidate skills are objects: { name, experience_years }
  if (!Array.isArray(skills)) return [];

  return skills
    .map((s) =>
      typeof s === "string"
        ? s.toLowerCase().trim()
        : s?.name?.toLowerCase().trim(),
    )
    .filter(Boolean);
};

const calculateMatch = (job, app) => {
  if (!job) return 0;

  const required = normalizeSkillNames(job.skills_required || []);
  const optional = normalizeSkillNames(job.skills_optional || []);
  const candidate = normalizeSkillNames(app.candidate_profile?.skills || []);

  // REQUIRED skills
  const requiredMatched = required.filter((s) => candidate.includes(s));
  const requiredScore = required.length
    ? requiredMatched.length / required.length
    : 1;

  // OPTIONAL skills
  const optionalMatched = optional.filter((s) => candidate.includes(s));
  const optionalScore = optional.length
    ? optionalMatched.length / optional.length
    : 0;

  // EXPERIENCE
  const expScore = job.experience_min
    ? Math.min(
        (app.candidate_profile?.experience_years || 0) / job.experience_min,
        1,
      )
    : 1;

  // SCREENING
  const screeningAnswered =
    job.screening_questions?.filter((q) =>
      app.screening_answers?.some(
        (a) => a.question === q.question && a.answer?.trim(),
      ),
    ).length || 0;

  const screeningScore = job.screening_questions?.length
    ? screeningAnswered / job.screening_questions.length
    : 1;

  return Math.round(
    (requiredScore * 0.45 +
      optionalScore * 0.15 +
      expScore * 0.2 +
      screeningScore * 0.2) *
      100,
  );
};

const getMatchBreakdown = (job, app) => {
  const required = normalizeSkillNames(job.skills_required || []);
  const optional = normalizeSkillNames(job.skills_optional || []);
  const candidate = normalizeSkillNames(app.candidate_profile?.skills || []);

  const requiredMatched = required.filter((s) => candidate.includes(s));
  const optionalMatched = optional.filter((s) => candidate.includes(s));

  const requiredRatio = required.length
    ? requiredMatched.length / required.length
    : 1;

  const optionalRatio = optional.length
    ? optionalMatched.length / optional.length
    : 0;

  const experienceRatio = job.experience_min
    ? Math.min(
        (app.candidate_profile?.experience_years || 0) / job.experience_min,
        1,
      )
    : 1;

  const screeningAnswered =
    job.screening_questions?.filter((q) =>
      app.screening_answers?.some(
        (a) => a.question === q.question && a.answer?.trim(),
      ),
    ).length || 0;

  const screeningRatio = job.screening_questions?.length
    ? screeningAnswered / job.screening_questions.length
    : 1;

  return [
    {
      label: "Required skills",
      weight: 45,
      ratio: requiredRatio,
    },
    {
      label: "Optional skills",
      weight: 15,
      ratio: optionalRatio,
    },
    {
      label: "Experience",
      weight: 20,
      ratio: experienceRatio,
    },
    {
      label: "Screening answers",
      weight: 20,
      ratio: screeningRatio,
    },
  ];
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

  const required = normalizeSkillNames(job.skills_required || []);
  const optional = normalizeSkillNames(job.skills_optional || []);
  const candidate = normalizeSkillNames(app.candidate_profile?.skills || []);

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

export default function JobApplicationsPage() {
  const { jobId: id } = useParams();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [openMatchId, setOpenMatchId] = useState(null);
  const [popupPos, setPopupPos] = useState(null);
  const [openScreeningId, setOpenScreeningId] = useState(null);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data: jobData } = await supabase
        .from("job_posting")
        .select(
          "id, title, screening_questions, skills_required, skills_optional, experience_min",
        )
        .eq("id", id)
        .single();

      const { data: apps } = await supabase
        .from("job_application")
        .select(
          `
          id,
          application_status,
          applied_at,
          screening_answers,
          candidate_profile (
            first_name,
            last_name,
            experience_years,
            skills,
            public_slug
          )
        `,
        )
        .eq("job_posting_id", id)
        .order("applied_at", { ascending: false });

      const normalizedJob = {
        ...jobData,
        skills_optional: Array.isArray(jobData.skills_optional)
          ? jobData.skills_optional
          : jobData.skills_optional
            ? Object.values(jobData.skills_optional)
            : [],
      };
      setJob(normalizedJob);

      setApplications(apps || []);
      setLoading(false);
    };

    load();
  }, [id]);

  /* ---------------- FILTER ---------------- */
  const filtered = applications.filter((a) => {
    const name = `${a.candidate_profile?.first_name || ""} ${
      a.candidate_profile?.last_name || ""
    }`.toLowerCase();

    return (
      (!search || name.includes(search.toLowerCase())) &&
      (status === "all" || a.application_status === status)
    );
  });

  /* ---------------- UPDATE STATUS ---------------- */
  const updateApplicationStatus = async (applicationId, newStatus) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? { ...app, application_status: newStatus }
          : app,
      ),
    );

    const { error } = await supabase
      .from("job_application")
      .update({
        application_status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (error) {
      console.error("Failed to update status:", error);
    }
  };

  useEffect(() => {
    const close = (e) => {
      if (e.target.closest("[data-match-popup]")) return;
      if (e.target.closest("[data-match-trigger]")) return;
      setOpenMatchId(null);
    };

    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const questions = job?.screening_questions || [];

  if (loading) {
    return (
      <Loader fullScreen role="recruiter" text="Loading job applications..." />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-500">
      <div className="max-w-7xl mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {job?.title}
            </h1>
            <p className="text-sm text-gray-500">
              {applications.length} total candidates
            </p>
          </div>

          <div className="relative w-full sm:w-72">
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

        {/* TABLE */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-visible">
          <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full text-sm border-separate border-spacing-0">
              <thead className="bg-white border-b border-gray-100 text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Candidate</th>
                  <th className="px-4 py-3 border-l border-gray-200">
                    Experience
                  </th>
                  <th className="px-4 py-3 border-l border-gray-200">Status</th>
                  <th className="px-4 py-3 border-l border-gray-200">Match</th>
                  {/* {questions.map((_, i) => (
                    <th key={i} className="px-4 py-3 border-l border-gray-200">
                      Q{i + 1}
                    </th>
                  ))} */}

                  <th className="px-4 py-3 border-l border-gray-200">
                    Screening
                  </th>

                  <th className="px-4 py-3 border-l border-gray-200">
                    Applied
                  </th>
                  <th className="px-4 py-3 border-l border-gray-200 text-center">
                    Shortlist
                  </th>
                  <th className="px-4 py-3 border-l border-gray-200 text-center">
                    Reject
                  </th>
                  <th className="px-4 py-3 border-l border-gray-200 text-center">
                    Hire
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filtered.map((app) => (
                  <>
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <Link
                          href={`/candidates/${app.candidate_profile?.public_slug}`}
                          target="_blank"
                          className="font-medium text-[#39b7fb] hover:underline"
                        >
                          {app.candidate_profile?.first_name}{" "}
                          {app.candidate_profile?.last_name}
                        </Link>

                        {job &&
                          (() => {
                            const details = getMatchDetails(job, app);
                            return (
                              <div className="text-xs text-gray-400 mt-1">
                                {app.candidate_profile?.experience_years ?? "—"}{" "}
                                yrs • {details.matchedRequired.length}/
                                {job.skills_required?.length || 0} skills •{" "}
                                {details.screeningAnswered}/
                                {job.screening_questions?.length || 0} answered
                              </div>
                            );
                          })()}
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200">
                        {app.candidate_profile?.experience_years ?? "—"} yrs
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200">
                        <StatusBadge status={app.application_status} />
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200 relative">
                        {!job ? (
                          <span className="text-gray-400">—</span>
                        ) : (
                          (() => {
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
                                          {details.matchedRequired.map((s) => (
                                            <span
                                              key={s}
                                              className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full"
                                            >
                                              {s}
                                            </span>
                                          ))}

                                          {details.missingRequired.map((s) => (
                                            <span
                                              key={s}
                                              className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full"
                                            >
                                              {s}
                                            </span>
                                          ))}
                                        </div>

                                        <p className="mt-1 text-[11px]">
                                          {details.matchedRequired.length ===
                                          job.skills_required.length ? (
                                            <span className="text-green-600 font-medium">
                                              All required skills matched
                                            </span>
                                          ) : (
                                            <span className="text-red-600 font-medium">
                                              Missing{" "}
                                              {details.missingRequired.length}{" "}
                                              required skill
                                              {details.missingRequired.length >
                                              1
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

                                            {details.matchedOptional.length >
                                            0 ? (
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
                                              <p className="text-green-700 font-medium text-[11px]">
                                                Above requirement •{" "}
                                                {candidateExp} yrs (required{" "}
                                                {requiredExp})
                                              </p>
                                            );
                                          }

                                          if (candidateExp === requiredExp) {
                                            return (
                                              <p className="text-yellow-700 font-medium text-[11px]">
                                                Meets requirement •{" "}
                                                {candidateExp} yrs
                                              </p>
                                            );
                                          }

                                          return (
                                            <p className="text-red-700 font-medium text-[11px]">
                                              Below requirement • {candidateExp}{" "}
                                              yrs (required {requiredExp})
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
                                          {job.screening_questions?.length || 0}{" "}
                                          answered
                                          {details.screeningAnswered ===
                                          job.screening_questions?.length ? (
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
                                      <div className="my-3 border-t border-dashed" />

                                      {/* FORMULA */}
                                      {job.skills_optional.length === 0 ? (
                                        <p className="text-[11px] text-gray-400 leading-snug">
                                          Final score = Required skills (45%) +
                                          Experience (20%) + Screening responses
                                          (20%)
                                        </p>
                                      ) : (
                                        <p className="text-[11px] text-gray-400 leading-snug">
                                          Final score = Required skills (45%) +
                                          Optional skills (15%) + Experience
                                          (20%) + Screening responses (20%)
                                        </p>
                                      )}
                                    </div>,

                                    document.body,
                                  )}
                              </div>
                            );
                          })()
                        )}
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200">
                        {(() => {
                          const answered =
                            app.screening_answers?.filter((a) =>
                              a.answer?.trim(),
                            ).length || 0;
                          const total = job.screening_questions?.length || 0;

                          if (total === 0) {
                            return (
                              <span className="text-gray-400 text-xs">—</span>
                            );
                          }

                          return (
                            <button
                              onClick={() =>
                                setOpenScreeningId(
                                  openScreeningId === app.id ? null : app.id,
                                )
                              }
                              className="flex items-center gap-2 text-xs text-[#39b7fb] hover:underline"
                            >
                              <span className="font-medium">
                                {answered}/{total}
                              </span>
                              <span className="text-gray-400">answered</span>
                            </button>
                          );
                        })()}
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200 text-center">
                        <input
                          type="checkbox"
                          checked={app.application_status === "shortlisted"}
                          disabled={app.application_status !== "applied"}
                          onChange={() =>
                            updateApplicationStatus(app.id, "shortlisted")
                          }
                          className="h-4 w-4 accent-[#39b7fb]"
                        />
                      </td>

                      <td className="px-4 py-4 border-l border-gray-200 text-center">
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

                      <td className="px-4 py-4 border-l border-gray-200 text-center">
                        <input
                          type="checkbox"
                          checked={app.application_status === "hired"}
                          disabled={app.application_status !== "shortlisted"}
                          onChange={() =>
                            updateApplicationStatus(app.id, "hired")
                          }
                          className="h-4 w-4 accent-[#39b7fb]"
                        />
                      </td>
                    </tr>

                    {openScreeningId === app.id && (
                      <tr className="bg-gray-50">
                        <td colSpan={9} className="px-6 py-4 text-sm">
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
                  </>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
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
