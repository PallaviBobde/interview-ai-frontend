'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { useRouter, useSearchParams } from 'next/navigation';
import GoogleIcon from '../../components/common/GoogleIcon';

export default function SignupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = searchParams.get('role') || 'candidate';

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    companyName: '',
    companyWebsite: '',
    industry: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title =
      role === 'recruiter'
        ? 'Recruiter Signup'
        : 'Candidate Signup';
  }, [role]);

  /* ============================
     SIGNUP HANDLER (FINAL)
  ============================ */
  async function handleSignup(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const displayName =
      role === 'candidate'
        ? formData.fullName
        : formData.companyName;

    /* 1️⃣ CREATE AUTH USER + METADATA */
    const { data: authData, error: authError } =
      await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            display_name: displayName,
            role,
          },
        },
      });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const userId = authData.user.id;

    /* 2️⃣ INSERT INTO USERS TABLE */
    const { error: userError } = await supabase
      .from('users')
      .insert({
        id: userId,
        email: formData.email,
        role,
        status: 'active',
        display_name: displayName,
      });

    if (userError) {
      setError('Failed to create user record');
      setLoading(false);
      return;
    }

    /* 3️⃣ ROLE-SPECIFIC PROFILE */
    if (role === 'candidate') {
      const [firstName, ...rest] =
        formData.fullName.trim().split(' ');

      const { error } = await supabase
        .from('candidate_profile')
        .insert({
          user_id: userId,
          first_name: firstName,
          last_name: rest.join(' ') || '',
          resume_url: null,
          skills: null,
          experience_years: null,
        });

      if (error) {
        setError('Failed to create candidate profile');
        setLoading(false);
        return;
      }
    }

    if (role === 'recruiter') {
      const { error } = await supabase
        .from('recruiter_profile')
        .insert({
          user_id: userId,
          company_name: formData.companyName,
          company_website: formData.companyWebsite || null,
          industry: formData.industry || null,
        });

      if (error) {
        setError('Failed to create recruiter profile');
        setLoading(false);
        return;
      }
    }

    setLoading(false);
    router.push(`/auth/login?role=${role}&verify=1`);
  }

  /* ============================
     GOOGLE SIGNUP
  ============================ */
  function handleGoogleSignup() {
    localStorage.setItem('signup_role', role);

    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${location.origin}/auth/callback?role=${role}`,
      },
    });
  }

  function handleChange(key, value) {
    setFormData(prev => ({ ...prev, [key]: value }));
  }

  const switchLandingRole = (newRole) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('role', newRole);
    router.push(`?${params.toString()}`);
  };


  /* ============================
     UI
  ============================ */
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border">
        {/* ROLE SWITCH */}
        <div className="flex justify-center mb-6">
          <div className="flex gap-1 border rounded-full p-1">
            {['recruiter','candidate'].map((r) => (
              <button
                key={r}
                onClick={() => switchLandingRole(r)}
                className={`px-4 py-1.5 text-sm rounded-full transition ${
                  role === r
                    ? 'text-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                For {r}
              </button>
            ))}
          </div>
        </div>

        <h1 className="text-2xl font-bold mb-2 text-gray-800">
          {role === 'recruiter'
            ? 'Create Recruiter Account'
            : 'Create Candidate Account'}
        </h1>

        <p className="text-sm text-gray-600 mb-6">
          {role === 'recruiter'
            ? 'Hire faster with AI interviews'
            : 'Apply, practice, and improve interviews'}
        </p>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          {/* EMAIL */}
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              className="w-full border rounded-lg px-3 py-2"
              onChange={e => handleChange('email', e.target.value)}
            />
          </div>

          {/* PASSWORD */}
          <div>
            <label className="text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              className="w-full border rounded-lg px-3 py-2"
              onChange={e => handleChange('password', e.target.value)}
            />
          </div>

          {/* CANDIDATE */}
          {role === 'candidate' && (
            <div>
              <label className="text-sm font-medium text-gray-700">Full Name</label>
              <input
                type="text"
                required
                className="w-full border rounded-lg px-3 py-2"
                onChange={e =>
                  handleChange('fullName', e.target.value)
                }
              />
            </div>
          )}

          {/* RECRUITER */}
          {role === 'recruiter' && (
            <>
              <div>
                <label className="text-sm font-medium text-gray-700">Company Name</label>
                <input
                  type="text"
                  required
                  className="w-full border rounded-lg px-3 py-2"
                  onChange={e =>
                    handleChange('companyName', e.target.value)
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company Website
                </label>
                <input
                  type="url"
                  className="w-full border rounded-lg px-3 py-2"
                  onChange={e =>
                    handleChange('companyWebsite', e.target.value)
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Industry</label>
                <input
                  type="text"
                  className="w-full border rounded-lg px-3 py-2"
                  onChange={e =>
                    handleChange('industry', e.target.value)
                  }
                />
              </div>
            </>
          )}

          <button
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <Divider />

        <button
          onClick={handleGoogleSignup}
          className="w-full border py-3 rounded-xl flex items-center justify-center gap-2 text-gray-700"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <p className="text-center text-sm mt-6 text-gray-600">
          Already have an account?{' '}
          <a
            href={`/auth/login?role=${role}`}
            className="text-blue-600 font-medium"
          >
            Login
          </a>
        </p>
      </div>
    </main>
  );
}

/* ============================
   DIVIDER
============================ */
function Divider() {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gray-200" />
      <span className="text-xs text-gray-400">OR</span>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  );
}
