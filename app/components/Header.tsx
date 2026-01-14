"use client";

import { useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../providers/AuthProvider";

/* ---------------- CONFIG ---------------- */

const NAV_CONFIG = {
  candidate: {
    loggedIn: [
      { name: "Jobs", href: "/jobs" },
      { name: "Dashboard", href: "/dashboard/candidate" },
    ],
    loggedOut: [{ name: "Jobs", href: "/jobs" }],
    ctas: [
      {
        name: "Start Free",
        href: "/auth/signup?role=candidate",
        variant: "outline",
      },
      { name: "Login", href: "/auth/login?role=candidate", variant: "primary" },
    ],
  },
  recruiter: {
    loggedIn: [
      { name: "Dashboard", href: "/dashboard/recruiter" },
      // { name: "Jobs", href: "/dashboard/recruiter/jobs" },
    ],
    loggedOut: [{ name: "Open Jobs", href: "/jobs" }],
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

/* ---------------- HEADER ---------------- */

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isLoggedIn, role } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const shouldRenderHeader = !pathname.startsWith("/dashboard") && !pathname.startsWith("/interviews");
  const isLandingPage = pathname === "/";

  const roleParam = searchParams.get("role");
  const [landingRole, setLandingRole] = useState(
    roleParam === "candidate" || roleParam === "recruiter"
      ? roleParam
      : "recruiter"
  );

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

  const isActive = useCallback(
    (href: string) =>
      href === "/" ? pathname === "/" : pathname.startsWith(href),
    [pathname]
  );

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const switchLandingRole = (role: "candidate" | "recruiter") => {
    setLandingRole(role);
    router.push(`${pathname}?role=${role}`, { scroll: false });
  };

  if (!shouldRenderHeader) return null;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100 text-gray-700">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* LEFT: LOGO ONLY */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center">
            <SparklesIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg">InterviewAI</span>
        </Link>

        {/* RIGHT: EVERYTHING ELSE */}
        <div className="flex items-center gap-4">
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
            <div className="hidden md:flex gap-1 border border-gray-200 rounded-full p-1">
              {["recruiter", "candidate"].map((r) => (
                <button
                  key={r}
                  onClick={() => switchLandingRole(r as any)}
                  className={`px-3 py-1 text-sm rounded-full transition ${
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

          {/* Desktop CTAs */}
          {!user && (
            <div className="hidden md:flex gap-2">
              {ctaItems.map((cta) => (
                <Link
                  key={cta.name}
                  href={cta.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    cta.variant === "primary"
                      ? `${styles.primary} text-white`
                      : "border border-gray-300"
                  }`}
                >
                  {cta.name}
                </Link>
              ))}
            </div>
          )}

          {/* Profile */}
          {user && (
            <div className="relative border border-gray-100 rounded-lg">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className={`flex items-center gap-3 px-2 py-1 rounded-lg ${styles.hover}`}
              >
                <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {user.email[0].toUpperCase()}
                </div>

                <div className="text-left hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">
                    {user.email}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">{role}</p>
                </div>

                <ChevronDownIcon className="w-4 h-4 text-gray-700" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <Link
                    href={`/dashboard/${role}/profile`}
                    className="block px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Profile
                  </Link>
                  <Link
                    href={`/dashboard/${role}`}
                    className="block px-4 py-2 text-sm hover:bg-gray-100"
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

          {/* Mobile Toggle */}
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

      {/* MOBILE MENU (FULL WIDTH) */}
      {menuOpen && (
        <div className="md:hidden border-t bg-white px-4 py-4 space-y-3">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              {item.name}
            </Link>
          ))}

          {!user &&
            ctaItems.map((cta) => (
              <Link
                key={cta.name}
                href={cta.href}
                onClick={() => setMenuOpen(false)}
                className={`block text-center py-2 rounded-lg ${
                  cta.variant === "primary"
                    ? `${styles.primary} text-white`
                    : "border"
                }`}
              >
                {cta.name}
              </Link>
            ))}
        </div>
      )}
    </header>
  );
}
