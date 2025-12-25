'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/providers/AuthProvider';
import Loader from '@/app/components/common/Loader';
// import Loader from '@/components/common/Loader';

/* ============================
   CANDIDATE PROFILE PAGE
============================ */
export default function CandidateProfilePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [profile, setProfile] = useState({
    first_name: '',
    last_name: '',
    skills: '',
    experience_years: '',
    resume_url: '',
  });

  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(true);

  /* ============================
     AUTH GUARD
  ============================ */
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/login?role=candidate&redirect=/candidate/profile');
    }
  }, [user, loading, router]);

  /* ============================
     FETCH PROFILE
  ============================ */
  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      setFetching(true);

      const { data } = await supabase
        .from('candidate_profile')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (data) {
        setProfile({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          skills: data.skills || '',
          experience_years: data.experience_years || '',
          resume_url: data.resume_url || '',
        });
      }

      setFetching(false);
    };

    fetchProfile();
  }, [user]);

  /* ============================
     SAVE PROFILE
  ============================ */
  const handleSave = async () => {
    setSaving(true);

    await supabase
      .from('candidate_profile')
      .upsert({
        user_id: user.id,
        ...profile,
        updated_at: new Date().toISOString(),
      });

    setSaving(false);
  };

  /* ============================
     LOADING
  ============================ */
  if (loading || fetching) {
    return (
      <Loader
        fullScreen
        role="candidate"
        text="Loading profile..."
      />
    );
  }

  /* ============================
     UI
  ============================ */
  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-8">

        {/* HEADER */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            My Profile
          </h1>
          <p className="text-gray-600 mt-1">
            This information helps recruiters understand you better
          </p>
        </div>

        {/* BASIC INFO */}
        <Section title="Basic Information">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              value={profile.first_name}
              onChange={(v) => setProfile({ ...profile, first_name: v })}
            />
            <Input
              label="Last Name"
              value={profile.last_name}
              onChange={(v) => setProfile({ ...profile, last_name: v })}
            />
            <Input
              label="Email"
              value={user.email}
              disabled
            />
          </div>
        </Section>

        {/* PROFESSIONAL INFO */}
        <Section title="Professional Details">
          <Input
            label="Skills (comma separated)"
            placeholder="React, JavaScript, SQL"
            value={profile.skills}
            onChange={(v) => setProfile({ ...profile, skills: v })}
          />
          <Input
            label="Experience (years)"
            type="number"
            value={profile.experience_years}
            onChange={(v) =>
              setProfile({ ...profile, experience_years: v })
            }
          />
        </Section>

        {/* RESUME */}
        <Section title="Resume">
          {profile.resume_url ? (
            <a
              href={profile.resume_url}
              target="_blank"
              className="text-blue-600 hover:underline text-sm"
            >
              View uploaded resume
            </a>
          ) : (
            <p className="text-sm text-gray-500">
              No resume uploaded yet
            </p>
          )}

          <input
            type="file"
            className="mt-3 text-sm"
            disabled
          />
          <p className="text-xs text-gray-400 mt-1">
            Resume upload will be enabled soon
          </p>
        </Section>

        {/* SAVE */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================
   UI COMPONENTS
============================ */

function Section({ title, children }) {
  return (
    <div className="bg-white border rounded-2xl p-6 space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  disabled = false,
}) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100 text-gray-700"
      />
    </div>
  );
}
