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
  ArrowUpTrayIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import { ResumeView } from "../../../components/dashboard/candidate/ResumeView";
import Button from "../../../components/ui/Button";
import ResumeUpload from "@/app/components/dashboard/candidate/ResumeUpload";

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

  const [showResumeUpload, setShowResumeUpload] = useState(false);

  const handleResumeParsed = (parsedData) => {
    setForm((prev) => ({
      ...prev,
      first_name: parsedData.first_name || prev.first_name,
      last_name: parsedData.last_name || prev.last_name,
      about: parsedData.about || prev.about,
      phone_no: parsedData.phone_no || prev.phone_no,
      current_role: parsedData.current_role || prev.current_role,
      current_company: parsedData.current_company || prev.current_company,
      current_location: parsedData.current_location || prev.current_location,

      skills:
        parsedData.skills && parsedData.skills.length > 0
          ? [
              ...prev.skills,
              ...parsedData.skills.filter(
                (newSkill) =>
                  !prev.skills.some(
                    (s) => s.name.toLowerCase() === newSkill.name.toLowerCase(),
                  ),
              ),
            ]
          : prev.skills,

      experience_years: parsedData.experience_years || prev.experience_years,
      linkedin_url: parsedData.linkedin_url || prev.linkedin_url,
      github_url: parsedData.github_url || prev.github_url,
      portfolio_url: parsedData.portfolio_url || prev.portfolio_url,

      work_experience:
        parsedData.work_experience && parsedData.work_experience.length > 0
          ? [...prev.work_experience, ...parsedData.work_experience]
          : prev.work_experience,

      projects:
        parsedData.projects && parsedData.projects.length > 0
          ? [...prev.projects, ...parsedData.projects]
          : prev.projects,

      education:
        parsedData.education && parsedData.education.length > 0
          ? [...prev.education, ...parsedData.education]
          : prev.education,
    }));

    setEditMode(true);
    alert("Resume parsed successfully! Please review and save your profile.");
  };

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

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };

      if (
        !next.public_slug &&
        (name === "first_name" || name === "last_name") &&
        next.first_name &&
        next.last_name
      ) {
        next.public_slug = generateSlug(next.first_name, next.last_name);
      }

      return next;
    });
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
        i === index ? { ...item, [field]: value } : item,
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
      (f) => f && f.toString().trim(),
    ).length,
  };

  const totalMax = 5 + 4 + 1 + 1 + 1 + 2;
  const totalFilled = Object.values(totalFields).reduce((a, b) => a + b, 0);
  const overallPercentage = Math.round((totalFilled / totalMax) * 100);

  // Required fields for basic progress
  const filledCount = REQUIRED_FIELDS.filter(
    (f) => form[f.key] && form[f.key].toString().trim().length > 0,
  ).length;

  const completionPercentage = Math.round(
    (filledCount / REQUIRED_FIELDS.length) * 100,
  );

  const missingFields = REQUIRED_FIELDS.filter(
    (f) => !form[f.key] || !form[f.key].toString().trim(),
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
        (s) => s.name.toLowerCase() === skillInput.name.toLowerCase(),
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
    return <Loader fullScreen text="Loading profile..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-4 md:p-6">
      {/* HEADER */}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Candidate Profile</h1>
          <p className="text-sm text-gray-500">
            This is what recruiters & AI interviews see
          </p>
        </div>

        {!editMode && (
          <Button
            onClick={() => setShowResumeUpload(true)}
            variant="secondary"
            leftIcon={<ArrowUpTrayIcon className="w-4 h-4" />}
          >
            Upload Resume
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between gap-4">
        {/* TABS */}
        <div className="flex gap-2 border-b border-gray-200">
          {["profile", "resume"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                activeTab === tab
                  ? "border-[#39b7fb] text-[#39b7fb]"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "profile" ? "Profile" : "Resume"}
            </button>
          ))}
        </div>

        {/* ACTIONS */}
        {editMode && (
          <div className="flex gap-2">
            <Button onClick={() => setEditMode(false)} variant="secondary">
              Cancel
            </Button>

            <Button
              onClick={saveProfile}
              disabled={saving}
              leftIcon={<CheckIcon className="w-4 h-4" />}
              className="bg-[#39b7fb] hover:bg-[#1ea7ea]"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>

      {activeTab === "profile" && (
        <>
          {/* PROFILE SUMMARY */}
          <div className="bg-white border border-gray-100 rounded-xl p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            {/* LEFT */}
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className="h-16 w-16 rounded-full bg-[#b9e5ff] flex items-center justify-center overflow-hidden ring-2 ring-[#39b7fb]/40">
                <span className="text-[#1e9fe6] text-xl font-bold">
                  {form.first_name ? form.first_name[0].toUpperCase() : "C"}
                </span>
              </div>

              {/* Info */}
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-gray-900 leading-tight">
                  {form.first_name || form.last_name
                    ? `${form.first_name} ${form.last_name}`
                    : "Your Name"}
                </h2>

                <p className="text-sm text-gray-500">
                  {form.current_role || "Role"} ·{" "}
                  {form.current_company || "Company"} ·{" "}
                  {form.experience_years
                    ? `${form.experience_years} yrs`
                    : "Experience"}
                </p>

                {form.about && (
                  <p className="text-sm text-gray-600 max-w-xl line-clamp-3 mt-2">
                    {form.about}
                  </p>
                )}

                {/* TAGS */}
                <div className="flex flex-wrap gap-2 mt-3">
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${
                      form.open_to_work
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {form.open_to_work
                      ? "Open to work"
                      : "Not actively looking"}
                  </span>

                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${
                      form.is_public
                        ? "bg-[#b9e5ff] text-[#1e9fe6]"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {form.is_public
                      ? "Visible to recruiters"
                      : "Private profile"}
                  </span>

                  {overallPercentage === 100 && (
                    <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-50 text-green-700">
                      ✔ Profile complete
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT */}
            {!editMode && (
              <Button
                onClick={() => setEditMode(true)}
                variant="secondary"
                leftIcon={<PencilSquareIcon className="w-4 h-4" />}
                className="self-start"
              >
                Edit profile
              </Button>
            )}
          </div>

          {/* MAIN GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* LEFT */}
            <div className="lg:col-span-2 space-y-4">
              <Card title="Personal Information">
                {/* <Card title="Personal Information"> */}
                {/* First & Last Name */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                        className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm resize-none"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                      placeholder="e.g. Frontend Developer"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                   text-gray-700 focus:outline-none focus:ring-2
                   focus:ring-[#39b7fb]/30"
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
                      placeholder="Company name"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                   text-gray-700 focus:outline-none focus:ring-2
                   focus:ring-[#39b7fb]/30"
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
                      {/* SKILL CHIPS */}
                      <div className="flex flex-wrap gap-2 mb-3">
                        {form.skills.map((skill, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-2 px-3 py-1 text-xs
                         rounded-full bg-[#39b7fb]/10 text-[#39b7fb]"
                          >
                            {skill.name} · {skill.experience_years} yrs
                            <button
                              type="button"
                              onClick={() => removeSkill(i)}
                              className="text-[#39b7fb]/60 hover:text-[#39b7fb]"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>

                      {/* INPUT */}
                      <div className="flex gap-2">
                        <input
                          value={skillInput.name}
                          onChange={(e) =>
                            setSkillInput((p) => ({
                              ...p,
                              name: e.target.value,
                            }))
                          }
                          placeholder="Skill (e.g. React)"
                          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm
                       text-gray-700 focus:outline-none focus:ring-2
                       focus:ring-[#39b7fb]/30"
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
                          className="w-24 rounded-lg border border-gray-200 px-3 py-2 text-sm
                       text-gray-700 focus:outline-none focus:ring-2
                       focus:ring-[#39b7fb]/30"
                        />

                        <Button onClick={addSkill} size="sm">
                          Add
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {form.skills.map((skill, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 text-xs rounded-full
                       bg-[#39b7fb]/10 text-[#39b7fb]"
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
                      placeholder="Years"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                   text-gray-700 focus:outline-none focus:ring-2
                   focus:ring-[#39b7fb]/30"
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
                      placeholder="Days"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                   text-gray-700 focus:outline-none focus:ring-2
                   focus:ring-[#39b7fb]/30"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
                      className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm"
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
            <div className="space-y-4">
              {/* VISIBILITY & AVAILABILITY */}
              <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
                <h3 className="text-sm font-semibold text-gray-900">
                  Visibility & Availability
                </h3>

                {/* OPEN TO WORK */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Open to work
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Let recruiters know you’re actively looking.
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
                      className={`w-11 h-6 rounded-full transition
            ${form.open_to_work ? "bg-[#39b7fb]" : "bg-gray-300"}
            ${!editMode ? "opacity-60 cursor-not-allowed" : ""}
          `}
                    />
                    <div
                      className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition
            ${form.open_to_work ? "translate-x-5" : ""}
          `}
                    />
                  </label>
                </div>

                <div className="border-t border-gray-100" />

                {/* PUBLIC PROFILE */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Public profile
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Make your profile visible and shareable.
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

                    <div
                      className={`w-11 h-6 rounded-full transition
            ${form.is_public ? "bg-[#39b7fb]" : "bg-gray-300"}
            ${!editMode ? "opacity-60 cursor-not-allowed" : ""}
          `}
                    />
                    <div
                      className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition
            ${form.is_public ? "translate-x-5" : ""}
          `}
                    />
                  </label>
                </div>

                {/* HELPER */}
                {(!form.first_name || !form.last_name) && (
                  <p className="text-xs text-amber-600">
                    Add first and last name to enable public profile
                  </p>
                )}

                {/* PUBLIC LINK */}
                {form.is_public && form.public_slug && (
                  <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">
                      Public profile link
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={`${window.location.origin}/candidates/${form.public_slug}`}
                        className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700"
                      />
                      <button
                        onClick={() =>
                          navigator.clipboard.writeText(
                            `${window.location.origin}/candidates/${form.public_slug}`,
                          )
                        }
                        className="text-sm font-medium text-[#39b7fb] hover:underline"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}

                {!form.is_public && (
                  <p className="text-xs text-gray-400">
                    Your profile is private.
                  </p>
                )}
              </div>

              {/* PROFILE STRENGTH */}

              {overallPercentage < 100 && (
                <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Profile Strength
                  </h3>

                  <div className="flex justify-center">
                    <div className="relative w-32 h-32">
                      <CircularProgress percentage={overallPercentage} />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-lg font-semibold text-gray-900">
                          {overallPercentage}%
                        </div>
                        <div className="text-xs text-gray-400">
                          {overallPercentage === 100
                            ? "Complete"
                            : "In progress"}
                        </div>
                      </div>
                    </div>
                  </div>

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

                  {missingFields.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-amber-900 mb-2 flex items-center gap-2">
                        <ExclamationTriangleIcon className="w-4 h-4" />
                        Missing required fields
                      </p>
                      <ul className="text-sm text-amber-800 space-y-1">
                        {missingFields.map((f) => (
                          <li key={f.key}>• {f.label}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* WHY THIS MATTERS */}
              <div className="bg-[#39b7fb]/10 border border-[#39b7fb]/20 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Why this matters
                </h3>
                <p className="text-sm text-gray-600">
                  Recruiters scan profiles in seconds. Complete profiles get
                  significantly more interview calls.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "resume" && <ResumeView candidateInformation={form} />}
      {showResumeUpload && (
        <ResumeUpload
          onParsed={handleResumeParsed}
          onClose={() => setShowResumeUpload(false)}
        />
      )}
    </div>
  );
}

const Card = ({ title, children }) => (
  <div className="bg-white border border-gray-100 rounded-xl">
    <div className="px-5 py-3 border-b bg-gray-50">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
    </div>
    <div className="p-6 space-y-4">{children}</div>
  </div>
);

const Field = ({ icon, label, children, highlight=false }) => (
  <div className="grid grid-cols-[36px_1fr] gap-4 items-start">
    <div
      className={`p-2 rounded-lg ${
        highlight ? "bg-[#b9e5ff] text-[#1e9fe6]" : "bg-gray-100 text-gray-400"
      }`}
    >
      {icon}
    </div>

    <div>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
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
      className="font-medium text-[#39b7fb] hover:underline break-all"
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

  return (
    <svg height="150" width="150">
      {/* Track */}
      <circle
        stroke="#E5E7EB"
        fill="transparent"
        strokeWidth={stroke}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />

      {/* Progress */}
      <circle
        stroke="#39b7fb"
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
          className="h-full bg-[#39b7fb] rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

const ExperienceSection = ({
  type,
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                       bg-[#39b7fb]/10 text-[#39b7fb] text-sm font-medium
                       hover:bg-[#39b7fb]/20 transition"
          >
            <PencilSquareIcon className="w-4 h-4" />
            Add {title.toLowerCase()}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="text-center py-6 text-sm text-gray-500">
            {editMode
              ? `No ${title.toLowerCase()} added yet`
              : `No ${title.toLowerCase()} listed`}
          </div>
        ) : (
          items.map((item, index) => (
            <div
              key={index}
              className="relative rounded-xl border border-gray-100
                         bg-white p-6 group hover:border-[#39b7fb]/40 transition"
            >
              {/* REMOVE */}
              {editMode && (
                <button
                  onClick={() => onRemove(index)}
                  className="absolute top-3 right-3 text-gray-400
                             hover:text-gray-700 transition opacity-0
                             group-hover:opacity-100"
                >
                  ×
                </button>
              )}

              {/* VIEW MODE */}
              {!editMode ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-gray-900">
                      {getTitle(item)}
                    </h4>

                    {getSubtitle(item) && (
                      <span
                        className="px-2.5 py-1 text-xs rounded-full
                                       bg-[#39b7fb]/10 text-[#39b7fb]"
                      >
                        {getSubtitle(item)}
                      </span>
                    )}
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
                      className="text-sm font-medium text-[#39b7fb] hover:underline"
                    >
                      View project
                    </a>
                  )}

                  <div className="text-xs text-gray-500">
                    {type === "work" && (
                      <span>
                        {item.start_date} —{" "}
                        {item.currently_working ? "Present" : item.end_date}
                      </span>
                    )}

                    {type === "education" && (
                      <span>
                        {item.start_year} – {item.end_year}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                /* EDIT MODE */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                          type="number"
                          label="Start Year"
                          value={item.start_year}
                          onChange={(v) => onUpdate(index, "start_year", v)}
                        />
                        <FieldSimple
                          type="number"
                          label="End Year"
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
                        className="w-full rounded-lg border border-gray-200
                                   px-3 py-2 text-sm text-gray-700
                                   focus:outline-none focus:ring-2
                                   focus:ring-[#39b7fb]/30"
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
  placeholder=""
}) => (
  <div>
    <label className="text-sm text-gray-500 mb-1 block">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg border border-gray-200
                 px-3 py-2 text-sm text-gray-700
                 focus:outline-none focus:ring-2
                 focus:ring-[#39b7fb]/30"
    />
  </div>
);

const FieldCheckbox = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="accent-[#39b7fb]"
    />
    <span className="text-gray-700">{label}</span>
  </label>
);
