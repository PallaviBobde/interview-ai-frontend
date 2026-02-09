"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

type FeatureCardProps = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  highlighted?: boolean;
};

type StepCardProps = {
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive?: boolean;
  isCompleted?: boolean;
};

type StatCardProps = {
  value: string;
  label: string;
  description: string;
};

type UseCaseCardProps = {
  title: string;
  desc: string;
  index: number;
};

type SecurityCardProps = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
};

type FAQItemProps = {
  q: string;
  a: string;
};

export function FeatureCard({
  icon: Icon,
  title,
  description,
  highlighted = false,
}: FeatureCardProps) {
  return (
    <div
      className={`group relative p-8 rounded-2xl bg-white transition-all duration-300
      ${
        highlighted
          ? "shadow-xl border border-[#39b7fb]/40 scale-[1.02]"
          : "shadow-sm hover:shadow-lg"
      }`}
    >
      <div
        className={`inline-flex h-14 w-14 items-center justify-center rounded-xl mb-6
        ${
          highlighted
            ? "bg-[#39b7fb] text-white"
            : "bg-[#b9e5ff]/60 text-[#39b7fb]"
        }`}
      >
        <Icon className="h-7 w-7" />
      </div>

      <h3 className="text-xl font-semibold mb-3 text-gray-900">{title}</h3>
      <p className="text-gray-600 leading-relaxed">{description}</p>

      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#39b7fb]/80 scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-b-2xl" />
    </div>
  );
}

export function StepCard({
  number,
  title,
  description,
  icon: Icon,
  isActive = false,
  isCompleted = false,
}: StepCardProps) {
  return (
    <div className="relative flex flex-col items-center text-center">
      <div
        className={`relative z-10 flex items-center justify-center h-14 w-14 rounded-full mb-6
        ${
          isCompleted
            ? "bg-[#39b7fb] text-white"
            : isActive
              ? "bg-white border-2 border-[#39b7fb] text-[#39b7fb]"
              : "bg-white border border-gray-300 text-gray-400"
        }`}
      >
        <span className="font-bold">{number}</span>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
        <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] mx-auto mb-6">
          <Icon className="h-6 w-6" />
        </div>

        <h3 className="text-xl font-semibold mb-3 text-gray-900">{title}</h3>
        <p className="text-gray-600 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

export function StatCard({ value, label, description }: StatCardProps) {
  return (
    <div className="relative bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 text-center">
      <div className="absolute inset-x-0 top-0 h-1 bg-[#39b7fb] rounded-t-2xl" />

      <div className="text-5xl font-bold text-[#39b7fb] mb-4">{value}</div>

      <h3 className="text-lg font-semibold text-gray-900 mb-2">{label}</h3>

      <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
    </div>
  );
}

export function UseCaseCard({ title, desc, index }: UseCaseCardProps) {
  return (
    <div className="group relative bg-white p-6 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
      <div className="absolute inset-x-0 top-0 h-1 bg-[#39b7fb] scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-t-2xl" />

      <div className="inline-flex items-center justify-center mb-4 h-10 w-10 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] font-semibold">
        {index + 1}
      </div>

      <h3 className="text-xl font-semibold mb-2 text-gray-900">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

export function SecurityCard({ icon: Icon, title }: SecurityCardProps) {
  return (
    <div className="group relative bg-white p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300">
      <div className="flex items-center justify-center h-14 w-14 rounded-xl bg-[#b9e5ff]/60 text-[#39b7fb] mb-6">
        <Icon className="h-7 w-7" />
      </div>

      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>

      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#39b7fb]/80 scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-b-2xl" />
    </div>
  );
}

export function FAQItem({ q, a }: FAQItemProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <h4 className="font-semibold text-lg text-gray-900">{q}</h4>

        <ChevronDownIcon
          className={`h-5 w-5 text-[#39b7fb] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="px-6 pb-6 text-gray-600 leading-relaxed">{a}</div>
      )}
    </div>
  );
}
