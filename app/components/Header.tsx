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
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../providers/AuthProvider";
import Image from "next/image";

/* ---------------- CONFIG ---------------- */

const NAV_CONFIG = {
  candidate: {
    loggedIn: [
      { name: "Jobs", href: "/jobs" },
      { name: "Dashboard", href: "/dashboard/candidate" },
    ],
    loggedOut: [{ name: "Jobs", href: "/jobs" }],
    ctas: [
      { name: "Get Started", href: "/auth/signup?role=candidate" },
      { name: "Login", href: "/auth/login?role=candidate" },
    ],
  },
  recruiter: {
    loggedIn: [{ name: "Pricing", href: "/pricing" },{ name: "Dashboard", href: "/dashboard/recruiter" }],
    loggedOut: [{ name: "Open Jobs", href: "/jobs" }],
    ctas: [
      { name: "Get Started", href: "/auth/signup?role=recruiter" },
      { name: "Login", href: "/auth/login?role=recruiter" },
    ],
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

  const shouldRenderHeader =
    !pathname.startsWith("/dashboard") && !pathname.startsWith("/interviews");

  const isLandingPage = pathname === "/";

  const roleParam = searchParams.get("role");
  const landingRole =
    roleParam === "candidate" || roleParam === "recruiter"
      ? roleParam
      : "recruiter";

  const resolvedRole = isLoggedIn ? role : landingRole;

  const navItems = useMemo(() => {
    if (isLoggedIn) return NAV_CONFIG[resolvedRole].loggedIn;
    return NAV_CONFIG[resolvedRole].loggedOut;
  }, [isLoggedIn, resolvedRole]);

  const ctaItems = useMemo(() => {
    if (isLoggedIn) return [];
    return NAV_CONFIG[resolvedRole].ctas;
  }, [isLoggedIn, resolvedRole]);

  const isActive = useCallback(
    (href: string) =>
      href === "/" ? pathname === "/" : pathname.startsWith(href),
    [pathname],
  );

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (!shouldRenderHeader) return null;

  return (
    <header className="sticky top-0 z-50 bg-white border-b-2 border-[#39b7fb]/40">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* LOGO */}
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/talenhirelogo.png"
            alt="TalenHire"
            width={150}
            height={28}
            priority
          />
        </Link>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-4">
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                  isActive(item.href)
                    ? "text-[#39b7fb] bg-[#b9e5ff]/40"
                    : "text-gray-600 hover:text-[#39b7fb] hover:bg-[#b9e5ff]/30"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Desktop CTAs */}
          {!user && (
            <div className="hidden md:flex items-center gap-2">
              <Link
                href={`/auth/signup?role=${resolvedRole}`}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-[#39b7fb] text-white hover:shadow-md transition"
              >
                Get Started
              </Link>
              <Link
                href={`/auth/login?role=${resolvedRole}`}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-[#39b7fb]/40 text-[#39b7fb] hover:bg-[#b9e5ff]/40 transition"
              >
                Login
              </Link>
            </div>
          )}

          {/* Profile */}
          {user && (
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50 transition"
              >
                {/* Avatar */}
                <div className="w-9 h-9 bg-[#39b7fb] rounded-full flex items-center justify-center text-white font-semibold">
                  {user.email?.[0]?.toUpperCase()}
                </div>

                {/* User Info */}
                <div className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="text-sm font-medium text-gray-900">
                    {user.email}
                  </span>
                  <span className="text-xs text-gray-500 capitalize">
                    {role}
                  </span>
                </div>

                <ChevronDownIcon className="w-4 h-4 text-gray-600" />
              </button>

              {/* Dropdown */}
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden text-gray-600">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">
                      {user.email}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      Signed in as {role}
                    </p>
                  </div>

                  <Link
                    href={`/dashboard/${role}`}
                    className="block px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    Dashboard
                  </Link>

                  <Link
                    href={`/dashboard/${role}/profile`}
                    className="block px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    Profile Settings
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
            className="md:hidden p-2 rounded-xl hover:bg-[#b9e5ff]/40 transition"
          >
            {menuOpen ? (
              <XMarkIcon className="w-6 h-6" />
            ) : (
              <Bars3Icon className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden bg-white/90 backdrop-blur px-4 py-6 space-y-3">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm font-medium text-gray-700"
            >
              {item.name}
            </Link>
          ))}

          {!user && (
            <>
              <Link
                href={`/auth/signup?role=${resolvedRole}`}
                onClick={() => setMenuOpen(false)}
                className="block text-center py-2 rounded-xl bg-[#39b7fb] text-white"
              >
                Get Started
              </Link>
              <Link
                href={`/auth/login?role=${resolvedRole}`}
                onClick={() => setMenuOpen(false)}
                className="block text-center py-2 rounded-xl border border-[#39b7fb]/40 text-[#39b7fb]"
              >
                Login
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
