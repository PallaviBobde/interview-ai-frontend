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
import Button from "../../../components/ui/Button";

/* ---------------- CONFIG ---------------- */

const REQUIRED_COMPANY_FIELDS = [
  { key: "name", label: "Company name" },
  { key: "industry", label: "Industry" },
  { key: "description", label: "Company description" },
  { key: "website", label: "Company website" },
  { key: "logo_url", label: "Company logo" },
  { key: "company_size", label: "Company size" },
  { key: "location", label: "Company location" },
  { key: "work_mode", label: "Work mode" },
];

const REQUIRED_RECRUITER_FIELDS = [
  { key: "full_name", label: "Full name" },
  { key: "designation", label: "Designation" },
  { key: "phone_no", label: "Phone number" },
  { key: "linkedin_url", label: "LinkedIn profile" },
];

/* ---------------- PAGE ---------------- */

export default function RecruiterProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);

  const [companyForm, setCompanyForm] = useState({
    name: "",
    website: "",
    logo_url: "",
    description: "",
    industry: "",
    company_size: "",
    location: "",
    work_mode: "",
  });

  const [recruiterForm, setRecruiterForm] = useState({
    full_name: "",
    designation: "",
    phone_no: "",
    linkedin_url: "",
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
        .select(
          `
  *,
  company:companies (*)
`,
        )
        .eq("user_id", user.id)
        .single();

      if (data) {
        setProfile(data);

        setRecruiterForm({
          full_name: data.full_name ?? "",
          designation: data.designation ?? "",
          phone_no: data.phone_no ?? "",
          linkedin_url: data.linkedin_url ?? "",
        });

        if (data.company) {
          setCompanyForm({
            name: data.company.name ?? "",
            website: data.company.website ?? "",
            logo_url: data.company.logo_url ?? "",
            description: data.company.description ?? "",
            industry: data.company.industry ?? "",
            company_size: data.company.company_size ?? "",
            location: data.company.location ?? "",
            work_mode: data.company.work_mode ?? "",
          });
        }
      }
      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  /* ---------------- HANDLERS ---------------- */

  const handleCompanyChange = (e) => {
    setCompanyForm({ ...companyForm, [e.target.name]: e.target.value });
  };

  const handleRecruiterChange = (e) => {
    setRecruiterForm({ ...recruiterForm, [e.target.name]: e.target.value });
  };

  const saveProfile = async () => {
    if (!companyForm.name) {
      alert("Company name is required");
      return;
    }

    setSaving(true);

    // 1️⃣ Update or create company
    let companyId = profile?.company_id;

    if (companyId) {
      await supabase.from("companies").update(companyForm).eq("id", companyId);
    } else {
      const { data: company } = await supabase
        .from("companies")
        .insert(companyForm)
        .select()
        .single();

      companyId = company.id;

      await supabase
        .from("recruiter_profile")
        .update({ company_id: companyId })
        .eq("user_id", user.id);
    }

    // 2️⃣ Update recruiter
    await supabase
      .from("recruiter_profile")
      .update(recruiterForm)
      .eq("user_id", user.id);

    setEditMode(false);
    setSaving(false);
  };

  /* ---------------- COMPLETION LOGIC ---------------- */

  const companyFilled = REQUIRED_COMPANY_FIELDS.filter((f) =>
    companyForm[f.key]?.trim(),
  ).length;

  const recruiterFilled = REQUIRED_RECRUITER_FIELDS.filter((f) =>
    recruiterForm[f.key]?.trim(),
  ).length;

  const totalFields =
    REQUIRED_COMPANY_FIELDS.length + REQUIRED_RECRUITER_FIELDS.length;

  const completionPercentage = Math.round(
    ((companyFilled + recruiterFilled) / totalFields) * 100,
  );

  const missingFields = [
    ...REQUIRED_COMPANY_FIELDS.filter((f) => !companyForm[f.key]?.trim()),
    ...REQUIRED_RECRUITER_FIELDS.filter((f) => !recruiterForm[f.key]?.trim()),
  ];

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading profile..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 p-4 md:p-6 text-gray-700">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Company Profile</h1>
        <p className="text-gray-600">
          This information is visible to candidates during applications & AI
          interviews
        </p>
      </div>

      {/* PROFILE SUMMARY */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        {/* LEFT */}
        <div className="flex items-start gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-gray-900 leading-tight">
              {companyForm.name || "Your Company"}
            </h2>

            <p className="text-sm text-gray-500">
              {companyForm.industry || "Industry"} ·{" "}
              {companyForm.company_size || "Size"} ·{" "}
              {companyForm.location || "Location"}
            </p>

            {companyForm.description && (
              <p className="text-sm text-gray-600 max-w-xl line-clamp-2 mt-1">
                {companyForm.description}
              </p>
            )}

            <div className="flex flex-wrap gap-2 mt-2">
              {companyForm.work_mode && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-[#39b7fb]/20 text-[#39b7fb]">
                  {companyForm.work_mode.charAt(0).toUpperCase() +
                    companyForm.work_mode.slice(1)}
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
        {editMode ? (
          <div className="sticky bottom-0 bg-white/90 backdrop-blur flex justify-end gap-3">
            <Button  onClick={() => setEditMode(false)} leftIcon={<XMarkIcon className="w-4 h-4" />} variant="secondary">Cancel</Button>
            <Button onClick={saveProfile} disabled={saving} leftIcon={<CheckIcon className="w-4 h-4" />}>{saving ? "Saving..." : "Save Changes"}</Button>
          </div>
        ) : (
          <Button
            onClick={() => setEditMode(true)}
            leftIcon={<PencilSquareIcon className="w-4 h-4" />}
            variant="secondary"
          >
            Edit profile
          </Button>
        )}
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-4">
          <Card title="Company Information">
            <Field
              icon={<BuildingOffice2Icon />}
              label="Company Name"
              highlight={!companyForm.name}
            >
              {editMode ? (
                <input
                  name="name"
                  value={companyForm.name}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <Value>{companyForm.name || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<GlobeAltIcon />}
              label="Company Website"
              highlight={!companyForm.website}
            >
              {editMode ? (
                <input
                  name="website"
                  value={companyForm.website}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <LinkValue href={companyForm.website}>
                  {companyForm.website}
                </LinkValue>
              )}
            </Field>

            <Field
              icon={<BriefcaseIcon />}
              label="Industry"
              highlight={!companyForm.industry}
            >
              {editMode ? (
                <input
                  name="industry"
                  value={companyForm.industry}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <Value>{companyForm.industry || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<DocumentTextIcon />}
              label="Company Description"
              highlight={!companyForm.description}
            >
              {editMode ? (
                <textarea
                  name="description"
                  value={companyForm.description}
                  onChange={handleCompanyChange}
                  rows={3}
                  maxLength={300}
                  className="text-gray-700 border border-gray-200 w-full p-2 rounded-sm resize-none"
                  placeholder="Short description about your company (max 2–3 lines)"
                />
              ) : (
                <Value>{companyForm.description || "—"}</Value>
              )}
            </Field>

            <Field icon={<PhotoIcon />} label="Company Logo URL">
              {editMode ? (
                <div className="space-y-2">
                  <input
                    name="logo_url"
                    value={companyForm.logo_url}
                    onChange={handleCompanyChange}
                    className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                    placeholder="https://logo.clearbit.com/company.com"
                  />

                  {companyForm.logo_url && (
                    <img
                      src={companyForm.logo_url}
                      alt="Company logo"
                      className="h-12 w-12 rounded-sm border border-gray-200 object-contain"
                    />
                  )}
                </div>
              ) : companyForm.logo_url ? (
                <img
                  src={companyForm.logo_url}
                  alt="Company logo"
                  className="h-12 w-12 rounded-sm border border-gray-200 object-contain"
                />
              ) : (
                <Value>—</Value>
              )}
            </Field>

            <Field icon={<UsersIcon />} label="Company Size">
              {editMode ? (
                <select
                  name="company_size"
                  value={companyForm.company_size}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                >
                  <option value="">Select size</option>
                  <option value="1-10">1–10</option>
                  <option value="11-50">11–50</option>
                  <option value="51-200">51–200</option>
                  <option value="200+">200+</option>
                </select>
              ) : (
                <Value>{companyForm.company_size || "—"}</Value>
              )}
            </Field>

            <Field icon={<MapPinIcon />} label="Company Location">
              {editMode ? (
                <input
                  name="location"
                  value={companyForm.location}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                  placeholder="City, Country or Remote"
                />
              ) : (
                <Value>{companyForm.location || "—"}</Value>
              )}
            </Field>

            <Field icon={<BriefcaseIcon />} label="Work Mode">
              {editMode ? (
                <select
                  name="work_mode"
                  value={companyForm.work_mode}
                  onChange={handleCompanyChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                >
                  <option value="">Select work mode</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">Onsite</option>
                </select>
              ) : (
                <Value>
                  {companyForm.work_mode
                    ? companyForm.work_mode.charAt(0).toUpperCase() +
                      companyForm.work_mode.slice(1)
                    : "—"}
                </Value>
              )}
            </Field>
          </Card>

          <Card title="Recruiter Information">
            <Field
              icon={<UserIcon />}
              label="Full Name"
              highlight={!recruiterForm.full_name}
            >
              {editMode ? (
                <input
                  name="full_name"
                  value={recruiterForm.full_name}
                  onChange={handleRecruiterChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <Value>{recruiterForm.full_name || "—"}</Value>
              )}
            </Field>

            <Field
              label="Designation"
              icon={<IdentificationIcon />}
              highlight={!recruiterForm.designation}
            >
              {editMode ? (
                <input
                  name="designation"
                  value={recruiterForm.designation}
                  onChange={handleRecruiterChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <Value>{recruiterForm.designation || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<PhoneIcon />}
              label="Phone Number"
              highlight={!recruiterForm.phone_no}
            >
              {editMode ? (
                <input
                  name="phone_no"
                  value={recruiterForm.phone_no}
                  onChange={handleRecruiterChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <Value>{recruiterForm.phone_no || "—"}</Value>
              )}
            </Field>

            <Field
              icon={<LinkIcon />}
              label="LinkedIn URL"
              highlight={!recruiterForm.linkedin_url}
            >
              {editMode ? (
                <input
                  name="linkedin_url"
                  value={recruiterForm.linkedin_url}
                  onChange={handleRecruiterChange}
                  className="text-gray-700 border border-gray-200 w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              ) : (
                <LinkValue href={recruiterForm.linkedin_url}>
                  {recruiterForm.linkedin_url}
                </LinkValue>
              )}
            </Field>
          </Card>
        </div>

        {/* RIGHT */}
        <div className="space-y-4">
          {/* COMPLETION CARD */}
          {completionPercentage !== 100 && (
            // <div className="bg-white border border-gray-200 rounded-sm p-6 space-y-4">
            <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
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
          <div className="bg-[#39b7fb]/10 border border-[#39b7fb]/20 rounded-xl p-5">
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
      {/* {editMode && (
        <div className="sticky bottom-0 bg-white/90 backdrop-blur border-t border-gray-100 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={() => setEditMode(false)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"
          >
            <XMarkIcon className="w-4 h-4" />
            Cancel
          </button>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 bg-[#39b7fb] text-white rounded-lg hover:bg-[#2fa9e6]"
          >
            <CheckIcon className="w-4 h-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )} */}
    </div>
  );
}

/* ---------------- UI COMPONENTS ---------------- */

const Card = ({ title, children }) => (
  <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
      <h2 className="font-semibold text-gray-900">{title}</h2>
    </div>
    <div className="p-6 space-y-5">{children}</div>
  </div>
);

const Field = ({ icon, label, children, highlight }) => (
  <div className="grid grid-cols-[36px_1fr] gap-4 items-start">
    <div
      className={`p-2 rounded-lg ${
        highlight ? "bg-amber-50 text-amber-600" : "bg-gray-100 text-gray-400"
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
      className="font-medium text-[#39b7fb] hover:underline break-all"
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
        stroke="#39b7fb"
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
