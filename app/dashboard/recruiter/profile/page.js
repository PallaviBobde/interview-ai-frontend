'use client';

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/providers/AuthProvider";
import {
  BuildingOffice2Icon,
  GlobeAltIcon,
  BriefcaseIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";

export default function RecruiterProfilePage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    company_name: "",
    company_website: "",
    industry: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  /* ---------------- FETCH PROFILE ---------------- */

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
          company_name: data.company_name || "",
          company_website: data.company_website || "",
          industry: data.industry || "",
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
    if (!form.company_name) return alert("Company name is required");

    setSaving(true);

    const payload = {
      user_id: user.id,
      company_name: form.company_name,
      company_website: form.company_website,
      industry: form.industry,
    };

    const { error } = profile
      ? await supabase
          .from("recruiter_profile")
          .update(payload)
          .eq("user_id", user.id)
      : await supabase
          .from("recruiter_profile")
          .insert(payload);

    if (!error) {
      setProfile({ ...profile, ...payload });
      setEditMode(false);
    }

    setSaving(false);
  };

  /* ---------------- RENDER ---------------- */

  if (loading) {
    return <div className="text-gray-500">Loading profile…</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Recruiter Profile
          </h1>
          <p className="text-gray-600">
            Manage your company information.
          </p>
        </div>

        {!editMode && (
          <button
            onClick={() => setEditMode(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border hover:bg-gray-50"
          >
            <PencilSquareIcon className="w-5 h-5" />
            Edit Profile
          </button>
        )}
      </div>

      {/* PROFILE CARD */}
      <div className="bg-white border rounded-2xl p-8 space-y-6">
        {/* COMPANY NAME */}
        <Field
          icon={<BuildingOffice2Icon className="w-5 h-5 text-gray-400" />}
          label="Company Name"
        >
          {editMode ? (
            <input
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              className="input"
              placeholder="Your company name"
            />
          ) : (
            <Value text={profile?.company_name} />
          )}
        </Field>

        {/* WEBSITE */}
        <Field
          icon={<GlobeAltIcon className="w-5 h-5 text-gray-400" />}
          label="Company Website"
        >
          {editMode ? (
            <input
              name="company_website"
              value={form.company_website}
              onChange={handleChange}
              className="input"
              placeholder="https://company.com"
            />
          ) : profile?.company_website ? (
            <a
              href={profile.company_website}
              target="_blank"
              className="text-blue-600 hover:underline"
            >
              {profile.company_website}
            </a>
          ) : (
            <Value text="—" />
          )}
        </Field>

        {/* INDUSTRY */}
        <Field
          icon={<BriefcaseIcon className="w-5 h-5 text-gray-400" />}
          label="Industry"
        >
          {editMode ? (
            <input
              name="industry"
              value={form.industry}
              onChange={handleChange}
              className="input"
              placeholder="e.g. Software, Fintech, Healthcare"
            />
          ) : (
            <Value text={profile?.industry || "—"} />
          )}
        </Field>

        {/* ACTIONS */}
        {editMode && (
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={() => setEditMode(false)}
              className="px-4 py-2 rounded-xl border"
            >
              Cancel
            </button>
            <button
              onClick={saveProfile}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-600 text-white"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- UI HELPERS ---------------- */

const Field = ({ icon, label, children }) => (
  <div className="grid grid-cols-[24px_1fr] gap-4 items-start">
    <div className="pt-1">{icon}</div>
    <div>
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      {children}
    </div>
  </div>
);

const Value = ({ text }) => (
  <p className="font-medium text-gray-900">
    {text || "—"}
  </p>
);
