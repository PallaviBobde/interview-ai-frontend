"use client";

import { JSX } from "react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import Button from "../../components/ui/Button";

export const StageWrapper = ({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={`absolute inset-0 transition-all duration-500 ease-out ${
      active
        ? "opacity-100 translate-y-0"
        : "opacity-0 translate-y-6 pointer-events-none"
    }`}
  >
    {children}
  </div>
);

export const DesktopOnlyGate = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-xl shadow-sm p-6 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-full bg-red-50 flex items-center justify-center">
          <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
        </div>

        <h2 className="text-lg font-semibold text-gray-900">
          Desktop Required
        </h2>

        <p className="text-sm text-gray-600 leading-relaxed">
          This interview must be taken on a desktop or laptop computer to ensure
          fairness and proper monitoring.
        </p>

        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-xs text-gray-500">
          Please open this interview link on a desktop browser (Chrome or Edge
          recommended).
        </div>

        <Button
          variant="secondary"
          className="w-full"
          onClick={() => window.history.back()}
        >
          Go Back
        </Button>

        <p className="text-[10px] text-gray-400">
          Mobile and tablet devices are not supported
        </p>
      </div>
    </div>
  );
};

interface AIAvatarProps {
  speaking: boolean;
}

export const AIAvatar = ({ speaking }: AIAvatarProps): JSX.Element => (
  <div className="relative flex items-center justify-center">
    {speaking && (
      <>
        <span className="absolute inline-flex h-full w-full rounded-full bg-[#39b7fb]/30 animate-ping" />
        <span className="absolute inline-flex h-full w-full rounded-full bg-[#39b7fb]/20 animate-ping delay-150" />
      </>
    )}
    <div className="h-16 w-16 rounded-full bg-[#39b7fb]/10 flex items-center justify-center border border-[#39b7fb]/20">
      <div className="h-10 w-10 rounded-full bg-[#39b7fb] flex items-center justify-center text-white font-semibold">
        AI
      </div>
    </div>
  </div>
);
