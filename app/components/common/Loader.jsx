'use client';

import {
  SparklesIcon,
  BoltIcon,
  BriefcaseIcon,
} from '@heroicons/react/24/outline';

const ROLE_CONFIG = {
  recruiter: {
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    ring: 'border-blue-600',
    icon: BriefcaseIcon,
  },
  candidate: {
    color: 'text-green-600',
    bg: 'bg-green-50',
    ring: 'border-green-600',
    icon: SparklesIcon,
  },
  neutral: {
    color: 'text-gray-700',
    bg: 'bg-gray-100',
    ring: 'border-gray-700',
    icon: BoltIcon,
  },
};

export default function Loader({
  role = 'neutral',
  fullScreen = false,
  text = 'Loading...',
  size = 'md',
}) {
  const config = ROLE_CONFIG[role];
  const Icon = config.icon;

  const sizeMap = {
    sm: {
      wrapper: 'w-10 h-10',
      icon: 'w-4 h-4',
      ring: 'w-10 h-10 border-2',
    },
    md: {
      wrapper: 'w-14 h-14',
      icon: 'w-6 h-6',
      ring: 'w-14 h-14 border-2',
    },
    lg: {
      wrapper: 'w-20 h-20',
      icon: 'w-8 h-8',
      ring: 'w-20 h-20 border-4',
    },
  };

  const s = sizeMap[size];

  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 ${
        fullScreen ? 'fixed inset-0 bg-white z-50' : ''
      }`}
    >
      {/* Animated Ring */}
      <div className={`relative ${s.wrapper}`}>
        <div
          className={`absolute inset-0 rounded-full border-t-transparent animate-spin ${s.ring} ${config.ring}`}
        />

        {/* Icon Bubble */}
        <div
          className={`absolute inset-1 flex items-center justify-center rounded-full ${config.bg} animate-pulse`}
        >
          <Icon className={`${config.color} ${s.icon}`} />
        </div>
      </div>

      {/* Text */}
      {text && (
        <p className="text-sm text-gray-500 tracking-wide animate-fade">
          {text}
        </p>
      )}
    </div>
  );
}
