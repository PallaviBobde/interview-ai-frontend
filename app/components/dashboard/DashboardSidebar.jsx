'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  BriefcaseIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  UserGroupIcon,
  DocumentTextIcon,
  MicrophoneIcon,
  Cog6ToothIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/providers/AuthProvider";

const NAV = {
  recruiter: [
    { name: "Overview", href: "/dashboard/recruiter", icon: HomeIcon },
    { name: "Create Job", href: "/dashboard/recruiter/jobs/new", icon: BriefcaseIcon },
    { name: "Job Postings", href: "/dashboard/recruiter/jobs", icon: BriefcaseIcon },
    { name: "Applications", href:"/dashboard/recruiter/applications", icon: DocumentTextIcon },
    { name: "Interviews", href: "/dashboard/recruiter/interviews", icon: MicrophoneIcon },
    { name: "AI Tools", href: "/dashboard/recruiter/ai-tools", icon: Cog6ToothIcon },
    { name: "Analytics", href: "/dashboard/recruiter/analytics", icon: ChartBarIcon },
    { name: "Profile", href:"/dashboard/recruiter/profile", icon: UserIcon },
    { name: "Settings", href: "/dashboard/recruiter/settings", icon: Cog6ToothIcon },
  ],
  candidate: [
    { name: "Overview", href: "/dashboard/candidate", icon: HomeIcon },
    { name: "Jobs", href: "/dashboard/candidate/jobs", icon: BriefcaseIcon },
    { name: "My Applications", href: "/dashboard/candidate/applications", icon: DocumentTextIcon },
    { name: "Interviews", href: "/dashboard/candidate/interviews", icon: MicrophoneIcon },
    { name: "Profile", href: "/dashboard/candidate/profile", icon: UserIcon },
    { name: "Settings", href: "/dashboard/candidate/settings", icon: Cog6ToothIcon },
  ],
};

const ROLE_STYLES = {
  recruiter: "text-blue-600 bg-blue-50",
  candidate: "text-green-600 bg-green-50",
};

export default function DashboardSidebar() {
  const { role } = useAuth();
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen hidden md:block">
      <div className="h-16 flex items-center px-6 font-bold text-lg text-gray-700">
        InterviewAI
      </div>

      <nav className="p-4 space-y-1">
        {NAV[role]?.map(item => {
          const active = pathname.startsWith(item.href);

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition
                ${
                  active
                    ? ROLE_STYLES[role]
                    : "text-gray-700 hover:bg-gray-100"
                }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
