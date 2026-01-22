"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDownIcon,
  ArrowRightEndOnRectangleIcon,
} from "@heroicons/react/24/outline";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";

export default function DashboardHeader() {
  const { user, role } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-end px-4">
      {user && (
        <div className="relative">
          {/* Profile Button */}
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50 transition"
          >
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-[#39b7fb] flex items-center justify-center">
              <span className="text-white font-semibold">
                {user.email?.[0]?.toUpperCase()}
              </span>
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
          {open && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 z-50 overflow-hidden">
              {/* Identity */}
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-900">
                  {user.email}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  Signed in as {role}
                </p>
              </div>

              {/* Actions */}
              <Link
                href={`/dashboard/${role}/profile`}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Profile Settings
              </Link>

              <button
                onClick={logout}
                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <ArrowRightEndOnRectangleIcon className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
