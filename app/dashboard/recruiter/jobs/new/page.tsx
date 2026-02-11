"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../providers/AuthProvider";
import { SparklesIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import Button from "../../../../components/ui/Button";
import {
  DEFAULT_JOB_FORM,
  MAX_OPTIONAL_SKILLS,
  MAX_REQUIRED_SKILLS,
  SUGGESTED_SKILLS,
} from "./jobFormConstants";

export default function CreateJobPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [currentStep, setCurrentStep] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [locationSelected, setLocationSelected] = useState(false);

  const [requiredSkills, setRequiredSkills] = useState([]);
  const [optionalSkills, setOptionalSkills] = useState([]);
  const [screeningQuestions, setScreeningQuestions] = useState([]);

  const [form, setForm] = useState(DEFAULT_JOB_FORM);
  const [companyId, setCompanyId] = useState(null);

  const [salaryLPA, setSalaryLPA] = useState({ min: "", max: "" });

  /* ---------------- Smooth Scroll ---------------- */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  /* ---------------- Salary LPA Logic ---------------- */
  useEffect(() => {
    if (
      form.salary_currency === "INR" &&
      form.salary_period === "yearly" &&
      form.salary_min &&
      form.salary_max
    ) {
      setSalaryLPA({
        min: (form.salary_min / 100000).toString(),
        max: (form.salary_max / 100000).toString(),
      });
    }
  }, [
    form.salary_currency,
    form.salary_period,
    form.salary_min,
    form.salary_max,
  ]);

  /* ---------------- Recruiter Fetch ---------------- */
  useEffect(() => {
    if (!user) return;

    const fetchRecruiter = async () => {
      const { data, error } = await supabase
        .from("recruiter_profile")
        .select("id, company_id")
        .eq("user_id", user.id)
        .single();

      if (error || !data?.company_id) {
        setError("Recruiter profile or company not found.");
        return;
      }

      setCompanyId(data.company_id);
    };

    fetchRecruiter();
  }, [user]);

  /* ---------------- Location Search ---------------- */
  const fetchLocations = useCallback(
    async (query) => {
      if (query.length < 3 || locationSelected) return;

      const res = await fetch(`/api/location/search?q=${query}`);
      const data = await res.json();
      setLocationResults(data);
    },
    [locationSelected]
  );

  useEffect(() => {
    if (locationSelected) return;

    const t = setTimeout(() => {
      fetchLocations(locationQuery);
    }, 300);

    return () => clearTimeout(t);
  }, [locationQuery, locationSelected, fetchLocations]);

  /* ---------------- Handlers ---------------- */
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCheckboxChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.checked });
  };

  /* ---------------- Skill Logic ---------------- */
  const addSkill = (value, type) => {
    const skill = value.trim();
    if (!skill) return;

    if (type === "required") {
      if (
        requiredSkills.includes(skill) ||
        requiredSkills.length >= MAX_REQUIRED_SKILLS
      )
        return;
      setRequiredSkills([...requiredSkills, skill]);
    } else {
      if (
        optionalSkills.includes(skill) ||
        optionalSkills.length >= MAX_OPTIONAL_SKILLS
      )
        return;
      setOptionalSkills([...optionalSkills, skill]);
    }
  };

  const removeSkill = (skill, type) => {
    if (type === "required") {
      setRequiredSkills(requiredSkills.filter((s) => s !== skill));
    } else {
      setOptionalSkills(optionalSkills.filter((s) => s !== skill));
    }
  };

  const handleSkillKeyDown = (e, type) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(e.target.value, type);
      e.target.value = "";
    }
  };

  /* ---------------- Screening ---------------- */
  const addScreeningQuestion = () => {
    setScreeningQuestions([
      ...screeningQuestions,
      { question: "", type: "text" },
    ]);
  };

  const updateScreeningQuestion = (index, field, value) => {
    const updated = screeningQuestions.map((q, i) =>
      i === index ? { ...q, [field]: value } : q
    );
    setScreeningQuestions(updated);
  };

  const removeScreeningQuestion = (index) => {
    setScreeningQuestions(screeningQuestions.filter((_, i) => i !== index));
  };

  /* ---------------- Submit ---------------- */
  const submitJob = async (status) => {
    if (!companyId) {
      setError("Please complete your company profile before posting a job.");
      return;
    }

    if (!form.title || !form.description) {
      setError("Job title and description are required.");
      return;
    }

    setLoading(true);
    setError(null);

    if (
      form.experience_min &&
      form.experience_max &&
      form.experience_min > form.experience_max
    ) {
      setError("Minimum experience cannot exceed maximum experience.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("job_posting")
      .insert({
        company_id: companyId,
        created_by_recruiter_id: user.id,
        ...form,
        skills_required: requiredSkills,
        skills_optional: optionalSkills,
        screening_questions: screeningQuestions,
        status,
      })
      .select()
      .single();

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (status === "open" && form.ai_interview_enabled) {
      router.push(`/dashboard/recruiter/jobs/${data.id}/interview`);
    } else {
      router.push("/dashboard/recruiter/jobs");
    }
  };

  /* ---------------- AI GENERATE ---------------- */
  const generateDescriptionFromTitle = async () => {
    if (!form.title) {
      setError("Please enter a job title first.");
      return;
    }

    setAiLoading(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const token = session?.access_token;

      const res = await fetch("/api/job-description/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: form.title,
          requiredSkills,
          optionalSkills,
          experience_min: form.experience_min,
          experience_max: form.experience_max,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setForm((prev) => ({
        ...prev,
        description: data.description,
      }));
    } catch (err) {
      setError(err.message || "Failed to generate description");
    } finally {
      setAiLoading(false);
    }
  };

  /* ---------------- Default Deadline ---------------- */
  useEffect(() => {
    setForm((prev) => {
      if (prev.application_deadline) return prev;
      const today = new Date();
      today.setDate(today.getDate() + 30);
      return {
        ...prev,
        application_deadline: today.toISOString().split("T")[0],
      };
    });
  }, []);

  /* ======================================================= */
  /* ======================== UI =========================== */
  /* ======================================================= */

  return (
    <div className=" mx-auto p-6 text-gray-700">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Create Job Posting
        </h1>
        <p className="text-gray-600">
          Fill details step by step and publish confidently
        </p>
      </div>

      {/* STEP HEADER */}
      <div className="flex justify-between mb-2">
        {["Basic", "Skills", "Description", "Settings"].map((step, i) => (
          <div key={i} className="flex justify-start items-center gap-2 flex-1">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold
              ${
                currentStep === i
                  ? "bg-[#39b7fb] text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {i + 1}
            </div>
            <p className="text-xs">{step}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6 space-y-4 border border-gray-200">
        {/* ================= STEP CONTENT ================= */}
        {currentStep === 0 && (
          <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Job Title *</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Senior Frontend Developer"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />
            </div>

            <div className="space-y-1 relative">
              <label className="text-sm text-gray-700">Location</label>

              <input
                value={locationQuery}
                onChange={(e) => {
                  setLocationSelected(false); // allow search again
                  setLocationQuery(e.target.value);
                }}
                onBlur={() => {
                  setTimeout(() => setLocationResults([]), 150);
                }}
                placeholder="Start typing city, state, country"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />

              {locationResults.length > 0 && (
                <div className="absolute z-20 bg-white border border-gray-200 rounded-sm mt-1 w-full divide-y divide-gray-200">
                  {locationResults.map((loc) => (
                    <button
                      key={loc.place_id}
                      onClick={() => {
                        setForm({ ...form, location: loc.display_name });
                        setLocationQuery(loc.display_name);
                        setLocationResults([]);
                        setLocationSelected(true);
                      }}
                      className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                    >
                      {loc.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Employment Type & Work Mode */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Employment Type</label>
              <select
                name="employment_type"
                value={form.employment_type}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm text-gray-700">Work Mode</label>
              <select
                name="work_mode"
                value={form.work_mode || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              >
                <option value="">Select</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
          </div>

            {/* Experience & Openings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-sm text-gray-700">
                Min Experience (years)
              </label>
              <input
                name="experience_min"
                type="number"
                min="0"
                value={form.experience_min || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-gray-700">
                Max Experience (years)
              </label>
              <input
                name="experience_max"
                type="number"
                min="0"
                value={form.experience_max || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Openings</label>
              <input
                name="openings_count"
                type="number"
                min="1"
                value={form.openings_count}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />
            </div>
          </div>

           {/* SALARY */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-lg bg-[#39b7fb]/5 border border-[#39b7fb]/20">
            {/* MIN */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Min Salary {form.salary_currency === "INR" ? "(LPA)" : ""}
              </label>

              <input
                type="number"
                step="0.1"
                value={
                  form.salary_currency === "INR"
                    ? salaryLPA.min
                    : form.salary_min || ""
                }
                onChange={(e) => {
                  if (form.salary_currency === "INR") {
                    setSalaryLPA({ ...salaryLPA, min: e.target.value });
                    setForm({
                      ...form,
                      salary_min: Number(e.target.value) * 100000,
                    });
                  } else {
                    setForm({ ...form, salary_min: e.target.value });
                  }
                }}
                placeholder={
                  form.salary_currency === "INR" ? "e.g. 6" : "e.g. 600000"
                }
                className="w-full rounded-lg px-3 py-2 text-sm border border-gray-200
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40 bg-white"
              />
            </div>

            {/* MAX */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Max Salary {form.salary_currency === "INR" ? "(LPA)" : ""}
              </label>

              <input
                type="number"
                step="0.1"
                value={
                  form.salary_currency === "INR"
                    ? salaryLPA.max
                    : form.salary_max || ""
                }
                onChange={(e) => {
                  if (form.salary_currency === "INR") {
                    setSalaryLPA({ ...salaryLPA, max: e.target.value });
                    setForm({
                      ...form,
                      salary_max: Number(e.target.value) * 100000,
                    });
                  } else {
                    setForm({ ...form, salary_max: e.target.value });
                  }
                }}
                placeholder={
                  form.salary_currency === "INR" ? "e.g. 12" : "e.g. 1200000"
                }
                className="w-full rounded-lg px-3 py-2 text-sm border border-gray-200
focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40 bg-white"
              />
            </div>

            {/* Currency */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Currency
              </label>
              <select
                name="salary_currency"
                value={form.salary_currency}
                onChange={(e) => {
                  setForm({ ...form, salary_currency: e.target.value });
                  setSalaryLPA({ min: "", max: "" });
                }}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white border border-gray-200"
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </select>
            </div>

            {/* Period */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Period
              </label>
              <select
                name="salary_period"
                value={form.salary_period}
                onChange={handleChange}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white border border-gray-200"
              >
                <option value="yearly">Per Year</option>
                <option value="monthly">Per Month</option>
              </select>
            </div>

            {/* HELPER */}
            {form.salary_currency === "INR" &&
              salaryLPA.min &&
              salaryLPA.max && (
                <div className="md:col-span-4 text-xs text-gray-600">
                  Candidates will see this as{" "}
                  <span className="font-semibold">
                    ₹{Number(salaryLPA.min).toFixed(1)} –{" "}
                    {Number(salaryLPA.max).toFixed(1)} LPA
                  </span>
                </div>
              )}
          </div>

            {/* Basic Info + Employment + Experience + Salary */}
            {/* KEEPING YOUR EXACT CODE STRUCTURE HERE */}
            {/* (For brevity not repeating comments, but all blocks remain same as your original UI) */}
            {/* 👉 Simply paste your entire BASIC + EMPLOYMENT + EXPERIENCE + SALARY block here */}
          </>
        )}

        {currentStep === 1 && (
          <>
          {/* Skills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* REQUIRED SKILLS */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Required Skills
              </label>
              <p className="text-xs text-gray-500">
                Press Enter or comma to add • Max {MAX_REQUIRED_SKILLS}
              </p>

              <div
                className="flex flex-wrap gap-2 border border-gray-200 rounded-lg p-2
      focus-within:ring-2 focus-within:ring-[#39b7fb]/40"
              >
                {requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="flex items-center gap-1 px-3 py-1 rounded-full text-sm
          bg-[#b9e5ff] text-[#0b6fa8]"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill(skill, "required")}
                      className="hover:text-red-500"
                    >
                      ✕
                    </button>
                  </span>
                ))}

                <input
                  disabled={requiredSkills.length >= MAX_REQUIRED_SKILLS}
                  placeholder={
                    requiredSkills.length >= MAX_REQUIRED_SKILLS
                      ? "Skill limit reached"
                      : "Type skill and press Enter"
                  }
                  onKeyDown={(e) => handleSkillKeyDown(e, "required")}
                  className="flex-1 min-w-[160px] px-2 py-1 text-sm
        outline-none bg-transparent disabled:opacity-50"
                />
              </div>

              {/* Suggested Skills */}
              {requiredSkills.length < MAX_REQUIRED_SKILLS && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {SUGGESTED_SKILLS
                    .filter((s) => !requiredSkills.includes(s))
                    .slice(0, 8)
                    .map((skill) => (
                      <button
                        key={skill}
                        onClick={() => addSkill(skill, "required")}
                        className="px-3 py-1 text-xs rounded-full transition
              bg-[#b9e5ff]/60 text-[#0b6fa8]
              hover:bg-[#39b7fb] hover:text-white"
                      >
                        + {skill}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* OPTIONAL SKILLS */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Optional Skills
              </label>
              <p className="text-xs text-gray-500">
                Press Enter or comma to add • Max {MAX_OPTIONAL_SKILLS}
              </p>

              <div
                className="flex flex-wrap gap-2 border border-gray-200 rounded-lg p-2
      focus-within:ring-2 focus-within:ring-[#39b7fb]/40"
              >
                {optionalSkills.map((skill) => (
                  <span
                    key={skill}
                    className="flex items-center gap-1 px-3 py-1 rounded-full text-sm
          bg-gray-100 text-gray-700"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill(skill, "optional")}
                      className="hover:text-red-500"
                    >
                      ✕
                    </button>
                  </span>
                ))}

                <input
                  disabled={optionalSkills.length >= MAX_OPTIONAL_SKILLS}
                  placeholder={
                    optionalSkills.length >= MAX_OPTIONAL_SKILLS
                      ? "Skill limit reached"
                      : "Optional skill"
                  }
                  onKeyDown={(e) => handleSkillKeyDown(e, "optional")}
                  className="flex-1 min-w-[160px] px-2 py-1 text-sm
        outline-none bg-transparent disabled:opacity-50"
                />
              </div>
            </div>
          </div>
            {/* 👉 Paste your full SKILLS block here (unchanged) */}
          </>
        )}

        {currentStep === 2 && (
          <>

           {/* JOB DESCRIPTION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-800">
                Job Description *
              </label>

              <button
                type="button"
                onClick={generateDescriptionFromTitle}
                disabled={aiLoading || !form.title}
                className="flex items-center gap-2 px-3 py-1.5 text-sm
      bg-[#39b7fb]/10 text-[#39b7fb]
      rounded-lg hover:bg-[#39b7fb]/20
      disabled:opacity-50 transition"
              >
                <SparklesIcon className="w-4 h-4" />
                {aiLoading ? "Generating..." : "Auto-generate"}
              </button>
            </div>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={10}
              placeholder="Describe the role, responsibilities, and what you're looking for..."
              className="w-full rounded-lg px-3 py-2 text-sm
    border border-gray-200
    focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40
    focus:border-[#39b7fb]
    resize-y"
            />
          </div>
            {/* 👉 Paste your full JOB DESCRIPTION block here (unchanged) */}
          </>
        )}

        {currentStep === 3 && (
          <>
          {/* SCREENING QUESTIONS */}
          <div
            className="space-y-4 p-4 rounded-lg
  bg-gray-50"
          >
            {/* HEADER */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-200">
              <label className="text-sm font-medium text-gray-800">
                Screening Questions
              </label>

              <Button
                onClick={addScreeningQuestion}
                leftIcon={<PlusIcon className="w-4 h-4" />}
                variant="outline"
              >
                Add Question
              </Button>
            </div>

            {/* QUESTIONS LIST */}
            <div className="space-y-3">
              {screeningQuestions.map((question, index) => (
                <div
                  key={index}
                  className="flex gap-3 items-start p-4
        bg-white border border-gray-200 rounded-lg
        hover:border-[#39b7fb]/40 transition group"
                >
                  <div className="flex-1 space-y-2">
                    <input
                      placeholder="Enter screening question..."
                      value={question.question}
                      onChange={(e) =>
                        updateScreeningQuestion(
                          index,
                          "question",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-lg px-3 py-2 text-sm
            border border-gray-200
            focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40
            focus:border-[#39b7fb]"
                    />

                    <select
                      value={question.type}
                      onChange={(e) =>
                        updateScreeningQuestion(index, "type", e.target.value)
                      }
                      className="w-full rounded-lg px-3 py-2 text-sm bg-white
            border border-gray-200
            focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40
            focus:border-[#39b7fb]"
                    >
                      <option value="text">Short Text</option>
                      <option value="number">Number</option>
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                      <option value="multiple_choice">Multiple Choice</option>
                    </select>
                  </div>

                  <button
                    onClick={() => removeScreeningQuestion(index)}
                    className="p-2 rounded-lg
          text-gray-400 hover:text-red-500
          hover:bg-red-50 transition-colors"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Advanced Options */}
          <div
            className="p-6 rounded-lg
  bg-[#39b7fb]/5 border border-[#39b7fb]/20"
          >
            <h3 className="font-semibold text-lg mb-4 text-gray-900">
              Advanced Options
            </h3>

            <div className="grid grid-cols-1 gap-4">
              {/* TOGGLES */}
              <div className="flex flex-wrap gap-3 text-sm">
                <label
                  className="flex items-center gap-2 px-4 py-2
        bg-white border border-gray-200 rounded-lg
        hover:border-[#39b7fb]/40 transition"
                >
                  <input
                    type="checkbox"
                    name="ai_interview_enabled"
                    checked={form.ai_interview_enabled}
                    onChange={handleCheckboxChange}
                    className="accent-[#39b7fb]"
                  />
                  AI Interview
                </label>

                <label
                  className="flex items-center gap-2 px-4 py-2
        bg-white border border-gray-200 rounded-lg
        hover:border-[#39b7fb]/40 transition"
                >
                  <input
                    type="checkbox"
                    name="auto_reject_enabled"
                    checked={form.auto_reject_enabled}
                    onChange={handleCheckboxChange}
                    className="accent-[#39b7fb]"
                  />
                  Auto Reject
                </label>

                <label
                  className="flex items-center gap-2 px-4 py-2
        bg-white border border-gray-200 rounded-lg
        hover:border-[#39b7fb]/40 transition"
                >
                  <input
                    type="checkbox"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleCheckboxChange}
                    className="accent-[#39b7fb]"
                  />
                  Featured
                </label>
              </div>

              {/* AI NOTE */}
              {form.ai_interview_enabled && (
                <p className="text-sm text-[#39b7fb]">
                  You’ll be redirected to set up the AI interview after
                  publishing
                </p>
              )}

              {/* DEADLINE */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Application Deadline
                </label>
                <input
                  type="date"
                  name="application_deadline"
                  value={form.application_deadline || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg px-3 py-2 text-sm bg-white
  border border-gray-200
  focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/40
  focus:border-[#39b7fb]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Default is 30 days from today. You can change this anytime.
                </p>
              </div>
            </div>
          </div>
            {/* 👉 Paste your SCREENING QUESTIONS + ADVANCED OPTIONS block here */}
          </>
        )}

        {/* ERROR */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {error}
          </div>
        )}

        {/* NAVIGATION */}
        <div className="pt-6 flex justify-end gap-2">
          {currentStep > 0 && (
            <Button
              variant="secondary"
              onClick={() => setCurrentStep((prev) => prev - 1)}
            >
              Back
            </Button>
          )}

          {currentStep < 3 ? (
            <Button onClick={() => setCurrentStep((prev) => prev + 1)}>
              Continue
            </Button>
          ) : (
            <div className="flex gap-3">
              <Button
                onClick={() => submitJob("draft")}
                disabled={loading}
                variant="secondary"
              >
                {loading ? "Saving..." : "Save Draft"}
              </Button>
              <Button
                onClick={() => submitJob("open")}
                disabled={loading}
              >
                {loading ? "Publishing..." : "Publish Job"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
