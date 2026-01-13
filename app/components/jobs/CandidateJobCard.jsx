"use client";

import dayjs from "dayjs";
import Button from "../ui/Button";
import { ArrowRightIcon } from "@heroicons/react/24/outline";

export default function CandidateJobCard({
  job,
  isApplied = false,
  applying = false,
  onApply,
  onView,
  viewOnly = false,
}) {
  const isClosingSoon =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col justify-between hover:shadow-lg transition-all">
      {/* TOP */}
      <div>
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-lg text-gray-900">{job.title}</h3>

          {job.is_featured && (
            <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded-full">
              Featured
            </span>
          )}
        </div>

        {/* META */}
        <div className="mt-2 text-sm text-gray-500 flex flex-wrap gap-3">
          <span>{job.location || "Remote"}</span>

          {job.work_mode && <span className="capitalize">{job.work_mode}</span>}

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

          {isClosingSoon && (
            <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full">
              Closes Soon
            </span>
          )}
        </div>

        {/* DESCRIPTION */}
        <p className="text-sm text-gray-600 mt-4 line-clamp-3">
          {job.description}
        </p>
      </div>

      {/* FOOTER */}
      <div className="flex justify-between items-center pt-4 mt-6 border-t">
        <span className="text-xs text-gray-400">
          Posted {dayjs(job.created_at).fromNow()}
        </span>

        {viewOnly ? (
          <Button
            onClick={onView}
            rightIcon={<ArrowRightIcon className="w-4 h-4" />}
            variant="secondary"
          >
            View details
          </Button>
        ) : (
          <>
            {isApplied ? (
              <span className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg">
                Applied
              </span>
            ) : (
              <Button
                onClick={onApply}
                disabled={applying}
                rightIcon={<ArrowRightIcon className="w-4 h-4" />}
              >
                {applying ? "Applying..." : "Apply"}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
