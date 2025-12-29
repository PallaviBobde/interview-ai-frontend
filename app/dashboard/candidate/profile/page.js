"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  UserIcon,
  IdentificationIcon,
  BriefcaseIcon,
  PencilSquareIcon,
  CheckIcon,
  XMarkIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import Loader from "../../../components/common/Loader";

export default function CandidateProfilePage() {
  const { user, loading } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    skills: "",
    experience_years: "",
    resume_url: "",
  });
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data } = await supabase
        .from("candidate_profile")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (data) {
        setProfile(data);
        setForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          skills: data.skills || "",
          experience_years: data.experience_years || "",
          resume_url: data.resume_url || "",
        });
      }

      setFetching(false);
    };

    load();
  }, [user]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const saveProfile = async () => {
  setSaving(true);

  const payload = {
    user_id: user.id,
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    skills: form.skills,
    experience_years: form.experience_years
      ? Number(form.experience_years)
      : null,
    resume_url: form.resume_url || null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("candidate_profile")
    .upsert(payload, {
      onConflict: "user_id",   // 🔴 THIS WAS MISSING
      ignoreDuplicates: false,
    })
    .select()
    .single();

  if (error) {
    console.error("Profile save error:", error);
    alert(error.message);
    setSaving(false);
    return;
  }

  setProfile(data);
  setEditMode(false);
  setSaving(false);
};


  if (loading || fetching) {
    return <Loader fullScreen role="candidate" text="Loading profile..." />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6 text-gray-500">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            My Profile
          </h1>
          <p className="text-gray-600 mt-1">
            Manage how recruiters see you
          </p>
        </div>

        {!editMode && (
          <button
            onClick={() => setEditMode(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <PencilSquareIcon className="w-5 h-5" />
            Edit Profile
          </button>
        )}
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* PROFILE FORM */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">
                Candidate Information
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                What recruiters see when reviewing you
              </p>
            </div>

            <div className="p-6 space-y-6">
              <Field icon={<UserIcon />} label="First Name">
                {editMode ? (
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleChange}
                    className="dashboard-input"
                  />
                ) : (
                  <Value>{profile?.first_name}</Value>
                )}
              </Field>

              <Field icon={<IdentificationIcon />} label="Last Name">
                {editMode ? (
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleChange}
                    className="dashboard-input"
                  />
                ) : (
                  <Value>{profile?.last_name}</Value>
                )}
              </Field>

              <Field icon={<BriefcaseIcon />} label="Skills">
                {editMode ? (
                  <input
                    name="skills"
                    value={form.skills}
                    onChange={handleChange}
                    className="dashboard-input"
                    placeholder="React, SQL, Python"
                  />
                ) : (
                  <Value>{profile?.skills || "—"}</Value>
                )}
              </Field>

              <Field icon={<BriefcaseIcon />} label="Experience (years)">
                {editMode ? (
                  <input
                    name="experience_years"
                    type="number"
                    value={form.experience_years}
                    onChange={handleChange}
                    className="dashboard-input"
                  />
                ) : (
                  <Value>
                    {profile?.experience_years
                      ? `${profile.experience_years} years`
                      : "—"}
                  </Value>
                )}
              </Field>

              <Field icon={<DocumentTextIcon />} label="Resume">
                {profile?.resume_url ? (
                  <a
                    href={profile.resume_url}
                    target="_blank"
                    className="text-blue-600 hover:underline"
                  >
                    View Resume
                  </a>
                ) : (
                  <Value>—</Value>
                )}
              </Field>

              {editMode && (
                <div className="flex justify-end gap-3 pt-6 border-t">
                  <button
                    onClick={() => setEditMode(false)}
                    className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50"
                  >
                    <XMarkIcon className="w-4 h-4" />
                    Cancel
                  </button>
                  <button
                    onClick={saveProfile}
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <CheckIcon className="w-4 h-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="space-y-6">
          <div className="bg-gradient-to-b from-blue-50 to-white border border-blue-100 rounded-xl p-5">
            <h3 className="font-semibold text-gray-900 mb-2">
              Why this matters
            </h3>
            <p className="text-sm text-gray-600">
              Recruiters see your profile when reviewing applications and AI
              interviews. Keeping this up to date improves your chances of
              getting shortlisted.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- UI HELPERS ---------------- */

const Field = ({ icon, label, children }) => (
  <div className="grid grid-cols-[32px_1fr] gap-4 items-start">
    <div className="pt-1 text-gray-400">{icon}</div>
    <div>
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      {children}
    </div>
  </div>
);

const Value = ({ children }) => (
  <p className="font-medium text-gray-900">{children || "—"}</p>
);
