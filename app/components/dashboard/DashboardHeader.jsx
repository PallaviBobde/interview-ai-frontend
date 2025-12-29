'use client';

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDownIcon,
  ArrowRightEndOnRectangleIcon,
} from "@heroicons/react/24/outline";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";

const ROLE_STYLES = {
  recruiter: {
    avatar: "bg-blue-600",
    hover: "hover:bg-blue-50",
  },
  candidate: {
    avatar: "bg-green-600",
    hover: "hover:bg-green-50",
  },
};

export default function DashboardHeader() {
  const { user, role } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const styles = ROLE_STYLES[role];

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-end px-6">
      {/* Left */}
      {/* <h1 className="font-semibold text-lg text-gray-900">
        Dashboard
      </h1> */}

      {/* Right – Profile */}
      {user && (
        <div className="relative">
          <button
            onClick={() => setOpen(v => !v)}
            className={`flex items-center gap-3 px-2 py-1 rounded-lg ${styles.hover}`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${styles.avatar}`}>
              <span className="text-white font-semibold">
                {user.email[0].toUpperCase()}
              </span>
            </div>

            <div className="text-left hidden sm:block">
              <p className="text-sm font-semibold text-gray-900">
                {user.email}
              </p>
              <p className="text-xs text-gray-500 capitalize">
                {role}
              </p>
            </div>

            <ChevronDownIcon className="w-4 h-4 text-gray-700" />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-48 bg-white border rounded-xl shadow-lg z-50">
              <Link
                href={`/dashboard/${role}/profile`}
                className="block px-4 py-2 text-sm hover:bg-gray-100 text-gray-700"
              >
                Profile
              </Link>
              {/* <Link
                href={`/dashboard/${role}`}
                className="block px-4 py-2 text-sm hover:bg-gray-100 text-gray-700"
              >
                Dashboard
              </Link> */}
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
