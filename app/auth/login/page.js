'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { useRouter, useSearchParams } from 'next/navigation';
import GoogleIcon from '../../components/common/GoogleIcon';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const role = searchParams.get('role') || 'candidate';
  const redirect = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* ============================
     ROLE SWITCH
  ============================ */
  const switchLandingRole = (newRole) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('role', newRole);
    router.push(`?${params.toString()}`);
  };

  /* ============================
     CONFIG
  ============================ */
  const config = {
    candidate: {
      metaTitle: 'Candidate Login',
      h1: 'Candidate Login',
      cta: 'Log in to Candidate Dashboard',
      signupLink: '/auth/signup?role=candidate',
      signupCta: 'Sign up as Candidate',
    },
    recruiter: {
      metaTitle: 'Recruiter Login',
      h1: 'Recruiter Login',
      cta: 'Log in to Recruiter Dashboard',
      signupLink: '/auth/signup?role=recruiter',
      signupCta: 'Sign up as Recruiter',
    },
  };

  const currentConfig = config[role];

  /* ============================
     PAGE META
  ============================ */
  useEffect(() => {
    document.title = currentConfig.metaTitle;
  }, [currentConfig.metaTitle]);

  /* ============================
     AUTO REDIRECT IF LOGGED IN
  ============================ */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        const safeRedirect =
          redirect && redirect.startsWith('/')
            ? redirect
            : `/dashboard/${role}`;

        router.replace(safeRedirect);
      }
    });
  }, [router, role, redirect]);

  /* ============================
     LOGIN HANDLER
  ============================ */
  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const userRole = data.user?.user_metadata?.role;

    // ❗ Role safety check
    if (userRole !== role) {
      await supabase.auth.signOut();
      setError(
        `This account is registered as a ${userRole}. Please use the correct login page.`
      );
      setLoading(false);
      return;
    }

    setLoading(false);

    const safeRedirect =
      redirect && redirect.startsWith('/')
        ? redirect
        : `/dashboard/${role}`;

    router.push(safeRedirect);
  }

  /* ============================
     GOOGLE LOGIN
  ============================ */
  function handleGoogleLogin() {
    localStorage.setItem('oauth_role', role);

    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    });
  }

  /* ============================
     UI
  ============================ */
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border">

        {/* ROLE SWITCH */}
        <div className="flex justify-center mb-6">
          <div className="flex gap-1 border rounded-full p-1">
            {['recruiter', 'candidate'].map((r) => (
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

        <h1 className="text-2xl font-bold mb-2 text-gray-800 text-center">
          {currentConfig.h1}
        </h1>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            {loading ? 'Signing in…' : currentConfig.cta}
          </button>
        </form>

        <Divider />

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full border py-3 rounded-xl flex items-center justify-center gap-2 text-gray-700"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <p className="text-center text-sm mt-6 text-gray-600">
          Don’t have an account?{' '}
          <a
            href={currentConfig.signupLink}
            className="text-blue-600 font-medium"
          >
            {currentConfig.signupCta}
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
