"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  PencilSquareIcon,
  BuildingOffice2Icon,
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  LinkIcon,
  MapPinIcon,
  GlobeAltIcon,
  CheckCircleIcon,
  XMarkIcon,
  SparklesIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  PlusCircleIcon,
} from "@heroicons/react/24/outline";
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

/* ---------------- STATUS BADGE ---------------- */
const StatusBadge = ({ completed }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border ${
        completed
          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
          : "bg-amber-50 text-amber-700 border-amber-100"
      }`}
    >
      {completed ? (
        <>
          <CheckCircleIcon className="w-3.5 h-3.5" />
          Complete
        </>
      ) : (
        <>
          <PencilSquareIcon className="w-3.5 h-3.5" />
          Incomplete
        </>
      )}
    </span>
  );
};

/* ---------------- SECTION CARD ---------------- */
const SectionCard = ({ title, icon: Icon, children, action = null }) => {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
              <Icon className="w-5 h-5 text-[#39b7fb]" />
            </div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
          </div>
          {action && <div>{action}</div>}
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
};

/* ---------------- INFO ROW ---------------- */
const InfoRow = ({ icon: Icon, label, value, href = null }) => {
  if (!value) return null;

  const content = (
    <div className="flex items-start gap-3 text-sm">
      <div className="flex-shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-gray-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#39b7fb] hover:text-[#2aaae9] font-medium transition-colors break-all"
          >
            {value}
          </a>
        ) : (
          <p className="text-gray-900 break-all">{value}</p>
        )}
      </div>
    </div>
  );

  return content;
};

/* ---------------- COMPANY CARD ---------------- */
const CompanyCard = ({ company, onEdit }) => {
  if (!company) return null;

  return (
    <div className="border border-gray-200 rounded-xl p-6 bg-gradient-to-br from-white to-gray-50/50">
      <div className="flex items-start gap-5">
        {/* Logo */}
        <div className="flex-shrink-0">
          {company.logo_url ? (
            <div className="relative h-20 w-20 rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
              <Image
                src={company.logo_url}
                alt={company.name}
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>
          ) : (
            <div className="h-20 w-20 rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white flex items-center justify-center shadow-sm">
              <BuildingOffice2Icon className="h-8 w-8 text-gray-400" />
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className="text-lg font-semibold text-gray-900 mb-1">
                {company.name}
              </h4>

              <div className="flex flex-wrap items-center gap-2 mb-3">
                {company.industry && (
                  <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                    {company.industry}
                  </span>
                )}
                {company.company_size && (
                  <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                    {company.company_size} employees
                  </span>
                )}
                {company.work_mode && (
                  <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-[#39b7fb]/10 text-[#39b7fb]">
                    {company.work_mode}
                  </span>
                )}
              </div>
            </div>

            {onEdit && (
              <button
                onClick={onEdit}
                className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-white transition-colors"
                aria-label="Edit company"
              >
                <PencilSquareIcon className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
            {company.location && (
              <InfoRow
                icon={MapPinIcon}
                label="Location"
                value={company.location}
              />
            )}
            {company.website && (
              <InfoRow
                icon={GlobeAltIcon}
                label="Website"
                value={company.website.replace(/^https?:\/\//, "")}
                href={
                  company.website.startsWith("http")
                    ? company.website
                    : `https://${company.website}`
                }
              />
            )}
          </div>

          {company.description && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-1.5">About</p>
              <p className="text-sm text-gray-700 leading-relaxed">
                {company.description}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- RECRUITER CARD ---------------- */
const RecruiterCard = ({ recruiter, onEdit }) => {
  if (!recruiter.full_name) return null;

  const initials = recruiter.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="border border-gray-200 rounded-xl p-6 bg-gradient-to-br from-white to-gray-50/50">
      <div className="flex items-start gap-5">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className="h-20 w-20 rounded-xl bg-gradient-to-br from-[#39b7fb] to-[#2aaae9] flex items-center justify-center text-white font-bold text-2xl shadow-sm">
            {initials || "RC"}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className="text-lg font-semibold text-gray-900 mb-1">
                {recruiter.full_name}
              </h4>
              {recruiter.designation && (
                <p className="text-sm text-gray-600 mb-3">
                  {recruiter.designation}
                </p>
              )}
            </div>

            {onEdit && (
              <button
                onClick={onEdit}
                className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-[#39b7fb] hover:bg-white transition-colors"
                aria-label="Edit profile"
              >
                <PencilSquareIcon className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            <InfoRow
              icon={EnvelopeIcon}
              label="Email"
              value={recruiter.email}
            />
            <InfoRow
              icon={PhoneIcon}
              label="Phone"
              value={recruiter.phone_no}
            />
            <InfoRow
              icon={LinkIcon}
              label="LinkedIn"
              value={recruiter.linkedin_url?.replace(
                /^https?:\/\/(www\.)?linkedin\.com\/in\//,
                "",
              )}
              href={recruiter.linkedin_url}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- CREATE COMPANY MODAL ---------------- */
const CreateCompanyModal = ({
  isOpen,
  onClose,
  onSave,
  initialName = "",
  saving,
}) => {
  const [form, setForm] = useState({
    name: initialName,
    website: "",
    industry: "",
    company_size: "",
    location: "",
    work_mode: "",
    description: "",
    logo_url: "",
  });

  useEffect(() => {
    if (isOpen) {
      setForm((prev) => ({ ...prev, name: initialName }));
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/25 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl transform transition-all">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                <BuildingOffice2Icon className="w-5 h-5 text-[#39b7fb]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Create New Company
                </h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  Add your company details to start hiring
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
            <div className="space-y-5">
              {/* Company Name */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Company name <span className="text-red-500">*</span>
                </label>
                <input
                  placeholder="e.g. Acme Inc."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                    focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                    transition-shadow"
                />
              </div>

              {/* Website */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Website
                </label>
                <div className="relative">
                  <GlobeAltIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                  <input
                    placeholder="acme.com"
                    value={form.website}
                    onChange={(e) =>
                      setForm({ ...form, website: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      transition-shadow"
                  />
                </div>
              </div>

              {/* Industry & Size */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Industry
                  </label>
                  <select
                    value={form.industry}
                    onChange={(e) =>
                      setForm({ ...form, industry: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      bg-white"
                  >
                    <option value="">Select industry</option>
                    {INDUSTRIES.map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Company size
                  </label>
                  <select
                    value={form.company_size}
                    onChange={(e) =>
                      setForm({ ...form, company_size: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      bg-white"
                  >
                    <option value="">Select size</option>
                    {COMPANY_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s} employees
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Location & Work Mode */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Location
                  </label>
                  <div className="relative">
                    <MapPinIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <input
                      placeholder="City, Country"
                      value={form.location}
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                        transition-shadow"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Work mode
                  </label>
                  <select
                    value={form.work_mode}
                    onChange={(e) =>
                      setForm({ ...form, work_mode: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      bg-white"
                  >
                    <option value="">Select work mode</option>
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Company description
                </label>
                <textarea
                  rows={4}
                  placeholder="Tell candidates about your company, culture, and mission..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                    focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                    resize-none transition-shadow"
                />
              </div>

              {/* Logo URL */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Logo URL
                </label>
                <input
                  placeholder="https://example.com/logo.png"
                  value={form.logo_url}
                  onChange={(e) =>
                    setForm({ ...form, logo_url: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl
                    focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                    transition-shadow"
                />
                <p className="text-xs text-gray-500">
                  Direct link to your company logo (PNG, JPG, or SVG)
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-5 border-t border-gray-100 bg-gray-50/50">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => onSave(form)}
              disabled={!form.name.trim() || saving}
            >
              {saving ? "Creating..." : "Create Company"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- COMPANY SEARCH ---------------- */
const CompanySearch = ({ onSelect, onCreateNew }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    const search = async () => {
      setSearching(true);
      const { data } = await supabase
        .from("companies")
        .select("id, name, industry, location, logo_url")
        .ilike("name", `%${query}%`)
        .limit(5);

      setResults(data || []);
      setSearching(false);
    };

    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for your company..."
          className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl
            focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
            transition-shadow text-gray-700"
        />
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-500">
            Select your company
          </p>
          <div className="space-y-2">
            {results.map((company) => (
              <button
                key={company.id}
                onClick={() => onSelect(company)}
                className="w-full flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl
                  hover:border-[#39b7fb]/40 hover:shadow-sm transition-all group text-left"
              >
                {/* Logo */}
                <div className="flex-shrink-0">
                  {company.logo_url ? (
                    <div className="relative h-12 w-12 rounded-lg border border-gray-200 bg-white overflow-hidden">
                      <Image
                        src={company.logo_url}
                        alt={company.name}
                        fill
                        unoptimized
                        className="object-contain p-1.5"
                      />
                    </div>
                  ) : (
                    <div className="h-12 w-12 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
                      <BuildingOffice2Icon className="h-6 w-6 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 group-hover:text-[#39b7fb] transition-colors">
                    {company.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {[company.industry, company.location]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <ChevronRightIcon className="w-5 h-5 text-gray-300 group-hover:text-[#39b7fb] transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* No results - Create new */}
      {query.length >= 2 && results.length === 0 && !searching && (
        <div className="text-center py-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <BuildingOffice2Icon className="w-10 h-10 mx-auto text-gray-400 mb-3" />
          <p className="text-sm font-medium text-gray-900 mb-1">
            Company not found
          </p>
          <p className="text-xs text-gray-500 mb-4">
            Don&apos;t see your company? Create a new profile
          </p>
          <Button
            onClick={() => onCreateNew(query)}
            leftIcon={<PlusCircleIcon className="w-4 h-4" />}
            variant="outline"
            size="sm"
          >
            Create &quot;{query}&quot;
          </Button>
        </div>
      )}
    </div>
  );
};

/* ---------------- MAIN PAGE ---------------- */
export default function RecruiterProfilePage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [originalProfile, setOriginalProfile] = useState(null);

  /* -------- Recruiter -------- */
  const [recruiterForm, setRecruiterForm] = useState({
    full_name: "",
    designation: "",
    phone_no: "",
    linkedin_url: "",
    email: "",
  });

  /* -------- Company -------- */
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [companySearchOpen, setCompanySearchOpen] = useState(false);

  /* -------- Custom Designation -------- */
  const [isCustomDesignation, setIsCustomDesignation] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");


  /* ---------------- FETCH PROFILE ---------------- */
  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      setLoading(true);

      const { data: profile } = await supabase
        .from("recruiter_profile")
        .select(`*, company:companies (*)`)
        .eq("user_id", user.id)
        .maybeSingle();

      if (!profile) {
  setCompanySearchOpen(true);
}


      if (profile) {
        const formData = {
          full_name: profile.full_name ?? "",
          designation: profile.designation ?? "",
          phone_no: profile.phone_no ?? "",
          linkedin_url: profile.linkedin_url ?? "",
          email: user.email ?? "",
        };

        setRecruiterForm(formData);
        setOriginalProfile(formData);

        setRecruiterForm({
          full_name: profile.full_name ?? "",
          designation: profile.designation ?? "",
          phone_no: profile.phone_no ?? "",
          linkedin_url: profile.linkedin_url ?? "",
          email: user.email ?? "",
        });

        if (
          profile.designation &&
          !DESIGNATIONS.includes(profile.designation)
        ) {
          setIsCustomDesignation(true);
        }

        if (profile.company) {
          setSelectedCompany(profile.company);
        } else {
          setCompanySearchOpen(true);
        }
      }

      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  /* ---------------- ACTIONS ---------------- */
  const handleSelectCompany = async (company) => {
    setSaving(true);

    // Add user to company_members
    await supabase.from("company_members").insert({
      company_id: company.id,
      user_id: user.id,
      role: "admin",
    });

    // Update recruiter_profile
    await supabase
      .from("recruiter_profile")
      .update({ company_id: company.id })
      .eq("user_id", user.id);

    setSelectedCompany(company);
    setCompanySearchOpen(false);
    setSaving(false);
  };

  const handleCreateCompany = async (formData) => {
    if (!formData.name.trim()) return;

    setSaving(true);

    // Create company
    const { data: company } = await supabase
      .from("companies")
      .insert(formData)
      .select()
      .single();

    // Add as member
    await supabase.from("company_members").insert({
      company_id: company.id,
      user_id: user.id,
      role: "admin",
    });

    // Update recruiter profile
    await supabase
      .from("recruiter_profile")
      .update({ company_id: company.id })
      .eq("user_id", user.id);

    setSelectedCompany(company);
    setCreatingCompany(false);
    setCompanySearchOpen(false);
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
      .update({
        full_name: recruiterForm.full_name,
        designation: recruiterForm.designation,
        phone_no: recruiterForm.phone_no,
        linkedin_url: recruiterForm.linkedin_url,
      })
      .eq("user_id", user.id);

    setEditMode(false);
    setSaving(false);
  };

  const profileComplete = recruiterForm.full_name && selectedCompany?.id;

  if (loading) {
    return <Loader fullScreen text="Loading profile..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div className="flex items-start gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-gray-900">
                  Company & Profile
                </h1>
                <StatusBadge completed={profileComplete} />
              </div>
              <p className="text-sm text-gray-500">
                This information will be visible to candidates during
                applications and interviews
              </p>
            </div>
          </div>

          {!editMode && profileComplete && (
            <Button
              variant="outline"
              leftIcon={<PencilSquareIcon className="w-4 h-4" />}
              onClick={() => setEditMode(true)}
              className="flex-shrink-0"
            >
              Edit Profile
            </Button>
          )}
        </div>

        {/* COMPANY SECTION */}
        <div className="mb-6">
          <SectionCard
            title="Company Information"
            icon={BuildingOffice2Icon}
            action={
              selectedCompany &&
              editMode && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCompanySearchOpen(true)}
                >
                  Change Company
                </Button>
              )
            }
          >
            {selectedCompany ? (
              <CompanyCard
                company={selectedCompany}
                onEdit={editMode ? () => setCompanySearchOpen(true) : null}
              />
            ) : (
              <div className="text-center py-8">
                <div className="p-4 bg-gray-50 rounded-full inline-flex mx-auto mb-4">
                  <BuildingOffice2Icon className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No company selected
                </h3>
                <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
                  Connect your company profile to start posting jobs and
                  receiving applications
                </p>
                <Button
                  onClick={() => setCompanySearchOpen(true)}
                  leftIcon={<BuildingOffice2Icon className="w-4 h-4" />}
                  className="bg-[#39b7fb] hover:bg-[#2aaae9] text-white"
                >
                  Add Company
                </Button>
              </div>
            )}
          </SectionCard>
        </div>

        {/* RECRUITER SECTION */}
        <div className="mb-6">
          <SectionCard title="Recruiter Profile" icon={UserCircleIcon}>
            {!editMode ? (
              /* READ MODE */
              recruiterForm.full_name ? (
                <RecruiterCard
                  recruiter={recruiterForm}
                  onEdit={() => setEditMode(true)}
                />
              ) : (
                <div className="text-center py-8">
                  <div className="p-4 bg-gray-50 rounded-full inline-flex mx-auto mb-4">
                    <UserCircleIcon className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Complete your profile
                  </h3>
                  <p className="text-sm text-gray-500 mb-6">
                    Add your name and contact information to appear professional
                    to candidates
                  </p>
                  <Button
                    onClick={() => setEditMode(true)}
                    leftIcon={<PencilSquareIcon className="w-4 h-4" />}
                  >
                    Add Your Details
                  </Button>
                </div>
              )
            ) : (
              /* EDIT MODE */
              <div className="space-y-5 max-w-2xl">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Full name <span className="text-red-500">*</span>
                  </label>
                  <input
                    placeholder="John Doe"
                    value={recruiterForm.full_name}
                    onChange={(e) =>
                      setRecruiterForm({
                        ...recruiterForm,
                        full_name: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      transition-shadow"
                  />
                </div>

                {/* Designation */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Designation
                  </label>
                  <select
                    value={
                      isCustomDesignation
                        ? "Other"
                        : recruiterForm.designation || ""
                    }
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "Other") {
                        setIsCustomDesignation(true);
                        setRecruiterForm({ ...recruiterForm, designation: "" });
                      } else {
                        setIsCustomDesignation(false);
                        setRecruiterForm({
                          ...recruiterForm,
                          designation: value,
                        });
                      }
                    }}
                    className="w-full px-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-xl
                      focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                      bg-white"
                  >
                    <option value="">Select designation</option>
                    {DESIGNATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  {isCustomDesignation && (
                    <input
                      placeholder="Enter your designation"
                      value={recruiterForm.designation}
                      onChange={(e) =>
                        setRecruiterForm({
                          ...recruiterForm,
                          designation: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-xl mt-2
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                        transition-shadow"
                    />
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    Phone number
                  </label>
                  <div className="relative">
                    <PhoneIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <input
                      placeholder="+1 234 567 8900"
                      value={recruiterForm.phone_no}
                      onChange={(e) =>
                        setRecruiterForm({
                          ...recruiterForm,
                          phone_no: e.target.value,
                        })
                      }
                      className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-xl
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                        transition-shadow"
                    />
                  </div>
                </div>

                {/* LinkedIn */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    LinkedIn profile
                  </label>
                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <input
                      placeholder="linkedin.com/in/username"
                      value={recruiterForm.linkedin_url}
                      onChange={(e) =>
                        setRecruiterForm({
                          ...recruiterForm,
                          linkedin_url: e.target.value,
                        })
                      }
                      className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-700 border border-gray-200 rounded-xl
                        focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30 focus:border-[#39b7fb]
                        transition-shadow"
                    />
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setRecruiterForm(originalProfile);
                      setEditMode(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={saveProfile}
                    disabled={saving || !recruiterForm.full_name}
                  >
                    {saving ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        {/* COMPANY SEARCH MODAL */}
        {companySearchOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <div
                className="fixed inset-0 bg-black/25 backdrop-blur-sm transition-opacity"
                onClick={() => setCompanySearchOpen(false)}
              />

              <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl transform transition-all">
                <div className="px-6 py-5 border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-[#39b7fb]/10">
                        <BuildingOffice2Icon className="w-5 h-5 text-[#39b7fb]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Select Your Company
                        </h3>
                        <p className="text-sm text-gray-500 mt-0.5">
                          Search for your company or create a new one
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setCompanySearchOpen(false)}
                      className="p-2 rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
                    >
                      <XMarkIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  <CompanySearch
                    onSelect={handleSelectCompany}
                    onCreateNew={(name) => {
                      setNewCompanyName(name);
                      setCompanySearchOpen(false);
                      setCreatingCompany(true);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CREATE COMPANY MODAL */}
        <CreateCompanyModal
          isOpen={creatingCompany}
          onClose={() => setCreatingCompany(false)}
          onSave={handleCreateCompany}
          initialName={companySearchOpen ? "" : ""}
          saving={saving}
        />

        {/* PROFILE COMPLETION TIP */}
        {!profileComplete && !editMode && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-5 mt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-100 rounded-lg flex-shrink-0">
                <SparklesIcon className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-amber-900 mb-1">
                  Complete your profile to start hiring
                </p>
                <p className="text-sm text-amber-700">
                  Add your company information and personal details to appear
                  professional and build trust with candidates.
                </p>
              </div>
              <Button
                onClick={() => {
                  if (!selectedCompany) setCompanySearchOpen(true);
                  else setEditMode(true);
                }}
                variant="secondary"
                size="sm"
                className="flex-shrink-0 bg-white border-amber-200 text-amber-700 hover:bg-amber-50"
              >
                {!selectedCompany ? "Add Company" : "Complete Profile"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
