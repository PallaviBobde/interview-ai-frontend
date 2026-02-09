"use client";

import {
  BuildingOfficeIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Modal from "../common/Modal";
import Button from "../ui/Button";
import Link from "next/link";
import Image from "next/image";

dayjs.extend(relativeTime);

export default function JobDetailsModal({
  open,
  onClose,
  job,
  onApply,
  isApplied = false,
  applying = false,
  viewOnly = false,
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});

  if (!job) return null;

  const company = job.company;

  const hasScreening =
    Array.isArray(job.screening_questions) &&
    job.screening_questions.length > 0;

  const isScreeningComplete =
    !hasScreening ||
    job.screening_questions.every(
      (_: any, i: number) => answers[i]?.trim().length > 0,
    );

  const handleApply = () => {
    if (!isScreeningComplete) return;
    onApply?.(hasScreening ? answers : undefined);
  };

  /* -------- SALARY HELPERS (LPA) -------- */

  const toLPA = (value: number) => (value / 100000).toFixed(1);

  const minAnnual =
    job.salary_period === "monthly" ? job.salary_min * 12 : job.salary_min;

  const maxAnnual =
    job.salary_period === "monthly" ? job.salary_max * 12 : job.salary_max;

  const salaryLPA =
    job.salary_min && job.salary_max
      ? `${toLPA(minAnnual)} – ${toLPA(maxAnnual)} LPA`
      : null;

  return (
    <Modal open={open} onClose={onClose} title="">
      <div className="max-h-[90vh] overflow-y-auto px-2">
        {/* HERO */}
        <div className="bg-white rounded-2xl p-4 border mb-6">
          <h1 className="text-3xl font-semibold text-gray-900">{job.title}</h1>

          <div className="mt-2 text-sm text-gray-500">
            {company?.name} • {job.location || "Remote"} • Posted{" "}
            {dayjs(job.created_at).fromNow()}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {salaryLPA && <Pill>₹ {salaryLPA}</Pill>}

            {job.experience_min !== null && (
              <Pill>
                {job.experience_min}
                {job.experience_max ? ` – ${job.experience_max}` : "+"} yrs
                experience
              </Pill>
            )}

            {job.employment_type && (
              <Pill>{job.employment_type.replace("_", " ")}</Pill>
            )}
          </div>

          {!viewOnly && (
            <div className="mt-6 flex flex-col gap-2">
              <Button
                onClick={handleApply}
                disabled={applying || !isScreeningComplete}
                className="px-8 py-3 text-base"
              >
                {applying ? "Applying…" : "Apply for this role"}
              </Button>

              {!isScreeningComplete && (
                <p className="text-xs text-yellow-500 text-center">
                  Answer screening questions below, to apply for this role.
                </p>
              )}
            </div>
          )}

          {isApplied && (
            <div className="mt-4 flex items-center gap-2 text-green-600">
              <CheckCircleIcon className="w-5 h-5" />
              You’ve already applied
            </div>
          )}
        </div>

        {/* CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT */}
          <div className="lg:col-span-2 space-y-10">
            <Section title="About the role">
              <p className="text-sm leading-relaxed whitespace-pre-line text-gray-600">
                {job.description}
              </p>
            </Section>

            <Skills job={job} />

            {/* SCREENING */}
            {hasScreening && (
              <Section title="A few quick questions">
                {/* IMPORTANCE EXPLANATION */}
                <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <div className="flex gap-2">
                    <InformationCircleIcon className="w-5 h-5 text-blue-500 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Why we ask this
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        These answers are reviewed by the hiring team before
                        interviews. They help shortlist candidates faster.
                        <br />
                        <span className="italic">
                          2–3 sentences are enough. Bullet points work.
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  {job.screening_questions.map((q: any, i: number) => (
                    <div key={i}>
                      <label className="text-sm font-medium text-gray-900">
                        {i + 1}. {q.question}
                      </label>

                      {!viewOnly && (
                        <textarea
                          rows={3}
                          value={answers[i] || ""}
                          onChange={(e) =>
                            setAnswers({
                              ...answers,
                              [i]: e.target.value,
                            })
                          }
                          placeholder="Write a short, clear answer…"
                          className="mt-2 w-full rounded-xl border border-gray-200 p-3 focus:ring-2 focus:ring-[#39b7fb] text-gray-500"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>

          {/* RIGHT */}
          <div className="space-y-4">
            <Section title="About the company">
              <div className="flex gap-3">
                {company?.logo_url && (
                  <Image
                    src={company.logo_url}
                    alt={company.name}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-12 w-12 rounded-xl object-contain border bg-white"
                  />
                )}

                <div>
                  <p className="font-medium text-gray-900">{company?.name}</p>
                  <p className="text-xs text-gray-500">
                    {company?.description}
                  </p>
                  <Link
                    href={company?.website || ""}
                    className="text-[#39b7fb] text-xs underline"
                  >
                    {company?.website}
                  </Link>
                </div>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- UI PRIMITIVES ---------------- */

const Section = ({ title, children }: any) => (
  <section>
    <h3 className="text-sm font-semibold mb-2 text-gray-900">{title}</h3>
    {children}
  </section>
);

const Pill = ({ children }: any) => (
  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 text-sm text-gray-700">
    {children}
  </span>
);

const Skills = ({ job }: any) => (
  <Section title="Skills">
    <div className="flex flex-wrap gap-2">
      {[...(job.skills_required || []), ...(job.skills_optional || [])].map(
        (skill: string, i: number) => (
          <span
            key={i}
            className="px-3 py-1 rounded-full bg-[#39b7fb]/10 text-[#39b7fb] text-xs"
          >
            {skill}
          </span>
        ),
      )}
    </div>
  </Section>
);
