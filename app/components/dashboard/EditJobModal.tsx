"use client";

import { useEffect, useRef, useState } from "react";
import { XMarkIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import Button from "../ui/Button";

/* ---------- helpers ---------- */
const parseJson = (v, fallback) => {
  if (!v) return fallback;
  if (Array.isArray(v)) return v;
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
};

const parseSkillsToString = (skills) =>
  Array.isArray(skills) ? skills.join(", ") : skills || "";

export default function EditJobModal({ job, onClose, onSave }) {
  const modalRef = useRef(null);

  const [form, setForm] = useState(() => ({
    title: job?.title || "",
    location: job?.location || "",
    employment_type: job?.employment_type || "full_time",
    status: job?.status || "draft",
    work_mode: job?.work_mode || "",
    experience_min: job?.experience_min ?? "",
    experience_max: job?.experience_max ?? "",
    openings_count: job?.openings_count ?? 1,
    salary_min: job?.salary_min ?? "",
    salary_max: job?.salary_max ?? "",
    salary_currency: job?.salary_currency || "INR",
    salary_period: job?.salary_period || "yearly",
    skills_required: parseSkillsToString(job?.skills_required),
    skills_optional: parseSkillsToString(job?.skills_optional),
    description: job?.description || "",
    ai_interview_enabled: !!job?.ai_interview_enabled,
    auto_reject_enabled: !!job?.auto_reject_enabled,
    is_featured: !!job?.is_featured,
    application_deadline: job?.application_deadline || "",
  }));

  const [screeningQuestions, setScreeningQuestions] = useState(() =>
    parseJson(job?.screening_questions, []),
  );

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  if (!job) return null;

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleCheckbox = (e) =>
    setForm({ ...form, [e.target.name]: e.target.checked });

  const addQuestion = () =>
    setScreeningQuestions([
      ...screeningQuestions,
      { question: "", type: "text" },
    ]);

  const updateQuestion = (i, field, value) => {
    const updated = screeningQuestions.map((q, idx) =>
      idx === i ? { ...q, [field]: value } : q,
    );
    setScreeningQuestions(updated);
  };

  const removeQuestion = (i) =>
    setScreeningQuestions(screeningQuestions.filter((_, idx) => idx !== i));

  const parseSkills = (v) =>
    v
      ? v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const submit = async () => {
    if (
      form.experience_min &&
      form.experience_max &&
      Number(form.experience_min) > Number(form.experience_max)
    ) {
      alert("Min experience cannot be greater than max experience");
      return;
    }

    if (
      form.salary_min &&
      form.salary_max &&
      Number(form.salary_min) > Number(form.salary_max)
    ) {
      alert("Min salary cannot be greater than max salary");
      return;
    }

    setLoading(true);

    const cleanedQuestions = screeningQuestions.filter(
      (q) => q.question && q.question.trim().length > 0,
    );

    const payload = {
      title: form.title,
      location: form.location,
      employment_type: form.employment_type,
      status: form.status,
      work_mode: form.work_mode,
      experience_min: form.experience_min ? Number(form.experience_min) : null,
      experience_max: form.experience_max ? Number(form.experience_max) : null,
      openings_count: Number(form.openings_count),
      salary_min: form.salary_min ? Number(form.salary_min) : null,
      salary_max: form.salary_max ? Number(form.salary_max) : null,
      salary_currency: form.salary_currency,
      salary_period: form.salary_period,
      skills_required: parseSkills(form.skills_required),
      skills_optional: parseSkills(form.skills_optional),
      description: form.description,
      ai_interview_enabled: form.ai_interview_enabled,
      auto_reject_enabled: form.auto_reject_enabled,
      is_featured: form.is_featured,
      application_deadline: form.application_deadline || null,
      screening_questions: cleanedQuestions,
    };

    await onSave(payload, job.id);

    setLoading(false);
    onClose();
  };

  console.log("job", job);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4 text-gray-700">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-3xl rounded-xl shadow-xl flex flex-col max-h-[90vh]"
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            Edit Job Posting
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <XMarkIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* BASIC */}
          <Section title="Basic Information">
            <Grid>
              <Input
                label="Job Title"
                name="title"
                value={form.title}
                onChange={handleChange}
              />
              <Input
                label="Location"
                name="location"
                value={form.location}
                onChange={handleChange}
              />

              <Select
                label="Employment Type"
                name="employment_type"
                value={form.employment_type}
                onChange={handleChange}
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </Select>

              <Select
                label="Work Mode"
                name="work_mode"
                value={form.work_mode}
                onChange={handleChange}
              >
                <option value="">Select</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </Select>

              <Select
                label="Status"
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="draft">Draft</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </Select>
            </Grid>
          </Section>

          {/* EXPERIENCE */}
          <Section title="Experience & Openings">
            <Grid>
              <Input
                type="number"
                label="Min Experience"
                name="experience_min"
                value={form.experience_min}
                onChange={handleChange}
              />
              <Input
                type="number"
                label="Max Experience"
                name="experience_max"
                value={form.experience_max}
                onChange={handleChange}
              />
              <Input
                type="number"
                label="Openings"
                name="openings_count"
                value={form.openings_count}
                onChange={handleChange}
              />
            </Grid>
          </Section>

          {/* SALARY */}
          <Section title="Salary">
            <Grid>
              <Input
                type="number"
                label="Min Salary"
                name="salary_min"
                value={form.salary_min}
                onChange={handleChange}
              />
              <Input
                type="number"
                label="Max Salary"
                name="salary_max"
                value={form.salary_max}
                onChange={handleChange}
              />
              <Select
                label="Currency"
                name="salary_currency"
                value={form.salary_currency}
                onChange={handleChange}
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </Select>
              <Select
                label="Period"
                name="salary_period"
                value={form.salary_period}
                onChange={handleChange}
              >
                <option value="yearly">Per Year</option>
                <option value="monthly">Per Month</option>
              </Select>
            </Grid>
          </Section>

          {/* SKILLS */}
          <Section title="Skills">
            <Grid>
              <Input
                label="Required Skills"
                name="skills_required"
                value={form.skills_required}
                onChange={handleChange}
                placeholder="React, Next.js"
              />
              <Input
                label="Optional Skills"
                name="skills_optional"
                value={form.skills_optional}
                onChange={handleChange}
                placeholder="Docker, AWS"
              />
            </Grid>
          </Section>

          {/* DESCRIPTION */}
          <Section title="Job Description">
            <Textarea
              rows={6}
              value={form.description}
              onChange={handleChange}
            />
          </Section>

          {/* SCREENING QUESTIONS */}
          <Section title="Screening Questions">
            <div className="space-y-4">
              {screeningQuestions.map((q, i) => (
                <div
                  key={i}
                  className="p-4 bg-white border border-gray-200 rounded-lg space-y-2"
                >
                  <Input
                    value={q.question}
                    onChange={(e) =>
                      updateQuestion(i, "question", e.target.value)
                    }
                    placeholder={`Question ${i + 1}`}
                  />
                  <Select
                    value={q.type}
                    onChange={(e) => updateQuestion(i, "type", e.target.value)}
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                  </Select>

                  <button
                    onClick={() => removeQuestion(i)}
                    className="text-sm text-red-500 flex items-center gap-1 hover:underline"
                  >
                    <TrashIcon className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              ))}

              <button
                onClick={addQuestion}
                className="inline-flex items-center gap-2 text-sm text-[#39b7fb] hover:underline"
              >
                <PlusIcon className="w-4 h-4" />
                Add Question
              </button>
            </div>
          </Section>

          {/* ADVANCED */}
          <Section title="Advanced Options">
            <div className="flex flex-wrap gap-4">
              <Checkbox
                label="AI Interview"
                name="ai_interview_enabled"
                checked={form.ai_interview_enabled}
                onChange={handleCheckbox}
              />
              <Checkbox
                label="Auto Reject"
                name="auto_reject_enabled"
                checked={form.auto_reject_enabled}
                onChange={handleCheckbox}
              />
              <Checkbox
                label="Featured"
                name="is_featured"
                checked={form.is_featured}
                onChange={handleCheckbox}
              />
            </div>

            <div className="mt-4 max-w-xs">
              <Input
                type="date"
                label="Application Deadline"
                name="application_deadline"
                value={form.application_deadline || ""}
                onChange={handleChange}
              />
            </div>
          </Section>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <Button onClick={onClose} variant="secondary">
            {" "}
            Cancel
          </Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- UI bits ---------- */

/* ---------- UI bits ---------- */

const Section = ({ title, children }) => (
  <div>
    <h3 className="text-sm font-semibold text-gray-900 mb-3">{title}</h3>
    {children}
  </div>
);

const Grid = ({ children }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
);

const Input = ({ label, ...props }: { label?: string; [key: string]: any }) => (
  <div>
    {label && (
      <label className="text-xs text-gray-500 mb-1 block">{label}</label>
    )}
    <input
      {...props}
      className="
        w-full px-3 py-2 text-sm
        border border-gray-200 rounded-lg
        bg-white
        focus:outline-none
        focus:ring-2 focus:ring-[#39b7fb]/30
        focus:border-[#39b7fb]
      "
    />
  </div>
);

const Select = ({
  label,
  children,
  ...props
}: {
  label?: string;
  children: React.ReactNode;
  [key: string]: any;
}) => (
  <div>
    {label && (
      <label className="text-xs text-gray-500 mb-1 block">{label}</label>
    )}
    <select
      {...props}
      className="
        w-full px-3 py-2 text-sm
        border border-gray-200 rounded-lg
        bg-white
        focus:outline-none
        focus:ring-2 focus:ring-[#39b7fb]/30
        focus:border-[#39b7fb]
      "
    >
      {children}
    </select>
  </div>
);

const Textarea = (props) => (
  <textarea
    {...props}
    className="
      w-full px-3 py-2 text-sm
      border border-gray-200 rounded-lg
      bg-white resize-y
      focus:outline-none
      focus:ring-2 focus:ring-[#39b7fb]/30
      focus:border-[#39b7fb]
    "
  />
);

const Checkbox = ({ label, ...props }) => (
  <label className="flex items-center gap-2 text-sm text-gray-700">
    <input type="checkbox" {...props} className="accent-[#39b7fb]" />
    {label}
  </label>
);
