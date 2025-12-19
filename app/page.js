'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BriefcaseIcon,
  AcademicCapIcon,
  AdjustmentsHorizontalIcon,
  SparklesIcon,
  MicrophoneIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';

export default function Home() {
  const router = useRouter();

  const [form, setForm] = useState({
    role: 'Frontend Developer',
    level: 'Mid',
    tone: 'Strict',
    mode: 'Mock',
    focusAreas: 'React, Hooks, Performance',
  });

  const start = () => {
    sessionStorage.setItem('interview_config', JSON.stringify(form));
    router.push('/interview');
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-white">
            AI Interview Prep
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Practice real interview questions with an AI voice interviewer
          </p>
        </div>

        <div className="space-y-5">
          {/* Role */}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-300">
              Target Role
            </label>
            <div className="relative">
              <input
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                placeholder="e.g. Frontend Developer"
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
              />
            </div>
          </div>

          {/* Level */}
          <div>
  <label className="mb-1 block text-sm font-medium text-slate-300">
    Experience Level
  </label>

  <div className="relative">
    <select
      className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-4 pr-10 py-2.5 text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
      value={form.level}
      onChange={(e) =>
        setForm({ ...form, level: e.target.value })
      }
    >
      <option>Beginner</option>
      <option>Mid</option>
      <option>Senior</option>
    </select>

    <ChevronDownIcon
      className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
    />
  </div>
</div>

          {/* Tone */}
          <div>
  <label className="mb-1 block text-sm font-medium text-slate-300">
    Interview Tone
  </label>

  <div className="relative">
    <select
      className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-800 px-4 pr-10 py-2.5 text-white outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
      value={form.tone}
      onChange={(e) =>
        setForm({ ...form, tone: e.target.value })
      }
    >
      <option>Friendly</option>
      <option>Neutral</option>
      <option>Strict</option>
    </select>

    <ChevronDownIcon
      className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
    />
  </div>
</div>


          {/* Focus Areas */}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-300">
              Focus Areas
            </label>
            <div className="relative">
              <input
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                placeholder="React, Hooks, Performance"
                value={form.focusAreas}
                onChange={(e) =>
                  setForm({ ...form, focusAreas: e.target.value })
                }
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Comma separated topics you want to focus on
            </p>
          </div>

          {/* CTA */}
          <button
            onClick={start}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.98]"
          >
            <MicrophoneIcon className="h-5 w-5" />
            Start Interview
          </button>
        </div>
      </div>
    </main>
  );
}
