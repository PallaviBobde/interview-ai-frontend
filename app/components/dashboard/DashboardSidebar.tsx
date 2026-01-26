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
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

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
        showPendingCount: true,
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
  const [pendingInterviewCount, setPendingInterviewCount] = useState(0);
  useEffect(() => {
    if (role !== "candidate") return;

    const loadPendingCount = async () => {
      const { data, error } = await supabase
        .from("job_application")
        .select(
          `
        id,
        interview_attempt!left (
          status
        ),
        job_posting (
          job_interview (
            status
          )
        )
      `,
        )
        .eq("candidate_id", (await supabase.auth.getUser()).data.user.id);

      if (error) return;

      const pending = (data || []).filter((row) => {
        const interviewActive =
          row.job_posting?.[0]?.job_interview?.[0]?.status === "active";

        if (!interviewActive) return false;

        const attemptStatus = row.interview_attempt?.[0]?.status;
        return attemptStatus !== "completed";
      });

      setPendingInterviewCount(pending.length);
    };

    loadPendingCount();
  }, [role]);

  if (!role) return null;

  const isActive = (href: string) => pathname === href;

  return (
    <aside
      className="hidden md:flex w-54 flex-col
  bg-gradient-to-b from-slate-900 to-slate-950
  border-r border-slate-800"
    >
      {/* Brand */}
      <div className="h-16 flex items-center px-4 border-b border-slate-800 shrink-0">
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
        <span
          className="inline-flex px-3 py-1 text-xs font-medium rounded-full
  bg-[#39b7fb]/15 text-[#39b7fb]"
        >
          {role === "recruiter" ? "Recruiter" : "Candidate"} Dashboard
        </span>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 space-y-6">
        <NavSection
          title="Main"
          items={NAV[role].main}
          isActive={isActive}
          pendingInterviewCount={pendingInterviewCount}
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

function NavSection({ title, items, isActive, pendingInterviewCount }: any) {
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
              className={`group relative flex items-center justify-between rounded-xl px-4 py-2 text-sm font-medium transition
    ${
      active
        ? "bg-[#39b7fb]/20 text-[#39b7fb]"
        : "text-slate-300 hover:bg-[#39b7fb]/10 hover:text-white"
    }
  `}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-5 h-5 transition ${
                    active
                      ? "text-[#39b7fb]"
                      : "text-slate-400 group-hover:text-[#39b7fb]"
                  }`}
                />
                <span className="truncate">{item.name}</span>
              </div>

              {item.showPendingCount && pendingInterviewCount > 0 && (
                <span
                  className="min-w-[22px] h-5 px-1 text-xs font-semibold rounded-full
      bg-[#39b7fb]/20 text-[#39b7fb] flex items-center justify-center"
                >
                  {pendingInterviewCount}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
