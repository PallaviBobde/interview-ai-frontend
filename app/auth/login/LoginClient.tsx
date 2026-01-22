"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";
import GoogleIcon from "../../components/common/GoogleIcon";

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const role = searchParams.get("role") || "candidate";
  const redirect = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchLandingRole = (newRole: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("role", newRole);
    router.push(`?${params.toString()}`);
  };

  const config: any = {
    candidate: {
      metaTitle: "Candidate Login",
      h1: "Sign in as Candidate",
      cta: "Go to Candidate Dashboard",
      signupLink: "/auth/signup?role=candidate",
      signupCta: "Sign up as Candidate",
    },
    recruiter: {
      metaTitle: "Recruiter Login",
      h1: "Sign in as Recruiter",
      cta: "Go to Recruiter Dashboard",
      signupLink: "/auth/signup?role=recruiter",
      signupCta: "Sign up as Recruiter",
    },
  };

  const currentConfig = config[role];

  useEffect(() => {
    document.title = currentConfig.metaTitle;
  }, [currentConfig.metaTitle]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        const safeRedirect =
          redirect && redirect.startsWith("/")
            ? redirect
            : `/dashboard/${role}`;
        router.replace(safeRedirect);
      }
    });
  }, [router, role, redirect]);

  async function handleLogin(e: any) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const userRole = data.user?.user_metadata?.role;

    if (userRole !== role) {
      await supabase.auth.signOut();
      setError(
        `This account is registered as a ${userRole}. Please use the correct login page.`,
      );
      setLoading(false);
      return;
    }

    const safeRedirect =
      redirect && redirect.startsWith("/")
        ? redirect
        : `/dashboard/${role}`;

    router.push(safeRedirect);
  }

  function handleGoogleLogin() {
    localStorage.setItem("oauth_role", role);

    supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    });
  }

  return (
    <main className="min-h-screen bg-white px-4 py-12">
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        {/* Role Toggle */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex bg-[#b9e5ff]/40 rounded-full p-1">
            {["recruiter", "candidate"].map((r) => (
              <button
                key={r}
                onClick={() => switchLandingRole(r)}
                className={`px-5 py-2 text-sm rounded-full transition ${
                  role === r
                    ? "bg-white shadow text-[#39b7fb] font-medium"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                For {r}
              </button>
            ))}
          </div>
        </div>

        {/* Heading */}
        <h1 className="text-2xl font-bold mb-2 text-gray-900 text-center">
          {currentConfig.h1}
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Enter your credentials to continue
        </p>

        {/* Error */}
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-[#39b7fb] text-white py-3 rounded-xl font-semibold hover:bg-[#2aaae9] transition disabled:opacity-60"
          >
            {loading ? "Signing in…" : currentConfig.cta}
          </button>
        </form>

        <Divider />

        {/* Google */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 text-gray-700 hover:bg-gray-50 transition"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        {/* Signup */}
        <p className="text-center text-sm mt-6 text-gray-600">
          Don’t have an account?{" "}
          <a
            href={currentConfig.signupLink}
            className="text-[#39b7fb] font-medium hover:underline"
          >
            {currentConfig.signupCta}
          </a>
        </p>
      </div>
    </main>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gray-200" />
      <span className="text-xs text-gray-400">OR</span>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  );
}
