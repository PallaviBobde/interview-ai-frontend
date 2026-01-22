"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";
import GoogleIcon from "../../components/common/GoogleIcon";

export default function SignupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = searchParams.get("role") || "candidate";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    companyName: "",
    companyWebsite: "",
    industry: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ---------------- EFFECTS ---------------- */

  useEffect(() => {
    document.title =
      role === "recruiter" ? "Recruiter Signup" : "Candidate Signup";
  }, [role]);

  /* ---------------- HELPERS ---------------- */

  const handleChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const switchLandingRole = (newRole: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("role", newRole);
    router.push(`?${params.toString()}`);
  };

  /* ---------------- AUTH ---------------- */

  async function handleSignup(e: any) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const displayName =
      role === "candidate" ? formData.fullName : formData.companyName;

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

    const userId = authData.user?.id;

    if (!userId) {
      setError("Signup failed. Please try again.");
      setLoading(false);
      return;
    }

    await supabase.from("users").insert({
      id: userId,
      email: formData.email,
      role,
      status: "active",
      display_name: displayName,
    });

    if (role === "candidate") {
      const [firstName, ...rest] = formData.fullName.trim().split(" ");
      await supabase.from("candidate_profile").insert({
        user_id: userId,
        first_name: firstName,
        last_name: rest.join(" ") || "",
      });
    }

    if (role === "recruiter") {
      await supabase.from("recruiter_profile").insert({
        user_id: userId,
        company_name: formData.companyName,
        company_website: formData.companyWebsite || null,
        industry: formData.industry || null,
      });
    }

    setLoading(false);
    router.push(`/auth/login?role=${role}&verify=1`);
  }

  function handleGoogleSignup() {
    localStorage.setItem("signup_role", role);

    supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback?role=${role}`,
      },
    });
  }

  /* ---------------- UI ---------------- */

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
          {role === "recruiter"
            ? "Create Recruiter Account"
            : "Create Candidate Account"}
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          {role === "recruiter"
            ? "Hire faster with AI-powered interviews"
            : "Apply, practice, and improve your interview skills"}
        </p>

        {/* Error */}
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSignup} className="space-y-4">
          {/* Email */}
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              onChange={(e) => handleChange("email", e.target.value)}
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>

          {/* Password */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              onChange={(e) => handleChange("password", e.target.value)}
              className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
            />
          </div>

          {/* Candidate */}
          {role === "candidate" && (
            <div>
              <label className="text-sm font-medium text-gray-700">
                Full Name
              </label>
              <input
                type="text"
                required
                onChange={(e) => handleChange("fullName", e.target.value)}
                className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
              />
            </div>
          )}

          {/* Recruiter */}
          {role === "recruiter" && (
            <>
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  onChange={(e) =>
                    handleChange("companyName", e.target.value)
                  }
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Company Website
                </label>
                <input
                  type="url"
                  onChange={(e) =>
                    handleChange("companyWebsite", e.target.value)
                  }
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Industry
                </label>
                <input
                  type="text"
                  onChange={(e) => handleChange("industry", e.target.value)}
                  className="w-full mt-1 border border-gray-200 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#39b7fb]/30"
                />
              </div>
            </>
          )}

          <button
            disabled={loading}
            className="w-full bg-[#39b7fb] text-white py-3 rounded-xl font-semibold hover:bg-[#2aaae9] transition disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <Divider />

        {/* Google */}
        <button
          onClick={handleGoogleSignup}
          className="w-full border border-gray-200 py-3 rounded-xl flex items-center justify-center gap-2 text-gray-700 hover:bg-gray-50 transition"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        {/* Login */}
        <p className="text-center text-sm mt-6 text-gray-600">
          Already have an account?{" "}
          <a
            href={`/auth/login?role=${role}`}
            className="text-[#39b7fb] font-medium hover:underline"
          >
            Login
          </a>
        </p>
      </div>
    </main>
  );
}

/* ---------------- DIVIDER ---------------- */

function Divider() {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px bg-gray-200" />
      <span className="text-xs text-gray-400">OR</span>
      <div className="flex-1 h-px bg-gray-200" />
    </div>
  );
}
