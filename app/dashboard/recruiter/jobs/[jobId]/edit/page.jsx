"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../../../lib/supabaseClient";
import Loader from "../../../../../components/common/Loader";
import {
  BriefcaseIcon,
  CurrencyDollarIcon,
  MapPinIcon,
  ClockIcon,
  TagIcon,
  PlusIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export default function EditJobPosting() {
  const { jobId } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [jobData, setJobData] = useState({
    title: "",
    location: "",
    employment_type: "Full-time",
    work_mode: "Hybrid",
    experience_min: "",
    experience_max: "",
    description: "",
    salary_min: "",
    salary_max: "",
    salary_currency: "INR",
    salary_period: "Year",
    skills_required: [],
    skills_optional: [],
    screening_questions: [],
    application_deadline: "",
    status: "draft",
    ai_interview_enabled: false,
    auto_reject_enabled: false,
  });

  const [newSkill, setNewSkill] = useState("");

  /* ---------------- LOAD JOB ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data } = await supabase
        .from("job_posting")
        .select("*")
        .eq("id", jobId)
        .single();

      setJobData({
        ...data,
        experience_min: data.experience_min ?? "",
        experience_max: data.experience_max ?? "",
        salary_min: data.salary_min ?? "",
        salary_max: data.salary_max ?? "",
        skills_required: data.skills_required || [],
        skills_optional: data.skills_optional || [],
        screening_questions: data.screening_questions || [],
        application_deadline: data.application_deadline || "",
      });

      setLoading(false);
    };

    load();
  }, [jobId]);

  const update = (key, value) =>
    setJobData((prev) => ({ ...prev, [key]: value }));

  /* ---------------- SKILLS ---------------- */
  const addSkill = () => {
    if (!newSkill.trim()) return;
    update("skills_required", [...jobData.skills_required, newSkill.trim()]);
    setNewSkill("");
  };

  const removeSkill = (skill) => {
    update(
      "skills_required",
      jobData.skills_required.filter((s) => s !== skill)
    );
  };

  /* ---------------- SAVE ---------------- */
  const saveJob = async (publish = false) => {
    setSaving(true);

    await supabase
      .from("job_posting")
      .update({
        ...jobData,
        status: publish ? "open" : jobData.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    setSaving(false);
    router.push(`/dashboard/recruiter/jobs/${jobId}`);
  };

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading job..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 text-gray-700">
      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Edit Job Posting</h1>
          <p className="text-gray-600 mt-1">
            Update details and keep your job listing fresh
          </p>
        </div>

        {/* BASIC INFO */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center">
            <BriefcaseIcon className="h-5 w-5 mr-2 text-blue-600" />
            <h2 className="font-semibold">Basic Information</h2>
          </div>

          <div className="p-6 space-y-6">
            <input
              value={jobData.title}
              onChange={(e) => update("title", e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg"
              placeholder="Job Title"
            />

            <div className="grid md:grid-cols-2 gap-6">
              <div className="relative">
                <MapPinIcon className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
                <input
                  value={jobData.location}
                  onChange={(e) => update("location", e.target.value)}
                  className="pl-10 w-full px-4 py-3 border border-gray-200 rounded-lg"
                  placeholder="Location"
                />
              </div>

              <select
                value={jobData.employment_type}
                onChange={(e) => update("employment_type", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg"
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
              </select>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <input
                type="number"
                placeholder="Min Experience"
                value={jobData.experience_min}
                onChange={(e) => update("experience_min", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg"
              />
              <input
                type="number"
                placeholder="Max Experience"
                value={jobData.experience_max}
                onChange={(e) => update("experience_max", e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* DESCRIPTION */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center">
            <ClockIcon className="h-5 w-5 mr-2 text-blue-600" />
            <h2 className="font-semibold">Job Description</h2>
          </div>
          <div className="p-6">
            <textarea
              rows={6}
              value={jobData.description}
              onChange={(e) => update("description", e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        {/* SKILLS */}
        <div className="bg-white rounded-lg border border-gray-200 mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center">
            <TagIcon className="h-5 w-5 mr-2 text-blue-600" />
            <h2 className="font-semibold">Skills</h2>
          </div>
          <div className="p-6">
            <div className="flex gap-3 mb-4">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-200 rounded-lg"
                placeholder="Add skill"
              />
              <button
                type="button"
                onClick={addSkill}
                className="px-4 py-3 bg-blue-600 text-white rounded-lg"
              >
                <PlusIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {jobData.skills_required.map((skill) => (
                <span
                  key={skill}
                  className="flex items-center bg-blue-50 text-blue-700 px-3 py-1 rounded-lg"
                >
                  {skill}
                  <button
                    onClick={() => removeSkill(skill)}
                    className="ml-2"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex justify-end gap-4">
          <button
            onClick={() => saveJob(false)}
            className="px-6 py-3 border border-gray-200 rounded-lg"
          >
            Save Draft
          </button>
          <button
            disabled={saving}
            onClick={() => saveJob(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg"
          >
            {saving ? "Saving..." : "Update Job"}
          </button>
        </div>
      </div>
    </div>
  );
}
