"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../providers/AuthProvider";
import {
  SparklesIcon,
  XMarkIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";

export default function CreateJobPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [aiForm, setAiForm] = useState({
    role: "",
    company: "",
    skills: "",
    experience: "",
  });

  const [screeningQuestions, setScreeningQuestions] = useState([]);

  const [form, setForm] = useState({
    title: "",
    location: "",
    employment_type: "full_time",
    description: "",
    status: "draft",
    work_mode: null,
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
    screening_questions: null,
    is_featured: false,
    application_deadline: null,
  });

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
    setForm({ ...form, screening_questions: updated });
  };

  const removeScreeningQuestion = (index) => {
    const updated = screeningQuestions.filter((_, i) => i !== index);
    setScreeningQuestions(updated);
    setForm({ ...form, screening_questions: updated });
  };

  const parseSkills = (skills) =>
    skills
      ? skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const submitJob = async (status) => {
    if (!form.title || !form.description) {
      setError("Job title and description are required.");
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("job_posting")
      .insert({
        recruiter_id: user.id,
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
        skills_required: parseSkills(form.skills_required),
        skills_optional: parseSkills(form.skills_optional),
        ai_interview_enabled: form.ai_interview_enabled,
        auto_reject_enabled: form.auto_reject_enabled,
        screening_questions: form.screening_questions,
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
  const generateJob = async () => {
    setAiLoading(true);

    const description = `
We are hiring a ${aiForm.role} at a fast-growing ${aiForm.company}.

Required Skills:
${aiForm.skills}

Experience: ${aiForm.experience}

You will be responsible for building scalable, modern applications and working with a talented engineering team.
    `;

    setTimeout(() => {
      setForm({
        ...form,
        title: `${aiForm.role} - ${aiForm.company}`,
        location: "Remote",
        employment_type: "full_time",
        description,
        skills_required: aiForm.skills,
        experience_min: aiForm.experience.match(/(\d+)/)?.[0] || 2,
      });
      setAiLoading(false);
      setShowAI(false);
    }, 1200);
  };

  console.log("user::", user);
  return (
    <div className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8 text-gray-700">
      {/* LEFT FORM */}
      <div className="lg:col-span-2">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Create Job Posting
            </h1>
            <p className="text-gray-600 mt-1">
              Fill in the details or use AI to generate a complete job
              description
            </p>
          </div>
          {/* <button
            onClick={() => setShowAI(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl transition-all duration-200"
          >
            <SparklesIcon className="w-5 h-5" />
            AI Generate
          </button> */}
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-8 space-y-6">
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

            <div className="space-y-1">
              <label className="text-sm text-gray-700">Location</label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Bangalore, KA / Remote"
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-xl">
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
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Required Skills</label>
              <input
                name="skills_required"
                value={form.skills_required || ""}
                onChange={handleChange}
                placeholder="React, Next.js, TypeScript"
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-gray-700">Optional Skills</label>
              <input
                name="skills_optional"
                value={form.skills_optional || ""}
                onChange={handleChange}
                placeholder="GraphQL, Docker, AWS"
                className="w-full border border-gray-200 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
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
                className="flex gap-3 items-start p-4 bg-gray-50 rounded-xl group"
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
            <label className="text-sm text-gray-700">Job Description *</label>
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
          <div className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl">
            <h3 className="font-semibold text-lg mb-4 text-gray-800">
              Advanced Options
            </h3>
            <div className="grid grid-cols-1  gap-6">
              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2 p-3 bg-white rounded-xl">
                  <input
                    type="checkbox"
                    name="ai_interview_enabled"
                    checked={form.ai_interview_enabled}
                    onChange={handleCheckboxChange}
                  />
                  AI Interview
                </label>
                <label className="flex items-center gap-2 p-3 bg-white rounded-xl">
                  <input
                    type="checkbox"
                    name="auto_reject_enabled"
                    checked={form.auto_reject_enabled}
                    onChange={handleCheckboxChange}
                  />
                  Auto Reject
                </label>
                <label className="flex items-center gap-2 p-3 bg-white rounded-xl">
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
                  className="w-full bg-white border border-gray-200 p-4 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4">
            <button
              onClick={() => submitJob("draft")}
              disabled={loading}
              className="px-8 py-3 border border-gray-200 bg-white rounded-xl hover:bg-gray-50 font-medium transition-colors flex-1 sm:flex-none"
            >
              {loading ? "Saving..." : "Save Draft"}
            </button>
            <button
              onClick={() => submitJob("open")}
              disabled={loading}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-semibold transition-all flex-1 sm:flex-none"
            >
              {loading ? "Publishing..." : "Publish Job"}
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT ENHANCED PREVIEW */}
      {/* <div className="lg:col-span-1">
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sticky top-24">
          <h3 className="font-bold text-xl mb-6 text-gray-900 flex items-center gap-2">
            Live Preview
          </h3>
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-white rounded-2xl p-4">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                  {form.title || "Job Title"}
                </h2>
                {form.is_featured && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-yellow-400 to-orange-400 text-xs font-bold text-white rounded-full mt-2">
                    Featured
                  </span>
                )}
              </div>
              {form.employment_type !== "full_time" && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    form.employment_type === "internship"
                      ? "bg-green-100 text-green-800"
                      : "bg-purple-100 text-purple-800"
                  }`}
                >
                  {form.employment_type
                    .replace("_", " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
              )}
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2 text-gray-600">
                <div className="w-2 h-2 bg-indigo-500 rounded-full" />
                <span>{form.location || "Location"}</span>
              </div>

              {form.salary_min && form.salary_max && (
                <div className="flex items-center gap-2 text-2xl font-bold text-indigo-600">
                  <span>₹</span>
                  <span>{form.salary_min.toLocaleString()}</span>
                  <span>-</span>
                  <span>{form.salary_max.toLocaleString()}</span>
                  <span className="text-sm font-normal text-gray-600">
                    {form.salary_period === "monthly" ? "/mo" : "/yr"}
                  </span>
                </div>
              )}

              {(form.skills_required || form.experience_min) && (
                <div className="flex flex-wrap gap-2">
                  {form.skills_required && (
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium">
                      {form.skills_required}
                    </span>
                  )}
                  {form.experience_min && (
                    <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
                      {form.experience_min}+ years exp
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 pt-6">
              <p className="text-sm text-gray-600 mb-4 line-clamp-4">
                {form.description || "Job description will appear here..."}
              </p>

              {screeningQuestions.length > 0 && (
                <div className="mt-4 p-4 bg-white rounded-xl border">
                  <h4 className="font-semibold text-sm mb-2 text-gray-800">
                    📋 Screening Questions ({screeningQuestions.length})
                  </h4>
                  <div className="space-y-1">
                    {screeningQuestions.slice(0, 2).map((q, i) => (
                      <p key={i} className="text-xs text-gray-600">
                        {q.question || `Question ${i + 1}`}
                      </p>
                    ))}
                    {screeningQuestions.length > 2 && (
                      <p className="text-xs text-gray-500">
                        +{screeningQuestions.length - 2} more
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
              <span>Posted by {user?.email?.split("@")[0]}</span>
              <span className="font-semibold text-blue-500 border border-blue-500 p-2 rounded-lg">Apply Now →</span>
            </div>
          </div>
        </div>
      </div> */}

      {/* AI MODAL */}
      {showAI && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                ✨ AI Job Generator
              </h3>
              <button
                onClick={() => setShowAI(false)}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <input
                placeholder="Job Role (e.g. Fullstack Developer)"
                value={aiForm.role}
                onChange={(e) => setAiForm({ ...aiForm, role: e.target.value })}
                className="w-full border border-gray-200 p-4 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <input
                placeholder="Company Type (e.g. SaaS startup, Fintech)"
                value={aiForm.company}
                onChange={(e) =>
                  setAiForm({ ...aiForm, company: e.target.value })
                }
                className="w-full border border-gray-200 p-4 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <input
                placeholder="Key Skills (e.g. React, Node.js, PostgreSQL)"
                value={aiForm.skills}
                onChange={(e) =>
                  setAiForm({ ...aiForm, skills: e.target.value })
                }
                className="w-full border border-gray-200 p-4 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <input
                placeholder="Experience (e.g. 3-5 years)"
                value={aiForm.experience}
                onChange={(e) =>
                  setAiForm({ ...aiForm, experience: e.target.value })
                }
                className="w-full border border-gray-200 p-4 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={generateJob}
              disabled={aiLoading || !aiForm.role || !aiForm.company}
              className="w-full mt-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
            >
              {aiLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon className="w-5 h-5" />
                  Generate Job Post
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
