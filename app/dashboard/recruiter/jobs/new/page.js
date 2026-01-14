"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../providers/AuthProvider";
import { SparklesIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";

export default function CreateJobPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [locationSelected, setLocationSelected] = useState(false);
  const [requiredSkills, setRequiredSkills] = useState([]);
  const [optionalSkills, setOptionalSkills] = useState([]);

  const [screeningQuestions, setScreeningQuestions] = useState([]);

  const [form, setForm] = useState({
    title: "",
    location: "",
    employment_type: "full_time",
    description: "",
    status: "draft",
    work_mode: "remote",
    experience_min: null,
    experience_max: null,
    openings_count: 1,
    salary_min: null,
    salary_max: null,
    salary_currency: "INR",
    salary_period: "yearly",
    skills_required: null,
    skills_optional: null,
    ai_interview_enabled: false,
    auto_reject_enabled: false,
    is_featured: false,
    application_deadline: null,
  });

  const [companyId, setCompanyId] = useState(null);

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

  const MAX_REQUIRED_SKILLS = 10;
  const MAX_OPTIONAL_SKILLS = 10;

  const suggestedSkills = [
    "React",
    "Next.js",
    "TypeScript",
    "JavaScript",
    "Node.js",
    "Express",
    "PostgreSQL",
    "MongoDB",
    "AWS",
    "Docker",
  ];

  const fetchLocations = async (query) => {
    if (query.length < 3 || locationSelected) return;

    const res = await fetch(`/api/location/search?q=${query}`);
    const data = await res.json();
    setLocationResults(data);
  };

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

  useEffect(() => {
    if (locationSelected) return;

    const t = setTimeout(() => {
      fetchLocations(locationQuery);
    }, 300);

    return () => clearTimeout(t);
  }, [locationQuery, locationSelected]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCheckboxChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.checked });
  };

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
    // setForm({ ...form, screening_questions: updated });
  };

  const removeScreeningQuestion = (index) => {
    const updated = screeningQuestions.filter((_, i) => i !== index);
    setScreeningQuestions(updated);
    // setForm({ ...form, screening_questions: updated });
  };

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
      return;
    }

    const { data, error } = await supabase
      .from("job_posting")
      .insert({
        company_id: companyId,
        created_by_recruiter_id: user.id,
        title: form.title,
        description: form.description,
        location: form.location,
        employment_type: form.employment_type,
        status,
        work_mode: form.work_mode,
        experience_min: form.experience_min,
        experience_max: form.experience_max,
        openings_count: form.openings_count,
        salary_min: form.salary_min,
        salary_max: form.salary_max,
        salary_currency: form.salary_currency,
        salary_period: form.salary_period,
        skills_required: requiredSkills,
        skills_optional: optionalSkills,
        ai_interview_enabled: form.ai_interview_enabled,
        auto_reject_enabled: form.auto_reject_enabled,
        screening_questions: screeningQuestions,
        is_featured: form.is_featured,
        application_deadline: form.application_deadline,
      })
      .select()
      .single();

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    // ✅ ONLY redirect if published + AI interview enabled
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
      const res = await fetch(
        "http://localhost:4000/api/job-description/generate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: form.title,
            requiredSkills,
            optionalSkills,
            experience_min: form.experience_min,
            experience_max: form.experience_max,
          }),
        }
      );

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

  return (
    <div className="mx-auto p-6 gap-8 text-gray-700">
      {/* LEFT FORM */}
      <div className="lg:col-span-2">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Create Job Posting
            </h1>
            <p className="text-gray-600 mt-1">
              Fill in the details or use AI to generate a complete job
              description
            </p>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-8 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Job Title *</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Senior Frontend Developer"
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />

              {locationResults.length > 0 && (
                <div className="absolute z-20 bg-white border border-gray-200 rounded-lg mt-1 w-full divide-y divide-gray-200">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Employment Type</label>
              <select
                name="employment_type"
                value={form.employment_type}
                onChange={handleChange}
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Select</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
          </div>

          {/* Experience & Openings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Salary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-1">
              <label className="text-xs text-gray-700">Min</label>
              <input
                name="salary_min"
                type="number"
                value={form.salary_min || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-700">Max</label>
              <input
                name="salary_max"
                type="number"
                value={form.salary_max || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-700">Currency</label>
              <select
                name="salary_currency"
                value={form.salary_currency}
                onChange={handleChange}
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-700">Period</label>
              <select
                name="salary_period"
                value={form.salary_period || ""}
                onChange={handleChange}
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select</option>
                <option value="yearly">Per Year</option>
                <option value="monthly">Per Month</option>
              </select>
            </div>
          </div>

          {/* Skills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Required Skills */}
            <div className="space-y-2">
              <label className="text-sm text-gray-700">Required Skills</label>
              <p className="text-xs text-gray-500">
                Press Enter or comma to add • Max {MAX_REQUIRED_SKILLS}
              </p>

              <div className="flex flex-wrap gap-2 border border-gray-200 rounded-lg p-2 focus-within:ring-2 focus-within:ring-indigo-500">
                {requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="flex items-center gap-1 bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm"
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
                  className="flex-1 min-w-[120px] outline-none p-1 text-sm disabled:opacity-50"
                />
              </div>
              {/* Suggested Skills */}
              {requiredSkills.length < MAX_REQUIRED_SKILLS && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {suggestedSkills
                    .filter((s) => !requiredSkills.includes(s))
                    .slice(0, 8)
                    .map((skill) => (
                      <button
                        key={skill}
                        onClick={() => addSkill(skill, "required")}
                        className="px-3 py-1 text-xs bg-gray-100 hover:bg-indigo-100 hover:text-indigo-700 rounded-full transition"
                      >
                        + {skill}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Optional Skills */}
            <div className="space-y-2">
              <label className="text-sm text-gray-700">Optional Skills</label>
              <p className="text-xs text-gray-500">
                Press Enter or comma to add • Max {MAX_REQUIRED_SKILLS}
              </p>

              <div className="flex flex-wrap gap-2 border border-gray-200 rounded-lg p-2 focus-within:ring-2 focus-within:ring-indigo-500">
                {optionalSkills.map((skill) => (
                  <span
                    key={skill}
                    className="flex items-center gap-1 bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm"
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
                  placeholder="Optional skill"
                  disabled={optionalSkills.length >= MAX_REQUIRED_SKILLS}
                  onKeyDown={(e) => handleSkillKeyDown(e, "optional")}
                  className="flex-1 min-w-[120px] outline-none p-1 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Screening Questions */}
          <div className="space-y-3 border border-gray-200 p-2 rounded-lg">
            <div className="flex items-center justify-between">
              <label className="text-sm text-gray-700">
                Screening Questions
              </label>
              <button
                onClick={addScreeningQuestion}
                className="flex items-center gap-1 px-3 py-1.5 text-blue-500 border border-blue-500 rounded-lg transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                Add Question
              </button>
            </div>
            {screeningQuestions.map((question, index) => (
              <div
                key={index}
                className="flex gap-3 items-start p-4 bg-gray-50 rounded-lg group"
              >
                <div className="flex-1 space-y-2">
                  <input
                    placeholder="Enter question..."
                    value={question.question}
                    onChange={(e) =>
                      updateScreeningQuestion(index, "question", e.target.value)
                    }
                    className="w-full border border-gray-200 p-3 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                  <select
                    value={question.type}
                    onChange={(e) =>
                      updateScreeningQuestion(index, "type", e.target.value)
                    }
                    className="w-full border border-gray-200 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500"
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
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors -mt-1"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-sm text-gray-700">Job Description *</label>
              <button
                type="button"
                onClick={generateDescriptionFromTitle}
                disabled={aiLoading || !form.title}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 disabled:opacity-50"
              >
                <SparklesIcon className="w-4 h-4" />
                {aiLoading ? "Generating..." : "Auto-generate"}
              </button>
            </div>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={8}
              placeholder="Describe the role, responsibilities, and what you're looking for..."
              className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-vertical"
            />
          </div>

          {/* Advanced Options */}
          <div className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
            <h3 className="font-semibold text-lg mb-4 text-gray-800">
              Advanced Options
            </h3>
            <div className="grid grid-cols-1  gap-6">
              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2 p-3 bg-white rounded-lg">
                  <input
                    type="checkbox"
                    name="ai_interview_enabled"
                    checked={form.ai_interview_enabled}
                    onChange={handleCheckboxChange}
                  />
                  AI Interview
                </label>
                <label className="flex items-center gap-2 p-3 bg-white rounded-lg">
                  <input
                    type="checkbox"
                    name="auto_reject_enabled"
                    checked={form.auto_reject_enabled}
                    onChange={handleCheckboxChange}
                  />
                  Auto Reject
                </label>
                <label className="flex items-center gap-2 p-3 bg-white rounded-lg">
                  <input
                    type="checkbox"
                    name="is_featured"
                    checked={form.is_featured}
                    onChange={handleCheckboxChange}
                  />
                  Featured
                </label>
                {form.ai_interview_enabled && (
                  <p className="text-sm text-indigo-600 mt-2">
                    You’ll be redirected to set up the AI interview after
                    publishing
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 ">
                  Application Deadline
                </label>
                <input
                  type="date"
                  name="application_deadline"
                  value={form.application_deadline || ""}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 p-4 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4">
            <button
              onClick={() => submitJob("draft")}
              disabled={loading}
              className="px-8 py-3 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 font-medium transition-colors flex-1 sm:flex-none"
            >
              {loading ? "Saving..." : "Save Draft"}
            </button>
            <button
              onClick={() => submitJob("open")}
              disabled={loading}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg font-semibold transition-all flex-1 sm:flex-none"
            >
              {loading ? "Publishing..." : "Publish Job"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
