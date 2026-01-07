"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  UserIcon,
  BriefcaseIcon,
  PencilSquareIcon,
  CheckIcon,
  PhoneIcon,
  LinkIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  BuildingOfficeIcon,
  CodeBracketIcon,
  IdentificationIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import { ResumeView } from "../../../components/dashboard/candidate/ResumeView";

const REQUIRED_FIELDS = [
  { key: "about", label: "About" },
  { key: "skills", label: "Skills" },
  { key: "current_role", label: "Current role" },
  { key: "current_company", label: "Current company" },
];

export default function CandidateProfilePage() {
  const { user, loading } = useAuth();

  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const [activeTab, setActiveTab] = useState("profile"); // profile | resume

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    about: "",
    phone_no: "",
    current_role: "",
    current_company: "",
    current_location: "",
    education: [],
    skills: [],
    experience_years: "",
    notice_period_days: "",
    preferred_work_mode: "",
    expected_ctc_min: "",
    expected_ctc_max: "",
    open_to_work: false,
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    work_experience: [],
    projects: [],
    is_public: false,
    public_slug: "",
  });

  const generateSlug = (first, last) =>
    `${first}-${last}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data } = await supabase
        .from("candidate_profile")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (data) {
        setForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          about: data.about || "",
          phone_no: data.phone_no || "",
          current_role: data.current_role || "",
          current_company: data.current_company || "",
          current_location: data.current_location || "",
          skills: data.skills || [],
          experience_years: data.experience_years ?? "",
          notice_period_days: data.notice_period_days ?? "",
          preferred_work_mode: data.preferred_work_mode || "",
          expected_ctc_min: data.expected_ctc_min ?? "",
          expected_ctc_max: data.expected_ctc_max ?? "",
          open_to_work: data.open_to_work ?? false,
          linkedin_url: data.linkedin_url || "",
          github_url: data.github_url || "",
          portfolio_url: data.portfolio_url || "",
          work_experience: data.work_experience || [],
          projects: data.projects || [],
          education: data.education || [],
          is_public: data.is_public ?? false,
          public_slug: data.public_slug || "",
        });
      }
      setFetching(false);
    };

    load();
  }, [user]);

  useEffect(() => {
    if (!form.public_slug && form.first_name && form.last_name) {
      setForm((prev) => ({
        ...prev,
        public_slug: generateSlug(prev.first_name, prev.last_name),
      }));
    }
  }, [form.first_name, form.last_name]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  // Array handlers
  const addItem = (section) => {
    const newItem =
      section === "work_experience"
        ? {
            company_name: "",
            role: "",
            start_date: "",
            end_date: "",
            currently_working: false,
            description: "",
          }
        : section === "projects"
        ? { project_name: "", project_link: "", description: "" }
        : { degree: "", university: "", start_year: "", end_year: "" };

    setForm((prev) => ({
      ...prev,
      [section]: [...prev[section], newItem],
    }));
  };

  const updateItem = (section, index, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeItem = (section, index) => {
    setForm((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  };

  const saveProfile = async () => {
    setSaving(true);

    let finalSlug = form.public_slug;

    // If profile is being made public but slug is missing
    if (form.is_public && !finalSlug) {
      if (form.first_name && form.last_name) {
        finalSlug = generateSlug(form.first_name, form.last_name);
      } else {
        alert("Please add first and last name before making profile public.");
        setSaving(false);
        return;
      }
    }

    const payload = {
      user_id: user.id,
      ...form,
      experience_years: form.experience_years
        ? Number(form.experience_years)
        : null,
      notice_period_days: form.notice_period_days
        ? Number(form.notice_period_days)
        : null,
      expected_ctc_min: form.expected_ctc_min
        ? Number(form.expected_ctc_min)
        : null,
      expected_ctc_max: form.expected_ctc_max
        ? Number(form.expected_ctc_max)
        : null,
      updated_at: new Date().toISOString(),
      is_public: form.is_public,
      public_slug: finalSlug,
    };

    await supabase
      .from("candidate_profile")
      .upsert(payload, { onConflict: "user_id" });

    setEditMode(false);
    setSaving(false);
  };

  const totalFields = {
    basic: [
      form.first_name,
      form.last_name,
      form.about,
      form.phone_no,
      form.current_location,
    ].filter((f) => f && f.toString().trim()).length,
    professional: [
      form.current_role,
      form.current_company,
      form.skills.length > 0,
      form.experience_years,
    ].filter(Boolean).length,
    experience: form.work_experience.length > 0 ? 1 : 0,
    projects: form.projects.length > 0 ? 1 : 0,
    education: form.education.length > 0 ? 1 : 0,
    links: [form.linkedin_url, form.github_url].filter(
      (f) => f && f.toString().trim()
    ).length,
  };

  const totalMax = 5 + 4 + 1 + 1 + 1 + 2;
  const totalFilled = Object.values(totalFields).reduce((a, b) => a + b, 0);
  const overallPercentage = Math.round((totalFilled / totalMax) * 100);

  // Required fields for basic progress
  const filledCount = REQUIRED_FIELDS.filter(
    (f) => form[f.key] && form[f.key].toString().trim().length > 0
  ).length;

  const completionPercentage = Math.round(
    (filledCount / REQUIRED_FIELDS.length) * 100
  );

  const missingFields = REQUIRED_FIELDS.filter(
    (f) => !form[f.key] || !form[f.key].toString().trim()
  );

  useEffect(() => {
    const handler = (e) => {
      if (!editMode) return;
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [editMode]);

  const [skillInput, setSkillInput] = useState({
    name: "",
    experience_years: "",
  });

  const addSkill = () => {
    if (!skillInput.name.trim()) return;

    // prevent duplicates
    if (
      form.skills.some(
        (s) => s.name.toLowerCase() === skillInput.name.toLowerCase()
      )
    )
      return;

    setForm((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        {
          name: skillInput.name.trim(),
          experience_years: Number(skillInput.experience_years) || 0,
        },
      ],
    }));

    setSkillInput({ name: "", experience_years: "" });
  };

  const removeSkill = (index) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  if (loading || fetching) {
    return <Loader fullScreen role="candidate" text="Loading profile..." />;
  }

  /* ================= UI ================= */

  console.log("form the skills :", form.skills);

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Candidate Profile
        </h1>
        <p className="text-gray-600 mt-1">
          This is what recruiters & AI interviews see
        </p>
      </div>

      <div className="flex justify-between">
        <div className="flex gap-2 border-b">
          {["profile", "resume"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                activeTab === tab
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "profile" ? "Profile" : "Resume"}
            </button>
          ))}
        </div>
        {editMode && (
          <div className="flex gap-2">
            <button
              onClick={() => setEditMode(false)}
              className="px-8 py-2 text-sm border border-gray-200 rounded-md text-gray-500 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              onClick={saveProfile}
              disabled={saving}
              className="px-8 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {activeTab === "profile" && (
        <>
          {/* PROFILE SUMMARY */}
          <div className="bg-white border rounded-2xl p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            {/* LEFT */}
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className="h-16 w-16 rounded-full border bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden">
                <span className="text-white text-xl font-bold">
                  {form.first_name ? form.first_name[0].toUpperCase() : "C"}
                </span>
              </div>

              {/* Info */}
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-gray-900 leading-tight">
                  {form.first_name + " " + form.last_name || "Your Name"}
                </h2>
                <p className="text-sm text-gray-500">
                  {form.current_role || "Role"} ·{" "}
                  {form.current_company || "Company"} ·{" "}
                  {form.experience_years
                    ? `${form.experience_years} yrs`
                    : "Experience"}
                </p>

                {form.about && (
                  <p className="text-sm text-gray-600 max-w-xl line-clamp-4 mt-1">
                    {form.about}
                  </p>
                )}

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mt-2">
                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                      form.open_to_work
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {form.open_to_work
                      ? "Actively looking"
                      : "Not actively looking"}
                  </span>

                  <p
                    className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                      form.is_public
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {form.is_public
                      ? "Visible to recruiters"
                      : "Private - only you can see this profile"}
                  </p>

                  {overallPercentage === 100 && (
                    <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-green-50 text-green-700">
                      ✔ Profile complete
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT */}
            {!editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-500 rounded-lg text-sm font-medium hover:bg-gray-100 transition"
              >
                <PencilSquareIcon className="w-4 h-4" />
                Edit profile
              </button>
            )}
          </div>

          {/* MAIN GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT */}
            <div className="lg:col-span-2 space-y-6">
              <Card title="Personal Information">
                {/* <Card title="Personal Information"> */}
                {/* First & Last Name */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field
                    icon={<UserIcon />}
                    label="First Name"
                    highlight={!form.first_name}
                  >
                    {editMode ? (
                      <input
                        name="first_name"
                        value={form.first_name}
                        onChange={handleChange}
                        className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                        placeholder="First name"
                      />
                    ) : (
                      <Value>{form.first_name || "—"}</Value>
                    )}
                  </Field>

                  <Field
                    icon={<UserIcon />}
                    label="Last Name"
                    highlight={!form.last_name}
                  >
                    {editMode ? (
                      <input
                        name="last_name"
                        value={form.last_name}
                        onChange={handleChange}
                        className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                        placeholder="Last name"
                      />
                    ) : (
                      <Value>{form.last_name || "—"}</Value>
                    )}
                  </Field>
                </div>

                <Field
                  icon={<UserIcon />}
                  label="About"
                  highlight={!form.about}
                >
                  {editMode ? (
                    <textarea
                      name="about"
                      value={form.about}
                      onChange={handleChange}
                      rows={3}
                      maxLength={300}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg resize-none"
                      placeholder="Tell recruiters about your background and expertise"
                    />
                  ) : (
                    <Value>{form.about || "—"}</Value>
                  )}
                </Field>

                <Field
                  icon={<PhoneIcon />}
                  label="Phone"
                  highlight={!form.phone_no}
                >
                  {editMode ? (
                    <input
                      name="phone_no"
                      value={form.phone_no}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <Value>{form.phone_no || "—"}</Value>
                  )}
                </Field>

                <Field icon={<MapPinIcon />} label="Location">
                  {editMode ? (
                    <input
                      name="current_location"
                      value={form.current_location}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                      placeholder="City, Country"
                    />
                  ) : (
                    <Value>{form.current_location || "—"}</Value>
                  )}
                </Field>
              </Card>

              <Card title="Professional Summary">
                <Field
                  icon={<IdentificationIcon />}
                  label="Current Role"
                  highlight={!form.current_role}
                >
                  {editMode ? (
                    <input
                      name="current_role"
                      value={form.current_role}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <Value>{form.current_role || "—"}</Value>
                  )}
                </Field>

                <Field
                  icon={<BuildingOfficeIcon />}
                  label="Current Company"
                  highlight={!form.current_company}
                >
                  {editMode ? (
                    <input
                      name="current_company"
                      value={form.current_company}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <Value>{form.current_company || "—"}</Value>
                  )}
                </Field>

                <Field
                  icon={<BriefcaseIcon />}
                  label="Skills"
                  highlight={form.skills.length === 0}
                >
                  {editMode ? (
                    <>
                      {/* Skill chips */}
                      <div className="flex flex-wrap gap-2 mb-3 text-gray-500">
                        {form.skills.map((skill, i) => (
                          <span
                            key={i}
                            className="flex items-center gap-2 px-3 py-1 text-xs bg-indigo-50 text-indigo-700 rounded-full"
                          >
                            {skill.name} · {skill.experience_years} yrs
                            <button
                              type="button"
                              onClick={() => removeSkill(i)}
                              className="text-indigo-400 hover:text-indigo-700"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>

                      {/* Input */}
                      <div className="flex gap-2 text-gray-500">
                        <input
                          value={skillInput.name}
                          onChange={(e) =>
                            setSkillInput((p) => ({
                              ...p,
                              name: e.target.value,
                            }))
                          }
                          placeholder="Skill (e.g. React)"
                          className="flex-1 border border-gray-200 rounded-lg p-2 text-sm"
                        />

                        <input
                          type="number"
                          min="0"
                          value={skillInput.experience_years}
                          onChange={(e) =>
                            setSkillInput((p) => ({
                              ...p,
                              experience_years: e.target.value,
                            }))
                          }
                          placeholder="Years"
                          className="w-24 border border-gray-200 rounded-lg p-2 text-sm"
                        />

                        <button
                          type="button"
                          onClick={addSkill}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
                        >
                          Add
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {form.skills.map((skill, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 text-xs bg-indigo-50 text-indigo-700 rounded-full"
                        >
                          {skill.name} · {skill.experience_years} yrs
                        </span>
                      ))}
                    </div>
                  )}
                </Field>

                <Field icon={<BriefcaseIcon />} label="Total Experience">
                  {editMode ? (
                    <input
                      name="experience_years"
                      type="number"
                      value={form.experience_years}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                      placeholder="Years"
                    />
                  ) : (
                    <Value>
                      {form.experience_years
                        ? `${form.experience_years} years`
                        : "—"}
                    </Value>
                  )}
                </Field>

                <Field icon={<BriefcaseIcon />} label="Notice Period (days)">
                  {editMode ? (
                    <input
                      name="notice_period_days"
                      type="number"
                      value={form.notice_period_days}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                      placeholder="Days"
                    />
                  ) : (
                    <Value>
                      {form.notice_period_days
                        ? `${form.notice_period_days} days`
                        : "—"}
                    </Value>
                  )}
                </Field>
              </Card>

              {/* ARRAY SECTIONS */}
              <ExperienceSection
                type="work"
                title="Work Experience"
                items={form.work_experience}
                editMode={editMode}
                onAdd={() => addItem("work_experience")}
                onUpdate={(index, field, value) =>
                  updateItem("work_experience", index, field, value)
                }
                onRemove={(index) => removeItem("work_experience", index)}
              />

              <ExperienceSection
                type="project"
                title="Projects"
                items={form.projects}
                editMode={editMode}
                onAdd={() => addItem("projects")}
                onUpdate={(index, field, value) =>
                  updateItem("projects", index, field, value)
                }
                onRemove={(index) => removeItem("projects", index)}
              />

              <ExperienceSection
                type="education"
                title="Education"
                items={form.education}
                editMode={editMode}
                onAdd={() => addItem("education")}
                onUpdate={(index, field, value) =>
                  updateItem("education", index, field, value)
                }
                onRemove={(index) => removeItem("education", index)}
              />

              <Card title="Links">
                <Field icon={<LinkIcon />} label="LinkedIn">
                  {editMode ? (
                    <input
                      name="linkedin_url"
                      value={form.linkedin_url}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <LinkValue href={form.linkedin_url}>
                      {form.linkedin_url}
                    </LinkValue>
                  )}
                </Field>

                <Field icon={<CodeBracketIcon />} label="GitHub">
                  {editMode ? (
                    <input
                      name="github_url"
                      value={form.github_url}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <LinkValue href={form.github_url}>
                      {form.github_url}
                    </LinkValue>
                  )}
                </Field>

                <Field icon={<LinkIcon />} label="Portfolio">
                  {editMode ? (
                    <input
                      name="portfolio_url"
                      value={form.portfolio_url}
                      onChange={handleChange}
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    />
                  ) : (
                    <LinkValue href={form.portfolio_url}>
                      {form.portfolio_url}
                    </LinkValue>
                  )}
                </Field>
              </Card>
            </div>

            {/* RIGHT */}
            <div className="space-y-6">
              <div className="bg-white border rounded-2xl p-6 space-y-5">
                <h3 className="font-semibold text-gray-900 text-sm">
                  Visibility & Availability
                </h3>

                {/* OPEN TO WORK */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Open to work
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Let recruiters know you’re actively looking for
                      opportunities.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.open_to_work}
                      onChange={(e) =>
                        setForm({ ...form, open_to_work: e.target.checked })
                      }
                      disabled={!editMode}
                      className="sr-only peer"
                    />

                    <div
                      className={`
      w-11 h-6 rounded-full transition
      ${form.open_to_work ? "bg-green-500" : "bg-amber-400"}
      ${!editMode ? "opacity-60 cursor-not-allowed" : ""}
    `}
                    ></div>

                    <div
                      className={`
      absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition
      ${form.open_to_work ? "translate-x-5" : ""}
    `}
                    ></div>
                  </label>
                </div>

                <div className="border-t" />

                {/* PUBLIC PROFILE */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Public profile
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Make your profile visible to recruiters and shareable via
                      link.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_public}
                      onChange={(e) =>
                        setForm({ ...form, is_public: e.target.checked })
                      }
                      disabled={
                        !editMode || !form.first_name || !form.last_name
                      }
                      className="sr-only peer"
                    />
                    {(!form.first_name || !form.last_name) && (
                      <p className="text-xs text-amber-600 mt-1">
                        Add first and last name to enable public profile
                      </p>
                    )}

                    <div
                      className={`
      w-11 h-6 rounded-full transition
      ${form.is_public ? "bg-green-600" : "bg-amber-400"}
      ${!editMode ? "opacity-60 cursor-not-allowed" : ""}
    `}
                    ></div>

                    <div
                      className={`
      absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition
      ${form.is_public ? "translate-x-5" : ""}
    `}
                    ></div>
                  </label>
                </div>

                {/* PUBLIC LINK */}
                {form.is_public && form.public_slug && (
                  <div className="mt-3 bg-gray-50 border rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">
                      Public profile link
                    </p>

                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={`${window.location.origin}/candidates/${form.public_slug}`}
                        className="flex-1 text-sm bg-white border rounded-md px-2 py-1 text-gray-700"
                      />
                      <button
                        onClick={() =>
                          navigator.clipboard.writeText(
                            `${window.location.origin}/candidates/${form.public_slug}`
                          )
                        }
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}

                {!form.is_public && (
                  <p className="text-xs text-gray-400">
                    Your profile is private and not accessible publicly.
                  </p>
                )}
              </div>

              <div className="bg-white border rounded-2xl p-6 space-y-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 text-sm">
                    Profile Strength
                  </h3>

                  {/* MAIN CIRCULAR PROGRESS */}
                  <div className="flex justify-center">
                    <div className="relative w-32 h-32">
                      <CircularProgress percentage={overallPercentage} />
                      <div className="absolute left-5 top-5 flex flex-col items-center justify-center">
                        <div className="text-md font-bold text-gray-900">
                          {overallPercentage}%
                        </div>
                        <div className="text-xs text-gray-400 text-center">
                          {overallPercentage === 100
                            ? "Complete!"
                            : "In progress"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION BREAKDOWN */}
                  <div className="space-y-3 pt-4 border-t border-gray-100">
                    <CompletionBar
                      label="Basic Info"
                      filled={totalFields.basic}
                      total={5}
                    />
                    <CompletionBar
                      label="Professional"
                      filled={totalFields.professional}
                      total={4}
                    />
                    <CompletionBar
                      label="Work Experience"
                      filled={totalFields.experience}
                      total={1}
                    />
                    <CompletionBar
                      label="Projects"
                      filled={totalFields.projects}
                      total={1}
                    />
                    <CompletionBar
                      label="Education"
                      filled={totalFields.education}
                      total={1}
                    />
                    <CompletionBar
                      label="Links"
                      filled={totalFields.links}
                      total={2}
                    />
                  </div>
                </div>

                {/* MISSING FIELDS */}
                {missingFields.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-amber-900 mb-2 flex items-center gap-2">
                      <ExclamationTriangleIcon className="w-4 h-4" />
                      Missing Required Fields
                    </p>
                    <ul className="text-sm text-amber-800 space-y-1">
                      {missingFields.map((f) => (
                        <li key={f.key}>• {f.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* INFO */}
              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Why this matters
                </h3>
                <p className="text-sm text-gray-600">
                  Recruiters spend 7 seconds reviewing profiles. Complete
                  profiles with work experience and projects get 3x more
                  interview calls.
                </p>
              </div>
            </div>
          </div>

          {/* STICKY SAVE BAR */}
          {editMode && (
            <div className="sticky bottom-0 bg-white/90 backdrop-blur border-t px-6 py-4 flex justify-between items-center z-50">
              <span className="text-sm text-gray-500">
                You have unsaved changes
              </span>

              <div className="sticky bottom-0 bg-white px-6 flex justify-end gap-3 z-50">
                <button
                  onClick={() => setEditMode(false)}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500"
                >
                  Cancel
                </button>
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  <CheckIcon className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "resume" && <ResumeView candidateInformation={form} />}
    </div>
  );
}

/* ---------------- UI COMPONENTS ---------------- */

const Card = ({ title, children }) => (
  <div className="bg-white border rounded-xl overflow-hidden">
    <div className="px-6 py-4 border-b bg-gray-50">
      <h2 className="font-semibold text-gray-900">{title}</h2>
    </div>
    <div className="p-6 space-y-6">{children}</div>
  </div>
);

const Field = ({ icon, label, children, highlight }) => (
  <div
    className={`grid grid-cols-[32px_1fr] gap-4 items-start ${
      highlight ? "animate-pulse" : ""
    }`}
  >
    <div
      className={`p-2 rounded-lg flex-shrink-0 ${
        highlight ? "bg-amber-100 text-amber-600" : "bg-gray-100 text-gray-400"
      }`}
    >
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      {children}
    </div>
  </div>
);

const LinkValue = ({ href, children }) => {
  if (!href) return <Value>—</Value>;
  const url = href.startsWith("http") ? href : `https://${href}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-blue-600 hover:underline break-all"
    >
      {children}
    </a>
  );
};

