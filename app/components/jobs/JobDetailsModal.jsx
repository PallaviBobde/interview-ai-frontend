"use client";

import {
  MapPinIcon,
  BriefcaseIcon,
  ClockIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Modal from "../common/Modal";
import Button from "../ui/Button";

dayjs.extend(relativeTime);

const STEPS = {
  DETAILS: "details",
  SCREENING: "screening",
};

export default function JobDetailsModal({
  open,
  onClose,
  job,
  onApply,
  isApplied = false,
  applying = false,
  viewOnly = false,
}) {
  const [step, setStep] = useState(STEPS.DETAILS);
  const [answers, setAnswers] = useState({});

  if (!job) return null;

  const company = job.company;

  const hasScreening =
    Array.isArray(job.screening_questions) &&
    job.screening_questions.length > 0;

  const isScreeningComplete =
    !hasScreening ||
    job.screening_questions.every((_, i) => answers[i]?.trim().length > 0);

  const handlePrimaryAction = () => {
    if (step === STEPS.DETAILS && hasScreening) {
      setStep(STEPS.SCREENING);
      return;
    }

    if (step === STEPS.SCREENING && !isScreeningComplete) return;

    onApply?.(step === STEPS.SCREENING ? answers : undefined);
    setAnswers({});
  };

  return (
    <Modal open={open} onClose={onClose} title="">
      <div className=" max-h-[90vh] flex flex-col text-gray-700">
        {/* PROGRESS */}
        {!viewOnly && hasScreening && (
          <div className="px-4 pt-4">
            <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full bg-blue-600 transition-all ${
                  step === STEPS.DETAILS ? "w-1/2" : "w-full"
                }`}
              />
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="px-4 pt-6 pb-4 border-b border-gray-200 space-y-4">
          {/* COMPANY */}
          <div className="flex items-center gap-3">
            {company?.logo_url ? (
              <img
                src={company.logo_url}
                alt={company.name}
                className="h-10 w-10 rounded-md object-contain border border-gray-200 bg-white"
              />
            ) : (
              <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center font-semibold text-gray-600">
                {company?.name?.[0] || "C"}
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-gray-900">
                {company?.name || "Company"}
              </p>
              <p className="text-xs text-gray-500">
                {company?.location || job.location || "Remote"}
              </p>
            </div>
          </div>

          {/* TITLE */}
          <h2 className="text-2xl font-semibold text-gray-900">
            {job.title}
          </h2>

          {/* META */}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <Meta icon={<MapPinIcon className="w-4 h-4" />}>
              {job.location || "Remote"}
            </Meta>

            {job.employment_type && (
              <Meta icon={<BriefcaseIcon className="w-4 h-4" />}>
                {job.employment_type.replace("_", " ")}
              </Meta>
            )}

            <Meta icon={<ClockIcon className="w-4 h-4" />}>
              Posted {dayjs(job.created_at).fromNow()}
            </Meta>
          </div>

          {/* PRIMARY CTA (TOP) */}
          {!viewOnly && !isApplied && step === STEPS.DETAILS && (
            <div className="flex justify-end">
              <Button
                onClick={handlePrimaryAction}
                rightIcon={<ArrowRightIcon className="h-4 w-4" />}
              >
                Apply Now
              </Button>
            </div>
          )}

          {viewOnly && !job?.screening_answers && (
            <button
              onClick={() => setStep(STEPS.SCREENING)}
              className="text-sm text-blue-600 hover:underline"
            >
              View screening questions
            </button>
          )}
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {step === STEPS.DETAILS && <JobDetails job={job} />}

          {step === STEPS.SCREENING && (
            <Screening
              questions={job.screening_questions}
              answers={answers}
              setAnswers={setAnswers}
              onBack={() => setStep(STEPS.DETAILS)}
              viewOnly={viewOnly}
            />
          )}
        </div>

        {/* FOOTER */}
        <div className="px-4 py-4 border-t border-gray-200 bg-white flex justify-between items-center">
          {isApplied && (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircleIcon className="w-5 h-5" />
              Applied
            </div>
          )}

          {!viewOnly && !isApplied && (
            <Button
              onClick={handlePrimaryAction}
              disabled={
                applying || (step === STEPS.SCREENING && !isScreeningComplete)
              }
              rightIcon={<ArrowRightIcon className="h-4 w-4" />}
            >
              {applying
                ? "Applying..."
                : step === STEPS.SCREENING
                ? "Submit Application"
                : "Apply Now"}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* -------------------- SECTIONS -------------------- */

const JobDetails = ({ job }) => (
  <>
    <section className="grid sm:grid-cols-3 gap-3">
      {job.experience_min !== null && (
        <Highlight label="Experience">
          {job.experience_min}
          {job.experience_max ? ` – ${job.experience_max}` : "+"} yrs
        </Highlight>
      )}

      {job.salary_min && job.salary_max && (
        <Highlight label="Salary">
          <CurrencyRupeeIcon className="w-4 h-4 inline mr-1" />
          {job.salary_min} – {job.salary_max}
        </Highlight>
      )}

      {job.openings_count && (
        <Highlight label="Openings">{job.openings_count}</Highlight>
      )}
    </section>

    <Skills job={job} />

    <section>
      <h3 className="text-sm font-semibold mb-2">About this role</h3>
      <p className="text-sm leading-relaxed whitespace-pre-line">
        {job.description}
      </p>
    </section>

    {!!job?.screening_answers && (
      <section>
        <h3 className="text-sm font-semibold mb-2">
          Screening answers
        </h3>

        {job.screening_answers.map((q, i) => (
          <div
            key={i}
            className="p-3 bg-gray-50 rounded-sm border border-gray-200 mb-2"
          >
            <p className="text-sm font-medium text-gray-800">
              {i + 1}. {q.question}
            </p>
            <p className="mt-2 text-sm text-gray-700 whitespace-pre-line">
              {q.answer}
            </p>
          </div>
        ))}
      </section>
    )}
  </>
);

const Screening = ({
  questions,
  answers,
  setAnswers,
  onBack,
  viewOnly = false,
}) => (
  <section className="space-y-4">
    <Button
      variant="outline"
      onClick={onBack}
      leftIcon={<ArrowLeftIcon className="w-4 h-4" />}
    >
      Back to job details
    </Button>

    <h3 className="font-semibold">Screening Questions</h3>

    {questions.map((q, i) => (
      <div key={i} className="space-y-2">
        {viewOnly ? (
          <div className="p-3 bg-gray-50 rounded-sm text-sm">
            {i + 1}. {q.question}
          </div>
        ) : (
          <>
            <label className="text-sm font-medium">{q.question}</label>
            <textarea
              rows={3}
              value={answers[i] || ""}
              onChange={(e) =>
                setAnswers({ ...answers, [i]: e.target.value })
              }
              className="w-full border border-gray-200 rounded-sm p-3 focus:ring-2 focus:ring-blue-500"
            />
          </>
        )}
      </div>
    ))}
  </section>
);

/* -------------------- HELPERS -------------------- */

const Meta = ({ icon, children }) => (
  <div className="flex items-center gap-2">
    {icon}
    {children}
  </div>
);

const Highlight = ({ label, children }) => (
  <div className="py-3 px-4 bg-gray-50 border border-gray-200 rounded-sm">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="font-semibold mt-1">{children}</p>
  </div>
);

const Skills = ({ job }) => {
  if (!job.skills_required?.length && !job.skills_optional?.length) {
    return (
      <p className="text-sm text-gray-500">
        No specific skills mentioned for this role.
      </p>
    );
  }

  return (
    <section className="space-y-4">
      {job.skills_required?.length > 0 && (
        <SkillGroup
          title="Required Skills"
          skills={job.skills_required}
          primary
        />
      )}

      {job.skills_optional?.length > 0 && (
        <SkillGroup title="Nice to Have" skills={job.skills_optional} />
      )}
    </section>
  );
};

const SkillGroup = ({ title, skills, primary }) => (
  <div>
    <h3 className="text-sm font-semibold mb-2">{title}</h3>
    <div className="flex flex-wrap gap-2">
      {skills.map((skill, i) => (
        <span
          key={i}
          className={`px-3 py-1 rounded-full text-sm border ${
            primary
              ? "bg-indigo-100 text-indigo-800 border-indigo-200"
              : "bg-gray-100 text-gray-700 border-gray-200"
          }`}
        >
          {skill}
        </span>
      ))}
    </div>
  </div>
);
