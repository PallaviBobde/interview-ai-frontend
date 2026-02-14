"use client";

import { XMarkIcon, CheckIcon, ClipboardIcon } from "@heroicons/react/24/outline";
import { useState } from "react";

export default function ShareInterviewModal({ interviewId, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!interviewId) return null;

  const interviewUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/interviews/${interviewId}`
      : "";

  const copyLink = async () => {
    await navigator.clipboard.writeText(interviewUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-5 relative">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Share Interview Link
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          Share this link with candidates to start the AI interview.
        </p>

        {/* Link box */}
        <div className="flex items-center gap-2 bg-gray-50 border rounded-lg px-3 py-2 mb-4">
          <input
            value={interviewUrl}
            readOnly
            className="flex-1 bg-transparent text-sm text-gray-700 outline-none truncate"
          />

          <button
            onClick={copyLink}
            className="flex items-center gap-1.5 text-sm font-medium text-[#39b7fb]"
          >
            {copied ? (
              <>
                <CheckIcon className="w-4 h-4 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <ClipboardIcon className="w-4 h-4" />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
