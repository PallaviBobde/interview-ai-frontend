"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/providers/AuthProvider";

/* ---------------- CONFIG ---------------- */

const NAV_CONFIG = {
  candidate: {
    loggedIn: [
      { name: "Dashboard", href: "/dashboard/candidate" },
      { name: "Jobs", href: "/jobs" },
      // { name: "Mock Interviews", href: "/mock-interviews" },
      // { name: "Applications", href: "/candidate/applications" },
    ],
    loggedOut: [
      { name: "Jobs", href: "/jobs" },
      { name: "Mock Interviews", href: "/mock-interviews" },
    ],
    ctas: [
      { name: "Start Free", href: "/auth/signup?role=candidate", variant: "outline" },
      { name: "Login", href: "/auth/login?role=candidate", variant: "primary" },
    ],
  },

  recruiter: {
    loggedIn: [
      // { name: "Dashboard", href: "/dashboard/recruiter" },
      // { name: "Create Job", href: "/dashboard/recruiter/jobs/new" },
      // { name: "Jobs", href: "/recruiter/jobs" },
      // { name: "Candidates", href: "/recruiter/candidates" },
      // { name: "AI Interviews", href: "/recruiter/interviews" },
    ],
    loggedOut: [
      { name: "Features", href: "#features" },
      { name: "Pricing", href: "/pricing" },
      { name: "How It Works", href: "#how-it-works" },
    ],
    ctas: [
      {
        name: "Start Free",
        href: "/auth/signup?role=recruiter",
        variant: "outline",
      },
       { name: "Login", href: "/auth/login?role=recruiter", variant: "primary" },
    ],
  },
};

const ROLE_STYLES = {
  recruiter: {
    active: "text-blue-600 bg-blue-50",
    hover: "hover:text-blue-600 hover:bg-blue-50",
    primary: "bg-blue-600 hover:bg-blue-700",
  },
  candidate: {
    active: "text-green-600 bg-green-50",
    hover: "hover:text-green-600 hover:bg-green-50",
    primary: "bg-green-600 hover:bg-green-700",
  },
};

/* ---------------- COMPONENT ---------------- */

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  /* 🔥 HIDE HEADER ON DASHBOARD ROUTES */
  const hideHeader = pathname.startsWith("/dashboard");
  if (hideHeader) return null;

  const { user, isLoggedIn, role, loading } = useAuth();

  const [landingRole, setLandingRole] = useState("recruiter");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isLandingPage = pathname === "/";

  /* ---------- LANDING ROLE ---------- */

  useEffect(() => {
    const roleParam = searchParams.get("role");
    if (roleParam === "candidate" || roleParam === "recruiter") {
      setLandingRole(roleParam);
    }
  }, [searchParams]);

  /* ---------- DERIVED STATE ---------- */

  const resolvedRole = isLoggedIn ? role : landingRole;
  const styles = ROLE_STYLES[resolvedRole];

  const navItems = useMemo(() => {
    if (isLoggedIn) return NAV_CONFIG[resolvedRole].loggedIn;
    if (isLandingPage) return NAV_CONFIG[resolvedRole].loggedOut;
    return NAV_CONFIG.candidate.loggedOut;
  }, [isLoggedIn, resolvedRole, isLandingPage]);

  const ctaItems = useMemo(() => {
    if (isLoggedIn) return [];
    return NAV_CONFIG[resolvedRole].ctas;
  }, [isLoggedIn, resolvedRole]);

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  /* ---------- ACTIONS ---------- */

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const switchLandingRole = (role) => {
    setLandingRole(role);
    router.push(`${pathname}?role=${role}`, { scroll: false });
  };

  /* ---------------- RENDER ---------------- */

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center">
            <SparklesIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg text-gray-800">
            InterviewAI
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex gap-1">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive(item.href)
                  ? styles.active
                  : `text-gray-700 ${styles.hover}`
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Landing Role Toggle */}
        {isLandingPage && !user && (
          <div className="hidden md:flex gap-2 border rounded-full px-1 py-1">
            {["recruiter", "candidate"].map((r) => (
              <button
                key={r}
                onClick={() => switchLandingRole(r)}
                className={`px-3 py-1 text-sm rounded-full ${
                  landingRole === r
                    ? `${styles.primary} text-white`
                    : "text-gray-600"
                }`}
              >
                For {r}
              </button>
            ))}
          </div>
        )}

        {/* Right Section */}
        <div className="flex items-center gap-3">

          {!user && (
            <div className="hidden md:flex gap-2">
              {ctaItems.map((cta) => (
                <Link
                  key={cta.name}
                  href={cta.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    cta.variant === "primary"
                      ? `${styles.primary} text-white`
                      : "border border-gray-300 text-gray-700"
                  }`}
                >
                  {cta.name}
                </Link>
              ))}
            </div>
          )}

          {user && (
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-gray-100"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-full">
                    <span className="text-white font-semibold">
                      {user.email[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-gray-900 text-sm">
                      {user.email}
                    </p>
                    <p className="text-sm text-gray-500">
                      {role}
                    </p>
                  </div>
                </div>
                <ChevronDownIcon className="w-4 h-4 text-gray-800" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border rounded-xl shadow-lg">
                  <Link
                    href={`/dashboard/${role}/profile`}
                    className="block px-4 py-2 text-sm hover:bg-gray-100 text-gray-700"
                  >
                    Profile
                  </Link>
                  <Link
                    href={`/dashboard/${role}`}
                    className="block px-4 py-2 text-sm hover:bg-gray-100 text-gray-700"
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={logout}
                    className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4 mr-2" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            {menuOpen ? (
              <XMarkIcon className="w-6 h-6" />
            ) : (
              <Bars3Icon className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
