"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "../../components/ui/Button";

export default function SignupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = searchParams.get("role") || "candidate";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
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

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const displayName = formData.fullName || formData.email;

    const { data: authData, error: authError } = await supabase.auth.signUp({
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

    /* ---------- USERS TABLE ---------- */
    await supabase.from("users").insert({
      id: userId,
      email: formData.email,
      role,
      status: "active",
      display_name: displayName,
    });

    /* ---------- ROLE PROFILES ---------- */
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
        full_name: formData.fullName,
      });
    }

    setLoading(false);

    // Redirect to login (email verification flow)
    router.push(`/auth/login?role=${role}&verify=1`);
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
            <label className="text-sm font-medium text-gray-700">
              Email
            </label>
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

          {/* Full Name (Both roles) */}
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

          <Button
            disabled={loading}
            className="w-full bg-[#39b7fb] text-white py-3 rounded-xl font-semibold hover:bg-[#2aaae9] transition disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Create Account"}
          </Button>
        </form>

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
