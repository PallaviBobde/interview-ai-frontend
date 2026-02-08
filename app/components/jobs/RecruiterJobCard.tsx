"use client";

import dayjs from "dayjs";
import Link from "next/link";
import {
  EyeIcon,
  PencilSquareIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import Button from "../ui/Button";

const STATUS = {
  open: {
    label: "Open",
    color: "bg-green-50 text-green-500",
  },
  draft: {
    label: "Draft",
    color: "bg-gray-50 text-gray-500",
  },
  closed: {
    label: "Closed",
    color: "bg-red-50 text-red-500",
  },
};

export default function RecruiterJobCard({ job, onView, onEdit }) {
  const isClosingSoon =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

  const status = STATUS[job.status];

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-col justify-between transition hover:shadow-sm">
      {/* TOP */}
      <div>
        {/* TITLE + STATUS */}
        <div className="flex justify-between items-center mb-3">
          <Link
            href={`/dashboard/recruiter/jobs/${job.id}`}
            className="text-left"
          >
            <h3 className="text-md font-semibold text-gray-900 leading-snug hover:underline capitalize">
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
        <div className=" text-xs text-gray-500 flex flex-wrap">
          <div>{job.location || "Remote"}</div>
          {", "}
          <div>
            {job.work_mode && (
              <span className="capitalize italic">{job.work_mode}</span>
            )}
            ,{" "}
            {job.employment_type && (
              <span className="capitalize">
                {job.employment_type.replace("_", " ")}
              </span>
            )}
          </div>
        </div>

        {/* TAGS */}
        <div className="flex flex-wrap gap-2 mt-2 text-xs">
          {job.experience_min !== null && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">
              {job.experience_min}
              {job.experience_max ? ` – ${job.experience_max}` : "+"} yrs
            </span>
          )}

          {/* {job.salary_min && job.salary_max && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600 font-medium">
              ₹{job.salary_min}–{job.salary_max}
              {job.salary_period === "monthly" ? "/mo" : "/yr"}
            </span>
          )} */}

          {job.salary_min && job.salary_max && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600 font-medium">
              ₹
              {(
                (job.salary_period === "monthly"
                  ? job.salary_min * 12
                  : job.salary_min) / 100000
              ).toFixed(1)}
              {" - "}
              {(
                (job.salary_period === "monthly"
                  ? job.salary_max * 12
                  : job.salary_max) / 100000
              ).toFixed(1)}{" "}
              LPA
            </span>
          )}

          {job.openings_count && (
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">
              {job.openings_count} openings
            </span>
          )}

          {isClosingSoon && (
            <span className="px-3 py-1 rounded-full bg-red-50 text-red-400">
              Closes soon
            </span>
          )}
        </div>

        {/* DESCRIPTION */}
        <p className="mt-2 text-xs text-gray-600 line-clamp-2">
          {job.description || "No description provided"}
        </p>

        {/* SIGNALS */}
        {/* <div className="flex flex-wrap gap-2 mt-4 text-xs text-gray-600">
          {job.ai_interview_enabled && (
            <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-gray-50 border border-gray-100">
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
        </div> */}
      </div>

      {/* FOOTER */}
      <div className="flex justify-between items-center mt-2 border-t border-gray-100 pt-2">
        <span className="text-xs text-gray-400">
          Posted {dayjs(job.created_at).fromNow()}
        </span>

        <div className="flex gap-2">
          <Button
            onClick={onView}
            variant="secondary"
            leftIcon={<EyeIcon className="w-5 h-5 text-[#39b7fb]" />}
          >
            View Job
          </Button>
          <Button
            onClick={onEdit}
            variant="secondary"
            leftIcon={<PencilSquareIcon className="w-5 h-5 text-[#39b7fb]" />}
          >
            Edit Job
          </Button>
        </div>
      </div>
    </div>
  );
}
