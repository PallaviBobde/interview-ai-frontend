"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import Image from "next/image";

/* ---------------- CONSTANTS ---------------- */

const INDUSTRIES = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "E-commerce",
  "Manufacturing",
  "Logistics",
  "Real Estate",
  "Marketing & Advertising",
  "Consulting",
  "Media & Entertainment",
  "Other",
];

const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

const DESIGNATIONS = [
  "HR Manager",
  "Talent Acquisition",
  "Recruiter",
  "Senior Recruiter",
  "HR Business Partner",
  "People Operations",
  "Founder",
  "Co-founder",
  "Hiring Manager",
  "Engineering Manager",
  "CTO",
  "CEO",
  "Other",
];

/* ---------------- PAGE ---------------- */

export default function RecruiterProfilePage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  /* -------- Recruiter -------- */
  const [recruiterForm, setRecruiterForm] = useState({
    full_name: "",
    designation: "",
    phone_no: "",
    linkedin_url: "",
  });

  /* -------- Company -------- */
  const [companySearch, setCompanySearch] = useState("");
  const [companyResults, setCompanyResults] = useState([]);
  const effectiveCompanyResults =
    companySearch.length < 2 ? [] : companyResults;
  const [selectedCompany, setSelectedCompany] = useState(null);

  const [creatingCompany, setCreatingCompany] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    name: "",
    website: "",
    industry: "",
    company_size: "",
    location: "",
    work_mode: "",
    description: "",
    logo_url: "",
  });

  const [isCustomDesignation, setIsCustomDesignation] = useState(false);

  /* ---------------- FETCH ---------------- */

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      const { data } = await supabase
        .from("recruiter_profile")
        .select(`*, company:companies (*)`)
        .eq("user_id", user.id)
        .single();

      if (data) {
        setRecruiterForm({
          full_name: data.full_name ?? "",
          designation: data.designation ?? "",
          phone_no: data.phone_no ?? "",
          linkedin_url: data.linkedin_url ?? "",
        });

        if (data.company) setSelectedCompany(data.company);
      }

      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  /* ---------------- SEARCH COMPANIES ---------------- */

  useEffect(() => {
    if (!companySearch || companySearch.length < 2) return;

    const searchCompanies = async () => {
      const { data } = await supabase
        .from("companies")
        .select("id, name, industry, location")
        .ilike("name", `%${companySearch}%`)
        .limit(5);

      setCompanyResults(data || []);
    };

    searchCompanies();
  }, [companySearch]);

  /* ---------------- ACTIONS ---------------- */

  const createCompany = async () => {
    if (!companyForm.name.trim()) {
      alert("Company name is required");
      return;
    }

    setSaving(true);

    const { data: company } = await supabase
      .from("companies")
      .insert(companyForm)
      .select()
      .single();

    await supabase.from("company_members").insert({
      company_id: company.id,
      user_id: user.id,
      role: "admin",
    });

    await supabase
      .from("recruiter_profile")
      .update({ company_id: company.id })
      .eq("user_id", user.id);

    setSelectedCompany(company);
    setCreatingCompany(false);
    setSaving(false);
  };

  const saveProfile = async () => {
    if (!selectedCompany?.id) {
      alert("Please select or create a company");
      return;
    }

    setSaving(true);

    await supabase
      .from("recruiter_profile")
      .update(recruiterForm)
      .eq("user_id", user.id);

    setEditMode(false);
    setSaving(false);
  };

  if (loading) {
    return <Loader fullScreen role="recruiter" text="Loading profile..." />;
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4 text-gray-700">
      {/* HEADER */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Recruiter & Company Profile</h1>
          <p className="text-sm text-gray-600">
            Visible to candidates during applications and interviews
          </p>
        </div>

        {editMode ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditMode(false)}>
              Cancel
            </Button>
            <Button onClick={saveProfile} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            leftIcon={<PencilSquareIcon className="w-4 h-4" />}
            onClick={() => setEditMode(true)}
          >
            Edit
          </Button>
        )}
      </div>

      {/* SUMMARY */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h2 className="font-semibold text-lg">
          {selectedCompany?.name || "Select or create your company"}
        </h2>
        {recruiterForm.full_name && (
          <p className="text-sm text-gray-500">
            Hiring contact: {recruiterForm.full_name}
          </p>
        )}
      </div>

      {/* COMPANY */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="font-semibold">Company</h3>

        {!selectedCompany && (
          <>
            <input
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
              placeholder="Search company"
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            {effectiveCompanyResults.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCompany(c)}
                className="block w-full text-left p-3 border border-gray-100 rounded-lg hover:bg-gray-50"
              >
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-gray-500">
                  {c.industry} · {c.location}
                </p>
              </button>
            ))}

            <button
              onClick={() => {
                setCreatingCompany(true);
                setCompanyForm({ ...companyForm, name: companySearch });
              }}
              className="text-sm text-[#39b7fb]"
            >
              Create new company
            </button>
          </>
        )}
        {selectedCompany && (
          <div className="border border-gray-100 rounded-lg p-4 bg-gray-50 flex gap-4">
            {/* LOGO */}
            <div className="flex-shrink-0">
              {selectedCompany.logo_url ? (
                <Image
                  src={selectedCompany.logo_url}
                  alt={selectedCompany.name}
                  width={48}
                  height={48}
                  unoptimized
                  className="h-12 w-12 rounded-md border border-gray-200 object-contain bg-white"
                />
              ) : (
                <div className="h-12 w-12 rounded-md border border-gray-200 bg-white flex items-center justify-center text-gray-400 text-xs">
                  Logo
                </div>
              )}
            </div>

            {/* DETAILS */}
            <div className="space-y-1">
              <h4 className="font-semibold text-gray-900">
                {selectedCompany.name}
              </h4>

              <p className="text-sm text-gray-500">
                {[
                  selectedCompany.industry,
                  selectedCompany.company_size,
                  selectedCompany.location,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              <div className="flex flex-wrap gap-2">
                {selectedCompany.work_mode && (
                  <span className="px-2.5 py-1 text-xs rounded-full bg-[#39b7fb]/10 text-[#39b7fb]">
                    {selectedCompany.work_mode}
                  </span>
                )}
              </div>

              {selectedCompany.website && (
                <a
                  href={
                    selectedCompany.website.startsWith("http")
                      ? selectedCompany.website
                      : `https://${selectedCompany.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[#39b7fb] font-medium hover:underline block"
                >
                  {selectedCompany.website}
                </a>
              )}

              {selectedCompany.description && (
                <p className="text-sm text-gray-600 leading-relaxed">
                  {selectedCompany.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RECRUITER */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="font-semibold">Recruiter</h3>

        {!editMode ? (
          /* READ MODE */
          <div className="border border-gray-100 rounded-lg p-4 bg-gray-50">
            <h4 className="font-semibold text-gray-900">
              {recruiterForm.full_name || "Your name"}
            </h4>

            {recruiterForm.designation && (
              <p className="text-sm text-gray-500">
                {recruiterForm.designation}
              </p>
            )}

            <div className="mt-2 space-y-1 text-sm text-gray-600">
              {recruiterForm.phone_no && <p> {recruiterForm.phone_no}</p>}

              {recruiterForm.linkedin_url && (
                <a
                  href={
                    recruiterForm.linkedin_url.startsWith("http")
                      ? recruiterForm.linkedin_url
                      : `https://${recruiterForm.linkedin_url}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#39b7fb] font-medium hover:underline block"
                >
                  LinkedIn Profile: {recruiterForm.linkedin_url}
                </a>
              )}
            </div>
          </div>
        ) : (
          /* EDIT MODE */
          <div className="space-y-3">
            <input
              placeholder="Full name"
              value={recruiterForm.full_name}
              onChange={(e) =>
                setRecruiterForm({
                  ...recruiterForm,
                  full_name: e.target.value,
                })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            {/* DESIGNATION */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Designation
              </label>

              <select
                value={
                  isCustomDesignation
                    ? "Other (Add custom)"
                    : recruiterForm.designation || ""
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (value === "Other (Add custom)") {
                    setIsCustomDesignation(true);
                    setRecruiterForm({ ...recruiterForm, designation: "" });
                  } else {
                    setIsCustomDesignation(false);
                    setRecruiterForm({ ...recruiterForm, designation: value });
                  }
                }}
                className="w-full border border-gray-200 px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              >
                <option value="">Select designation</option>
                {DESIGNATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              {/* CUSTOM INPUT — shown ONLY when Other is selected */}
              {isCustomDesignation && (
                <input
                  autoFocus
                  placeholder="Enter your designation"
                  value={recruiterForm.designation}
                  onChange={(e) =>
                    setRecruiterForm({
                      ...recruiterForm,
                      designation: e.target.value,
                    })
                  }
                  className="w-full border border-gray-200 px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              )}
            </div>

            <input
              placeholder="Phone number"
              value={recruiterForm.phone_no}
              onChange={(e) =>
                setRecruiterForm({ ...recruiterForm, phone_no: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            <input
              placeholder="LinkedIn profile URL"
              value={recruiterForm.linkedin_url}
              onChange={(e) =>
                setRecruiterForm({
                  ...recruiterForm,
                  linkedin_url: e.target.value,
                })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />
          </div>
        )}
      </div>

      {/* CREATE COMPANY MODAL */}
      {creatingCompany && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg space-y-3">
            <h3 className="font-semibold">Create company</h3>

            <input
              placeholder="Company name"
              value={companyForm.name}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, name: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            <input
              placeholder="Website"
              value={companyForm.website}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, website: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            {/* INDUSTRY */}
            <select
              value={companyForm.industry}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, industry: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            >
              <option value="">Select industry</option>
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>

            {/* COMPANY SIZE */}
            <select
              value={companyForm.company_size}
              onChange={(e) =>
                setCompanyForm({
                  ...companyForm,
                  company_size: e.target.value,
                })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            >
              <option value="">Select company size</option>
              {COMPANY_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <input
              placeholder="Location"
              value={companyForm.location}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, location: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            {/* WORK MODE */}
            <select
              value={companyForm.work_mode}
              onChange={(e) =>
                setCompanyForm({
                  ...companyForm,
                  work_mode: e.target.value,
                })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            >
              <option value="">Select work mode</option>
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <textarea
              placeholder="Company description"
              value={companyForm.description}
              onChange={(e) =>
                setCompanyForm({
                  ...companyForm,
                  description: e.target.value,
                })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            <input
              placeholder="Logo URL"
              value={companyForm.logo_url}
              onChange={(e) =>
                setCompanyForm({ ...companyForm, logo_url: e.target.value })
              }
              className="w-full border border-gray-100 px-3 py-2 rounded-lg"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                onClick={() => setCreatingCompany(false)}
              >
                Cancel
              </Button>
              <Button onClick={createCompany} disabled={saving}>
                Create company
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