const Value = ({ children }) => (
  <p className="font-medium text-gray-900">{children}</p>
);

const CircularProgress = ({ percentage }) => {
  const radius = 45;
  const stroke = 6;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // Color based on percentage
  let strokeColor = "#EF4444"; // Red
  if (percentage >= 75) strokeColor = "#10B981"; // Green
  else if (percentage >= 50) strokeColor = "#F59E0B"; // Amber
  else if (percentage >= 25) strokeColor = "#3B82F6"; // Blue

  return (
    <svg height="150" width="150" className="drop-shadow-sm">
      <circle
        stroke="#E5E7EB"
        fill="transparent"
        strokeWidth={stroke}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
      <circle
        stroke={strokeColor}
        fill="transparent"
        strokeWidth={stroke}
        strokeDasharray={`${circumference} ${circumference}`}
        style={{ strokeDashoffset }}
        strokeLinecap="round"
        r={normalizedRadius}
        cx={radius}
        cy={radius}
        className="transition-all duration-500"
      />
    </svg>
  );
};

const CompletionBar = ({ label, filled, total }) => {
  const percentage = Math.round((filled / total) * 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-gray-600 font-medium">{label}</span>
        <span className="text-xs text-gray-500">
          {filled}/{total}
        </span>
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            percentage === 100
              ? "bg-green-500"
              : percentage >= 50
              ? "bg-blue-500"
              : "bg-amber-500"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

const ExperienceSection = ({
  type, // "work" | "project" | "education"
  title,
  items,
  editMode,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  const getTitle = (item) => {
    if (type === "work") return item.company_name || "Company";
    if (type === "project") return item.project_name || "Project";
    if (type === "education") return item.degree || "Degree";
  };

  const getSubtitle = (item) => {
    if (type === "work") return item.role;
    if (type === "education") return item.university;
    return null;
  };

  return (
    <Card title={title}>
      {editMode && (
        <div className="mb-6">
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition"
          >
            <PencilSquareIcon className="w-4 h-4" />
            Add {title.toLowerCase()}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {editMode
              ? `No ${title.toLowerCase()} added yet.`
              : `No ${title.toLowerCase()} listed`}
          </div>
        ) : (
          items.map((item, index) => (
            <div
              key={index}
              className="border border-gray-200 rounded-xl p-6 relative group"
            >
              {editMode && (
                <button
                  onClick={() => onRemove(index)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 opacity-0 group-hover:opacity-100 transition"
                >
                  ×
                </button>
              )}

              {/* ================= VIEW MODE ================= */}
              {!editMode ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-gray-900">
                        {getTitle(item)}
                      </h4>

                      {getSubtitle(item) && (
                        <span className="px-2.5 py-1 text-xs bg-blue-50 text-blue-700 rounded-full">
                          {getSubtitle(item)}
                        </span>
                      )}
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-sm text-gray-600">{item.description}</p>
                  )}

                  {type === "project" && item.project_link && (
                    <a
                      href={
                        item.project_link.startsWith("http")
                          ? item.project_link
                          : `https://${item.project_link}`
                      }
                      target="_blank"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View Project
                    </a>
                  )}

                  <div className="text-xs text-gray-500 ">
                    {type === "work" && (
                      <span>
                        {item.start_date} —{" "}
                        {item.currently_working ? "Present" : item.end_date}
                      </span>
                    )}

                    {type === "education" && (
                      <span>
                        {item.start_year} - {item.end_year}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                /* ================= EDIT MODE ================= */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* -------- WORK -------- */}
                    {type === "work" && (
                      <>
                        <FieldSimple
                          label="Company Name"
                          value={item.company_name}
                          onChange={(v) => onUpdate(index, "company_name", v)}
                        />

                        <FieldSimple
                          label="Role"
                          value={item.role}
                          onChange={(v) => onUpdate(index, "role", v)}
                        />

                        <FieldSimple
                          type="month"
                          label="Start Date"
                          value={item.start_date}
                          onChange={(v) => onUpdate(index, "start_date", v)}
                        />

                        {!item.currently_working && (
                          <FieldSimple
                            type="month"
                            label="End Date"
                            value={item.end_date}
                            onChange={(v) => onUpdate(index, "end_date", v)}
                          />
                        )}

                        <FieldCheckbox
                          label="Currently working"
                          checked={item.currently_working}
                          onChange={(v) => {
                            onUpdate(index, "currently_working", v);
                            if (v) onUpdate(index, "end_date", "");
                          }}
                        />
                      </>
                    )}

                    {/* -------- PROJECT -------- */}
                    {type === "project" && (
                      <>
                        <FieldSimple
                          label="Project Name"
                          value={item.project_name}
                          onChange={(v) => onUpdate(index, "project_name", v)}
                        />

                        <FieldSimple
                          label="Project Link"
                          value={item.project_link}
                          onChange={(v) => onUpdate(index, "project_link", v)}
                        />
                      </>
                    )}

                    {/* -------- EDUCATION -------- */}
                    {type === "education" && (
                      <>
                        <FieldSimple
                          label="Degree"
                          value={item.degree}
                          onChange={(v) => onUpdate(index, "degree", v)}
                        />

                        <FieldSimple
                          label="University"
                          value={item.university}
                          onChange={(v) => onUpdate(index, "university", v)}
                        />

                        <FieldSimple
                          label="Start Year"
                          type="number"
                          value={item.start_year}
                          onChange={(v) => onUpdate(index, "start_year", v)}
                        />

                        <FieldSimple
                          label="End Year"
                          type="number"
                          value={item.end_year}
                          onChange={(v) => onUpdate(index, "end_year", v)}
                        />
                      </>
                    )}
                  </div>

                  {"description" in item && (
                    <div>
                      <label className="text-sm text-gray-500 mb-1 block">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={item.description || ""}
                        onChange={(e) =>
                          onUpdate(index, "description", e.target.value)
                        }
                        className="w-full border border-gray-200 rounded-lg p-2 text-sm text-gray-500"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

const FieldSimple = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}) => (
  <div>
    <label className="text-sm text-gray-500 mb-1 block">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg text-sm"
      placeholder={placeholder}
    />
  </div>
);

const FieldCheckbox = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded cursor-pointer"
    />
    <span className="text-gray-700">{label}</span>
  </label>
);
