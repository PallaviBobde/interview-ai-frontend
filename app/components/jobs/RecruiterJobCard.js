"use client";

import dayjs from "dayjs";
import Link from "next/link";
import {
  EyeIcon,
  PencilSquareIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

const STATUS = {
  open: {
    label: "Open",
    color: "bg-green-100 text-green-700",
  },
  draft: {
    label: "Draft",
    color: "bg-gray-100 text-gray-700",
  },
  closed: {
    label: "Closed",
    color: "bg-red-100 text-red-700",
  },
};

export default function RecruiterJobCard({
  job,
  applicantsCount = 0,
  onView,
  onEdit,
}) {
  const isClosingSoon =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

  const status = STATUS[job.status];

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-6 flex flex-col justify-between transition hover:shadow-sm">
      {/* TOP */}
      <div>
        {/* TITLE + STATUS */}
        <div className="flex justify-between items-start mb-3">
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}`}
            className="text-left"
          >
            <h3 className="text-lg font-semibold text-gray-900 leading-snug hover:underline capitalize">
              {job.title}
            </h3>
          </Link>

          {status && (
            <span
              className={`px-2 py-1 text-xs rounded-full font-medium ${status.color}`}
            >
              {status.label}
            </span>
          )}
        </div>

        {/* META */}
        <div className="mt-1 text-sm text-gray-500 flex flex-wrap gap-3">
          <span>{job.location || "Remote"}</span>

          {job.work_mode && (
            <span className="capitalize">{job.work_mode}</span>
          )}

          {job.employment_type && (
            <span className="capitalize">
              {job.employment_type.replace("_", " ")}
            </span>
          )}
        </div>

        {/* TAGS */}
        <div className="flex flex-wrap gap-2 mt-3 text-xs">
          {job.experience_min !== null && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">
              {job.experience_min}
              {job.experience_max ? `–${job.experience_max}` : "+"} yrs
            </span>
          )}

          {job.salary_min && job.salary_max && (
            <span className="px-3 py-1 rounded-full bg-[#39b7fb]/10 text-[#39b7fb] font-medium">
              ₹{job.salary_min}–{job.salary_max}
              {job.salary_period === "monthly" ? "/mo" : "/yr"}
            </span>
          )}

          {job.openings_count && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">
              {job.openings_count} openings
            </span>
          )}

          {isClosingSoon && (
            <span className="px-3 py-1 rounded-full bg-red-100 text-red-700">
              Closes soon
            </span>
          )}
        </div>

        {/* DESCRIPTION */}
        <p className="mt-4 text-sm text-gray-600 line-clamp-3">
          {job.description || "No description provided"}
        </p>

        {/* SIGNALS */}
        <div className="flex flex-wrap gap-2 mt-4 text-xs text-gray-600">
          {job.ai_interview_enabled && (
            <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#39b7fb]/10 text-[#39b7fb]">
              <SparklesIcon className="w-4 h-4" />
              AI Interview
            </span>
          )}

          <span className="px-2 py-1 rounded-full bg-gray-50 border border-gray-100">
            {job.views_count ?? 0} views
          </span>

          <span className="px-2 py-1 rounded-full bg-gray-50 border border-gray-100">
            {applicantsCount} applicants
          </span>
        </div>
      </div>

      {/* FOOTER */}
      <div className="flex justify-between items-center pt-4 mt-6 border-t border-gray-100">
        <span className="text-xs text-gray-400">
          Posted {dayjs(job.created_at).fromNow()}
        </span>

        <div className="flex gap-2">
          <button
            onClick={onView}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            title="View Job"
          >
            <EyeIcon className="w-5 h-5 text-gray-600" />
          </button>

          <button
            onClick={onEdit}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            title="Edit Job"
          >
            <PencilSquareIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
