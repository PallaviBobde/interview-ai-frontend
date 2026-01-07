"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  BuildingOffice2Icon,
  GlobeAltIcon,
  BriefcaseIcon,
  PencilSquareIcon,
  CheckIcon,
  XMarkIcon,
  UserIcon,
  PhoneIcon,
  LinkIcon,
  ExclamationTriangleIcon,
  IdentificationIcon,
  DocumentTextIcon,
  MapPinIcon,
  UsersIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";

/* ---------------- CONFIG ---------------- */

const REQUIRED_FIELDS = [
  { key: "company_name", label: "Company name" },
  { key: "industry", label: "Industry" },
  { key: "company_description", label: "Company description" },
  { key: "company_website", label: "Company website" },
  { key: "full_name", label: "Full name" },
  { key: "designation", label: "Designation" },
  { key: "phone_no", label: "Phone number" },
  { key: "linkedin_url", label: "LinkedIn profile" },
  { key: "company_logo_url", label: "Company logo" },
  { key: "company_size", label: "Company size" },
  { key: "company_location", label: "Company Location" },
  { key: "work_mode", label: "Work Mode" },
];

/* ---------------- PAGE ---------------- */

export default function RecruiterProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    designation: "",
    phone_no: "",
    linkedin_url: "",
    company_name: "",
    company_website: "",
    company_logo_url: "",
    company_description: "",
    company_size: "",
    company_location: "",
    industry: "",
    work_mode: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  /* ---------------- FETCH ---------------- */

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      const { data } = await supabase
        .from("recruiter_profile")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (data) {
        setProfile(data);
        setForm({
          full_name: data.full_name || "",
          designation: data.designation || "",
          phone_no: data.phone_no || "",
          linkedin_url: data.linkedin_url || "",
          company_name: data.company_name || "",
          company_website: data.company_website || "",
          company_logo_url: data.company_logo_url || "",
          company_description: data.company_description || "",
          company_size: data.company_size || "",
          company_location: data.company_location || "",
          industry: data.industry || "",
          work_mode: data.work_mode || "",
        });
      }
      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  /* ---------------- HANDLERS ---------------- */

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const saveProfile = async () => {
    if (!form.company_name) {
      alert("Company name is required");
      return;
    }

    setSaving(true);

    const payload = {
      user_id: user.id,
      ...form,
    };

    const { error } = profile
      ? await supabase
          .from("recruiter_profile")
          .update(payload)
          .eq("user_id", user.id)
      : await supabase.from("recruiter_profile").insert(payload);

    if (!error) {
      setProfile({ ...profile, ...payload });
      setEditMode(false);
    }

    setSaving(false);
  };

  /* ---------------- COMPLETION LOGIC ---------------- */

  const filledCount = REQUIRED_FIELDS.filter((f) => form[f.key]?.trim()).length;

  const completionPercentage = Math.round(
    (filledCount / REQUIRED_FIELDS.length) * 100
  );

  const missingFields = REQUIRED_FIELDS.filter((f) => !form[f.key]?.trim());

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading profile..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Company Profile
        </h1>
        <p className="text-gray-600 mt-1">
          This information is visible to candidates during applications & AI
          interviews
        </p>
      </div>

      {/* PROFILE SUMMARY */}

      <div className="bg-white border rounded-2xl p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
        {/* LEFT */}
        <div className="flex items-start gap-4">
          {/* Logo */}
          <div className="h-16 w-16 rounded-full border border-gray-200 bg-white flex items-center justify-center overflow-hidden">
            {form.company_logo_url ? (
              <img
                src={form.company_logo_url}
                alt={form.company_name || "Company logo"}
                className="h-full w-full object-fill"
              />
            ) : (
              <span className="text-indigo-600 text-xl font-bold">
                {form.company_name?.[0]?.toUpperCase() || "C"}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-gray-900 leading-tight">
              {form.company_name || "Your Company"}
            </h2>

            <p className="text-sm text-gray-500">
              {form.industry || "Industry"} · {form.company_size || "Size"} ·{" "}
              {form.company_location || "Location"}
            </p>

            {form.company_description && (
              <p className="text-sm text-gray-600 max-w-xl line-clamp-2 mt-1">
                {form.company_description}
              </p>
            )}

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mt-2">
              {form.work_mode && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-indigo-50 text-indigo-700">
                  {form.work_mode.charAt(0).toUpperCase() +
                    form.work_mode.slice(1)}
                </span>
              )}

              {completionPercentage === 100 && (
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
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-500 rounded-lg text-sm font-medium hover:bg-gray-50 transition"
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
          <Card title="Company Information">
            <Field
              icon={<BuildingOffice2Icon />}
              label="Company Name"
              highlight={!form.company_name}
            >
              {editMode ? (
                <input
                  name="company_name"
                  value={form.company_name}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                />
              ) : (
                <Value>{form.company_name || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<GlobeAltIcon />}
              label="Company Website"
              highlight={!form.company_website}
            >
              {editMode ? (
                <input
                  name="company_website"
                  value={form.company_website}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                />
              ) : (
                <LinkValue href={form.company_website}>
                  {form.company_website}
                </LinkValue>
              )}
            </Field>

            <Field
              icon={<BriefcaseIcon />}
              label="Industry"
              highlight={!form.industry}
            >
              {editMode ? (
                <input
                  name="industry"
                  value={form.industry}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                />
              ) : (
                <Value>{form.industry || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<DocumentTextIcon />}
              label="Company Description"
              highlight={!form.company_description}
            >
              {editMode ? (
                <textarea
                  name="company_description"
                  value={form.company_description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={300}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg resize-none"
                  placeholder="Short description about your company (max 2–3 lines)"
                />
              ) : (
                <Value>{form.company_description || "—"}</Value>
              )}
            </Field>

            <Field icon={<PhotoIcon />} label="Company Logo URL">
              {editMode ? (
                <div className="space-y-2">
                  <input
                    name="company_logo_url"
                    value={form.company_logo_url}
                    onChange={handleChange}
                    className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                    placeholder="https://logo.clearbit.com/company.com"
                  />

                  {form.company_logo_url && (
                    <img
                      src={form.company_logo_url}
                      alt="Company logo"
                      className="h-12 w-12 rounded-lg border object-contain"
                    />
                  )}
                </div>
              ) : form.company_logo_url ? (
                <img
                  src={form.company_logo_url}
                  alt="Company logo"
                  className="h-12 w-12 rounded-lg border object-contain"
                />
              ) : (
                <Value>—</Value>
              )}
            </Field>

            <Field icon={<UsersIcon />} label="Company Size">
              {editMode ? (
                <select
                  name="company_size"
                  value={form.company_size}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                >
                  <option value="">Select size</option>
                  <option value="1-10">1–10</option>
                  <option value="11-50">11–50</option>
                  <option value="51-200">51–200</option>
                  <option value="200+">200+</option>
                </select>
              ) : (
                <Value>{form.company_size || "—"}</Value>
              )}
            </Field>

            <Field icon={<MapPinIcon />} label="Company Location">
              {editMode ? (
                <input
                  name="company_location"
                  value={form.company_location}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                  placeholder="City, Country or Remote"
                />
              ) : (
                <Value>{form.company_location || "—"}</Value>
              )}
            </Field>

            <Field icon={<BriefcaseIcon />} label="Work Mode">
              {editMode ? (
                <select
                  name="work_mode"
                  value={form.work_mode}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                >
                  <option value="">Select work mode</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">Onsite</option>
                </select>
              ) : (
                <Value>
                  {form.work_mode
                    ? form.work_mode.charAt(0).toUpperCase() +
                      form.work_mode.slice(1)
                    : "—"}
                </Value>
              )}
            </Field>
          </Card>

          <Card title="Recruiter Information">
            <Field
              icon={<UserIcon />}
              label="Full Name"
              highlight={!form.full_name}
            >
              {editMode ? (
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                />
              ) : (
                <Value>{form.full_name || "—"}</Value>
              )}
            </Field>

            <Field
              label="Designation"
              icon={<IdentificationIcon />}
              highlight={!form.designation}
            >
              {editMode ? (
                <input
                  name="designation"
                  value={form.designation}
                  onChange={handleChange}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-lg"
                />
              ) : (
                <Value>{form.designation || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<PhoneIcon />}
              label="Phone Number"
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

            <Field
              icon={<LinkIcon />}
              label="LinkedIn URL"
              highlight={!form.linkedin_url}
            >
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
          </Card>
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          {/* COMPLETION CARD */}
          {completionPercentage !== 100 && (
            <div className="bg-white border rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-5">
                <CircularProgress percentage={completionPercentage} />

                <div>
                  <h3 className="font-semibold text-gray-900">
                    Profile completion
                  </h3>
                  <p className="text-sm text-gray-600">
                    {completionPercentage < 80
                      ? "Complete your profile to build candidate trust"
                      : "Your profile looks great.."}
                  </p>
                </div>
              </div>
              {missingFields.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-800 mb-2 flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-4 h-4 text-amber-500" />
                    Missing fields
                  </p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {missingFields.map((f) => (
                      <li key={f.key}>• {f.label}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* INFO */}
          <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-5">
            <h3 className="font-semibold text-gray-900 mb-2">
              Why this matters
            </h3>
            <p className="text-sm text-gray-600">
              Candidates decide in seconds whether to trust a company. Complete
              profiles consistently get higher-quality applicants.
            </p>
          </div>
        </div>
      </div>

      {/* STICKY SAVE BAR */}
      {editMode && (
        <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
          <button
            onClick={() => setEditMode(false)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-500 rounded-lg hover:bg-gray-50 text-gray-500"
          >
            <XMarkIcon className="w-4 h-4" />
            Cancel
          </button>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <CheckIcon className="w-4 h-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- UI COMPONENTS ---------------- */

const Card = ({ title, children }) => (
  <div className="bg-white border rounded-lg overflow-hidden">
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
      className={`p-2 rounded-lg ${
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
      {children || href}
    </a>
  );
};

const Value = ({ children }) => (
  <p className="font-medium text-gray-900">{children || "—"}</p>
);

const CircularProgress = ({ percentage }) => {
  const radius = 36;
  const stroke = 6;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <svg height="90" width="90" className="rotate-[-90deg]">
      <circle
        stroke="#E5E7EB"
        fill="transparent"
        strokeWidth={stroke}
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
      <circle
        stroke="#4F46E5"
        fill="transparent"
        strokeWidth={stroke}
        strokeDasharray={`${circumference} ${circumference}`}
        style={{ strokeDashoffset }}
        strokeLinecap="round"
        r={normalizedRadius}
        cx={radius}
        cy={radius}
      />
      <text
        x="40%"
        y="60%"
        dominantBaseline="middle"
        textAnchor="middle"
        transform="rotate(90, 45, 45)"
        className="text-sm font-semibold text-gray-500"
      >
        {percentage}%
      </text>
    </svg>
  );
};
