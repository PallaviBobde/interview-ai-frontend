"use client";

import { SparklesIcon } from "@heroicons/react/24/outline";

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
  fullScreen = false,
  text = "Loading…",
  size = "md",
}: {
  fullScreen?: boolean;
  text?: string;
  size?: keyof typeof SIZE_MAP;
}) {
  const s = SIZE_MAP[size] ?? SIZE_MAP.md;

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
          className={`absolute inset-0 rounded-full border-t-transparent animate-spin 
          ${s.ring} border-[#39b7fb]`}
        />

        {/* Icon bubble */}
        <div
          className="absolute inset-1 flex items-center justify-center 
          rounded-full bg-[#39b7fb]/15"
        >
          <SparklesIcon
            className={`${s.icon} text-[#39b7fb]`}
          />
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
