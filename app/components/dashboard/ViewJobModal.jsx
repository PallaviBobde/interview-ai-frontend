'use client';

import { useEffect, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

export default function ViewJobModal({ job, onClose }) {
  const modalRef = useRef(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => (document.body.style.overflow = "auto");
  }, []);

  if (!job) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
      <div
        ref={modalRef}
        className="bg-white w-full max-w-2xl rounded-2xl shadow-xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Job Details
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100"
          >
            <XMarkIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto text-gray-700">
          <ReadOnlyField label="Job Title">
            {job.title || "—"}
          </ReadOnlyField>

          <div className="grid grid-cols-2 gap-4">
            <ReadOnlyField label="Location">
              {job.location || "—"}
            </ReadOnlyField>

            <ReadOnlyField label="Employment Type">
              {formatEmploymentType(job.employment_type)}
            </ReadOnlyField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <ReadOnlyField label="Status">
              <StatusBadge status={job.status} />
            </ReadOnlyField>

            <ReadOnlyField label="Created At">
              {job.created_at
                ? new Date(job.created_at).toLocaleDateString()
                : "—"}
            </ReadOnlyField>
          </div>

          <ReadOnlyField label="Job Description">
            {job.description ? (
              <p className="whitespace-pre-line leading-relaxed">
                {job.description}
              </p>
            ) : (
              <span className="italic text-gray-400">
                No description provided
              </span>
            )}
          </ReadOnlyField>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-white">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

const ReadOnlyField = ({ label, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-500 mb-1">
      {label}
    </label>
    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-gray-800 text-sm">
      {children}
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const styles = {
    open: "bg-green-100 text-green-700",
    draft: "bg-gray-100 text-gray-700",
    closed: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] || styles.draft
      }`}
    >
      {status?.toUpperCase()}
    </span>
  );
};

const formatEmploymentType = (type = "") =>
  type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase());
