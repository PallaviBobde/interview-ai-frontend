"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  BriefcaseIcon,
  ChartBarIcon,
  DocumentTextIcon,
  MicrophoneIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../../providers/AuthProvider";
import Image from "next/image";

/* ---------------- NAV CONFIG ---------------- */

const NAV = {
  recruiter: {
    main: [
      { name: "Overview", href: "/dashboard/recruiter", icon: HomeIcon },
      {
        name: "Job Postings",
        href: "/dashboard/recruiter/jobs",
        icon: BriefcaseIcon,
      },
      {
        name: "Applications",
        href: "/dashboard/recruiter/applications",
        icon: DocumentTextIcon,
      },
      {
        name: "Interviews",
        href: "/dashboard/recruiter/interviews",
        icon: MicrophoneIcon,
      },
      {
        name: "Analytics",
        href: "/dashboard/recruiter/analytics",
        icon: ChartBarIcon,
      },
    ],
    account: [
      { name: "Profile", href: "/dashboard/recruiter/profile", icon: UserIcon },
    ],
  },
  candidate: {
    main: [
      { name: "Overview", href: "/dashboard/candidate", icon: HomeIcon },
      { name: "Jobs", href: "/dashboard/candidate/jobs", icon: BriefcaseIcon },
      {
        name: "My Applications",
        href: "/dashboard/candidate/applications",
        icon: DocumentTextIcon,
      },
      {
        name: "Interviews",
        href: "/dashboard/candidate/interviews",
        icon: MicrophoneIcon,
      },
    ],
    account: [
      { name: "Profile", href: "/dashboard/candidate/profile", icon: UserIcon },
    ],
  },
};

/* ---------------- SIDEBAR ---------------- */

export default function DashboardSidebar() {
  const { role } = useAuth();
  const pathname = usePathname();

  if (!role) return null;

  const isActive = (href: string) => pathname === href;

  return (
    <aside className="hidden md:flex w-64 flex-col bg-white border-r border-gray-100">
      {/* Brand */}
      <div className="h-16 flex items-center px-4 border-b border-gray-100 shrink-0">
        <Link href="/" className="flex items-center">
          <Image
            src="/talenhirelogo.png"
            alt="TalenHire"
            width={150}
            height={24}
            priority
          />
        </Link>
      </div>

      {/* Role badge */}
      <div className="px-4 py-4 shrink-0">
        <span className="inline-flex px-3 py-1 text-xs font-medium rounded-full bg-[#b9e5ff]/40 text-gray-700">
          {role === "recruiter" ? "Recruiter" : "Candidate"} Dashboard
        </span>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 space-y-6">
        <NavSection
          title="Main"
          items={NAV[role].main}
          isActive={isActive}
        />
        <NavSection
          title="Account"
          items={NAV[role].account}
          isActive={isActive}
        />
      </div>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-100 text-xs text-gray-400 shrink-0">
        © {new Date().getFullYear()} TalenHire
      </div>
    </aside>
  );
}

/* ---------------- NAV SECTION ---------------- */

function NavSection({ title, items, isActive }: any) {
  return (
    <div>
      <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {title}
      </p>

      <div className="space-y-1">
        {items.map((item: any) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group relative flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium transition
                ${
                  active
                    ? "bg-[#b9e5ff]/40 text-[#39b7fb]"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }
              `}
            >
              {/* Active indicator */}
              {active && (
                <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#39b7fb]" />
              )}

              <Icon
                className={`w-5 h-5 ${
                  active
                    ? "text-[#39b7fb]"
                    : "text-gray-400 group-hover:text-gray-600"
                }`}
              />

              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
