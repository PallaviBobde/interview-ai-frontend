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

const NAV = {
  recruiter: {
    main: [
      { name: "Overview", href: "/dashboard/recruiter", icon: HomeIcon },
      { name: "Job Postings", href: "/dashboard/recruiter/jobs", icon: BriefcaseIcon },
      { name: "Applications", href: "/dashboard/recruiter/applications", icon: DocumentTextIcon },
      { name: "Interviews", href: "/dashboard/recruiter/interviews", icon: MicrophoneIcon },
      { name: "Analytics", href: "/dashboard/recruiter/analytics", icon: ChartBarIcon },
      // { name: "AI Tools", href: "/dashboard/recruiter/ai-tools", icon: Cog6ToothIcon },
    ],
    account: [
      { name: "Profile", href: "/dashboard/recruiter/profile", icon: UserIcon },
      // { name: "Settings", href: "/dashboard/recruiter/settings", icon: Cog6ToothIcon },
    ],
  },
  candidate: {
    main: [
      { name: "Overview", href: "/dashboard/candidate", icon: HomeIcon },
      { name: "Jobs", href: "/dashboard/candidate/jobs", icon: BriefcaseIcon },
      { name: "My Applications", href: "/dashboard/candidate/applications", icon: DocumentTextIcon },
      { name: "Interviews", href: "/dashboard/candidate/interviews", icon: MicrophoneIcon },
    ],
    account: [
      { name: "Profile", href: "/dashboard/candidate/profile", icon: UserIcon },
      // { name: "Settings", href: "/dashboard/candidate/settings", icon: Cog6ToothIcon },
    ],
  },
};

const ROLE_THEME = {
  recruiter: {
    activeBg: "bg-gradient-to-r from-blue-500/10 to-indigo-500/10",
    activeText: "text-blue-700",
    indicator: "bg-blue-600",
    badge: "bg-blue-100 text-blue-700",
  },
  candidate: {
    activeBg: "bg-gradient-to-r from-green-500/10 to-green-500/10",
    activeText: "text-green-700",
    indicator: "bg-green-600",
    badge: "bg-green-100 text-green-700",
  },
};

export default function DashboardSidebar() {
  const { role } = useAuth();
  const pathname = usePathname();

  if (!role) return null;

  const theme = ROLE_THEME[role];

  const isActive = (href) => pathname === href;

  return (
    <aside className="hidden md:flex w-64 flex-col bg-white border-r border-gray-200">
      {/* Brand */}
      <div className="h-16 flex items-center px-6 border-b shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-pink-500 flex items-center justify-center text-white font-bold shadow">
            AI
          </div>
          <div>
            <div className="text-sm font-semibold text-gray-800">InterviewAI</div>
            <div className="text-xs text-gray-400">Hiring Intelligence</div>
          </div>
        </div>
      </div>

      {/* Role badge */}
      <div className="px-6 py-4 shrink-0">
        <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${theme.badge}`}>
          {role === "recruiter" ? "Recruiter" : "Candidate"} Dashboard
        </span>
      </div>

      {/* Scrollable nav */}
      <div className="flex-1 overflow-y-auto px-3 space-y-6">
        {/* Main */}
        <NavSection
          title="Main"
          items={NAV[role].main}
          theme={theme}
          isActive={isActive}
        />

        {/* Account */}
        <NavSection
          title="Account"
          items={NAV[role].account}
          theme={theme}
          isActive={isActive}
        />
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-200 text-xs text-gray-400 shrink-0">
        © {new Date().getFullYear()} InterviewAI
      </div>
    </aside>
  );
}

function NavSection({ title, items, theme, isActive }) {
  return (
    <div>
      <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {title}
      </p>
      <div className="space-y-1">
        {items.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          // console.log("item",item)

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group relative flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium transition
                ${
                  active
                    ? `${theme.activeBg} ${theme.activeText}`
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }
              `}
            >
              {active && (
                <span
                  className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full ${theme.indicator}`}
                />
              )}

              <Icon
                className={`w-5 h-5 ${
                  active ? "text-current" : "text-gray-400 group-hover:text-gray-600"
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
