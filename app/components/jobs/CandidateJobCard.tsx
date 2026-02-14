"use client";

import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import Button from "../ui/Button";
import {
  ArrowRightIcon,
  BuildingOffice2Icon,
  ClockIcon,
  SparklesIcon,
  CheckCircleIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";

export default function CandidateJobCard({
  job,
  isApplied = false,
  applying = false,
  onApply = () => {},
  viewOnly = false,
}) {
  const router = useRouter();
  const company = job.company;

  const isClosingSoon =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day") <= 7;

  const daysUntilDeadline =
    job.application_deadline &&
    dayjs(job.application_deadline).diff(dayjs(), "day");

  const goToJob = (e) => {
    e?.stopPropagation();
    router.push(`/jobs/${job.id}`);
  };

  const goToCompany = (e) => {
    e.stopPropagation();
    router.push(`/companies/${company?.id}`);
  };

  const formatSalary = () => {
    if (!job.salary_min || !job.salary_max) return null;

    const yearlyMin =
      job.salary_period === "monthly" ? job.salary_min * 12 : job.salary_min;
    const yearlyMax =
      job.salary_period === "monthly" ? job.salary_max * 12 : job.salary_max;

    return `₹${(yearlyMin / 100000).toFixed(1)} - ${(yearlyMax / 100000).toFixed(1)} LPA`;
  };

  const isClosed =
    job.application_deadline &&
    dayjs(job.application_deadline).isBefore(dayjs(), "day");

  // if (isClosed) return null;

  return (
    <>
      <article
        className={`
          group relative overflow-hidden bg-white rounded-xl border border-gray-200
          transition-all duration-200
          hover:border-gray-300 hover:shadow-lg hover:-translate-y-0.5
        `}
        onClick={goToJob}
      >
        {/* Featured Badge */}
        {job.is_featured && (
          <div className="absolute top-0 right-0 z-10">
            <div className="px-2 py-1 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-bl-lg">
              <div className="flex items-center gap-1.5">
                <SparklesIcon className="w-3 h-3 text-amber-600 flex-shrink-0" />
                <span className="text-xs text-amber-700 font-medium tracking-wide whitespace-nowrap">
                  Featured
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Closing Soon Badge */}
        {!isClosed && isClosingSoon && (
          <div className="absolute top-0 left-0 z-10">
            <div className="px-2 py-1 bg-gradient-to-r from-rose-50 to-pink-50 rounded-br-lg">
              <div className="flex items-center gap-1.5">
                <ClockIcon className="w-3 h-3 text-rose-600 flex-shrink-0" />
                <span className="text-xs text-rose-700 font-medium tracking-wide whitespace-nowrap">
                  {daysUntilDeadline <= 0
                    ? "Closes Today"
                    : `Closes in ${daysUntilDeadline}d`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Deadline Badge */}
        {job.application_deadline && (
          <div className="absolute top-0 left-0 z-10">
            <div
              className={`px-2 py-1 rounded-br-lg ${
                isClosed
                  ? "bg-gradient-to-r from-gray-100 to-gray-200"
                  : "bg-gradient-to-r from-rose-50 to-pink-50"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <ClockIcon
                  className={`w-3 h-3 flex-shrink-0 ${
                    isClosed ? "text-gray-600" : "text-rose-600"
                  }`}
                />
                <span
                  className={`text-xs font-medium tracking-wide whitespace-nowrap ${
                    isClosed ? "text-gray-700" : "text-rose-700"
                  }`}
                >
                  {isClosed
                    ? "Closed"
                    : daysUntilDeadline <= 0
                      ? "Closes Today"
                      : `Closes in ${daysUntilDeadline}d`}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3">
                {/* Company Logo */}
                <button
                  onClick={goToCompany}
                  className="flex-shrink-0 relative group/logo"
                >
                  {company?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={company.logo_url}
                      alt={company.name}
                      className="h-12 w-12 rounded-xl object-cover border border-gray-200 bg-white group-hover/logo:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 flex items-center justify-center group-hover/logo:scale-105 transition-transform duration-200">
                      <BuildingOffice2Icon className="h-6 w-6 text-gray-400" />
                    </div>
                  )}
                </button>

                {/* Company Info */}
                <div className="min-w-0 flex justify-content-center flex-col">
                  <button
                    onClick={goToCompany}
                    className="text-left group/company"
                  >
                    <h3 className="text-sm font-semibold text-gray-700 line-clamp-1 break-words group-hover/company:underline transition-colors">
                      {company?.name || "Company"}
                    </h3>
                  </button>
                  {company?.description && (
                    <p className="text-xs text-gray-500 line-clamp-1">
                      {company.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Job Title */}
              <div className="group/title ">
                <h2 className="text-lg font-semibold text-gray-900 line-clamp-2 break-words group-hover/title:text-[#39b7fb] transition-colors mb-2">
                  {job.title}
                </h2>
              </div>
            </div>
          </div>

          {/* Meta Info - Updated with better icons */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-4">
            {job.experience_min !== null && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {/* <UserIcon className="w-4 h-4 text-gray-400" /> */}
                <span className="font-medium text-gray-700">
                  {job.experience_min}
                </span>
                {job.experience_max ? `– ${job.experience_max}` : "+"} yrs
              </span>
            )}

            {job.salary_min && job.salary_max && (
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {/* <CurrencyRupeeIcon className="w-4 h-4 text-gray-400" /> */}
                <span className="font-medium text-gray-700">
                  {formatSalary()}
                </span>
              </span>
            )}

            {job.work_mode && (
              <span className="flex items-center gap-1.5 whitespace-nowrap capitalize">
                {/* <BriefcaseIcon className="w-4 h-4 text-gray-400" /> */}
                {job.work_mode}
              </span>
            )}

            {job.employment_type && (
              <span className="flex items-center gap-1.5 whitespace-nowrap capitalize">
                {job.employment_type.replace("_", " ")}
              </span>
            )}
          </div>

          {/* Description */}
          {job.description && (
            <p className="text-sm text-gray-600 line-clamp-2 break-words mb-4">
              {job.description}
            </p>
          )}

          {/* Timeline & Stats - NEW SECTION: Separated from CTA */}
          <div className="flex items-center justify-between mb-2 pt-2 border-t border-gray-100">
            {/* Posted Date */}
            <div className="flex items-center text-sm text-gray-500">
              {/* <CalendarDaysIcon className="w-4 h-4" /> */}
              <span>Posted {dayjs(job.created_at).fromNow()}</span>
            </div>

            {/* View Count / Stats - Optional */}
            {job.view_count && (
              <div className="flex items-center gap-1.5 text-sm text-gray-500">
                <EyeIcon className="w-4 h-4" />
                <span>{job.view_count} views</span>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className=" mb-4" />

          {/* Bottom Section: Deadline & CTA - Restructured */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Deadline Info - Now has its own section */}
            {job.application_deadline && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200">
                  {/* <ClockIcon className="w-4 h-4 text-gray-500" /> */}
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500">Apply before</span>
                    <span className="font-medium text-gray-900">
                      {dayjs(job.application_deadline).format("MMM D, YYYY")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* CTA Buttons - Clean and prominent */}
            <div
              className="flex items-center justify-end gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              {viewOnly ? (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={goToJob}
                    variant="secondary"
                    className="group/btn flex items-center gap-2"
                  >
                    <span>View details</span>
                    <ArrowRightIcon className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
                  </Button>
                </div>
              ) : isApplied ? (
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircleIcon className="w-5 h-5" />
                    <span className="font-medium">Applied</span>
                  </div>
                  <Link
                    href={"/dashboard/candidate/applications"}
                    className="text-xs text-[#39b7fb]  hover:underline transition-colors"
                  >
                    View application status →
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col items-end gap-2">
                  {isClosed ? (
                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gray-100 text-gray-600 border border-gray-200">
                      <ClockIcon className="w-5 h-5" />
                      <span className="font-medium">Applications Closed</span>
                    </div>
                  ) : (
                    <Button
                      onClick={onApply}
                      disabled={applying}
                      className="group/btn min-w-[140px]"
                      isLoading={applying}
                    >
                      {applying ? (
                        <span className="flex items-center gap-2">
                          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                          Applying...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Apply Now
                          <ArrowRightIcon className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                        </span>
                      )}
                    </Button>
                  )}
                  {job.application_deadline && (
                    <span className="text-xs text-gray-500 hidden sm:block">
                      {isClosingSoon && daysUntilDeadline > 0 && (
                        <span className="text-rose-600 font-medium">
                          ⚠️ Only {daysUntilDeadline} day
                          {daysUntilDeadline !== 1 ? "s" : ""} left
                        </span>
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    </>
  );
}
