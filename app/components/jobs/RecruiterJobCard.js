"use client";

import dayjs from "dayjs";
import {
  EyeIcon,
  PencilSquareIcon,
  ChartBarIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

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
//   onAnalytics,
}) {
  const isClosingSoon =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

  const status = STATUS[job.status];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col justify-between hover:shadow-lg transition-all">
      
      {/* TOP */}
      <div>
        <div className="flex justify-between items-start">
          <Link
      href={`/dashboard/recruiter/jobs/${job.id}`} className="font-semibold text-lg text-gray-900 flex items-center gap-2">
            {job.title}
            {/* {job.is_featured && (
              <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded-full">
                Featured
              </span>
            )} */}
          </Link>

          <span className={`px-3 py-1 text-xs rounded-full ${status.color}`}>
            {status.label}
          </span>
        </div>

        {/* META */}
        <div className="mt-2 text-sm text-gray-500 flex flex-wrap gap-3">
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
        <div className="flex flex-wrap gap-3 mt-3 text-xs">
          {job.experience_min !== null && (
            <span className="px-3 py-1 bg-gray-100 rounded-full text-gray-600">
              {job.experience_min}
              {job.experience_max ? ` - ${job.experience_max}` : "+"} yrs
            </span>
          )}

          {job.salary_min && job.salary_max && (
            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full font-medium">
              ₹{job.salary_min} – {job.salary_max}
              {job.salary_period === "monthly" ? "/mo" : "/yr"}
            </span>
          )}

          {job.openings_count && (
            <span className="px-3 py-1 bg-gray-100 rounded-full">
              {job.openings_count} openings
            </span>
          )}

          {isClosingSoon && (
            <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full">
              Closing Soon
            </span>
          )}
        </div>

        {/* DESCRIPTION */}
        <p className="text-sm text-gray-600 mt-4 line-clamp-3">
          {job.description || "No description provided"}
        </p>

        {/* SIGNALS */}
        <div className="flex gap-2 mt-4 text-xs text-gray-600">
          {job.ai_interview_enabled && (
            <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-4xl border border-gray-100">
              <SparklesIcon className="w-4 h-4 text-purple-600" />
              AI Interview
            </span>
          )}

          <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-4xl border border-gray-100">
            {job.views_count} views
          </span>

          <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-4xl border border-gray-100">
            {applicantsCount} applicants
          </span>
        </div>
      </div>

      {/* FOOTER */}
      <div className="flex justify-between items-center pt-4 mt-6 border-t border-gray-200">
        <span className="text-xs text-gray-400">
          Posted {dayjs(job.created_at).fromNow()}
        </span>

        <div className="flex gap-2">
          {/* <button
            onClick={onAnalytics}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="View Analytics"
          >
            <ChartBarIcon className="w-5 h-5 text-gray-600" />
          </button> */}

          <button
            onClick={onView}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="View Job"
          >
            <EyeIcon className="w-5 h-5 text-gray-600" />
          </button>

          <button
            onClick={onEdit}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Edit Job"
          >
            <PencilSquareIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
