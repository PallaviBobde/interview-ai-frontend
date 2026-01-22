"use client";

import {
  SparklesIcon,
  BoltIcon,
  BriefcaseIcon,
} from "@heroicons/react/24/outline";

/* ---------------- ROLE CONFIG ---------------- */
const ROLE_CONFIG = {
  recruiter: {
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-600",
    icon: BriefcaseIcon,
  },
  candidate: {
    color: "text-[#1e9fe6]",
    bg: "bg-[#b9e5ff]",
    border: "border-[#1e9fe6]",
    icon: SparklesIcon,
  },
  neutral: {
    color: "text-gray-600",
    bg: "bg-gray-100",
    border: "border-gray-400",
    icon: BoltIcon,
  },
} as const;

/* ---------------- SIZE CONFIG ---------------- */
const SIZE_MAP = {
  sm: {
    wrapper: "w-10 h-10",
    icon: "w-4 h-4",
    ring: "w-10 h-10 border-2",
  },
  md: {
    wrapper: "w-14 h-14",
    icon: "w-6 h-6",
    ring: "w-14 h-14 border-2",
  },
  lg: {
    wrapper: "w-20 h-20",
    icon: "w-8 h-8",
    ring: "w-20 h-20 border-4",
  },
} as const;

/* ---------------- COMPONENT ---------------- */
export default function Loader({
  role = "neutral",
  fullScreen = false,
  text = "Loading…",
  size = "md",
}: {
  role?: keyof typeof ROLE_CONFIG;
  fullScreen?: boolean;
  text?: string;
  size?: keyof typeof SIZE_MAP;
}) {
  const config = ROLE_CONFIG[role] ?? ROLE_CONFIG.neutral;
  const s = SIZE_MAP[size] ?? SIZE_MAP.md;
  const Icon = config.icon;

  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 ${
        fullScreen
          ? "fixed inset-0 z-50 bg-white/80 backdrop-blur-sm"
          : ""
      }`}
    >
      {/* Spinner */}
      <div className={`relative ${s.wrapper}`}>
        {/* Ring */}
        <div
          className={`absolute inset-0 rounded-full border-t-transparent animate-spin ${s.ring} ${config.border}`}
        />

        {/* Icon bubble */}
        <div
          className={`absolute inset-1 flex items-center justify-center rounded-full ${config.bg}`}
        >
          <Icon className={`${config.color} ${s.icon}`} />
        </div>
      </div>

      {/* Text */}
      {text && (
        <p className="text-sm text-gray-500 tracking-wide">
          {text}
        </p>
      )}
    </div>
  );
}
