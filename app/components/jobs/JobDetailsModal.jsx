"use client";

import {
  MapPinIcon,
  BriefcaseIcon,
  ClockIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import Modal from "../common/Modal";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabaseClient"; // adjust path if needed

export default function JobDetailsModal({
  open,
  onClose,
  job,
  onApply,
  isApplied,
  applying,
}) {
  const [loadingDescription, setLoadingDescription] = useState(false);

  useEffect(() => {
    if (!job?.id) return;
    if (job?.description && job.description.length > 40) return;

    let cancelled = false;

    const loadDescription = async () => {
      setLoadingDescription(true);

      const { data } = await supabase
        .from("job_posting")
        .select("description")
        .eq("id", job.id)
        .single();

      setLoadingDescription(false);
    };

    loadDescription();

    return () => {
      cancelled = true;
    };
  }, [job?.id, job?.description]);

  if (!job) return null;

  return (
    <Modal open={open} onClose={onClose} title="">
      <div className="max-w-2xl">
        {/* HEADER */}
        <div className="border-b pb-5 mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{job.title}</h2>
          <p className="text-gray-600 mt-1">{job.location || "Remote"}</p>

          <div className="flex flex-wrap gap-4 mt-4">
            <Pill icon={<BriefcaseIcon className="w-4 h-4" />}>
              {job.employment_type?.replace("_", " ")}
            </Pill>
            <Pill icon={<MapPinIcon className="w-4 h-4" />}>
              {job.location || "Remote"}
            </Pill>
            <Pill icon={<ClockIcon className="w-4 h-4" />}>
              Posted {new Date(job.created_at).toLocaleDateString()}
            </Pill>
          </div>
        </div>

        {/* CONTENT */}
        <div className="space-y-8">
          <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">
              About this role
            </h3>
            <div className="text-gray-700 leading-relaxed whitespace-pre-line">
              {job.description}
            </div>

            <div className="text-gray-700 leading-relaxed whitespace-pre-line">
              {loadingDescription ? (
                <p className="text-gray-400 italic">Loading job description…</p>
              ) : fullDescription ? (
                fullDescription
              ) : (
                <p className="text-gray-400 italic">
                  No job description was provided for this role.
                </p>
              )}
            </div>
          </section>

          {/* Apply panel */}
          {onApply && (
            <div className="bg-gray-50 border rounded-xl p-5 flex items-center justify-between">
              <div>
                {isApplied ? (
                  <div className="flex items-center gap-2 text-green-600 font-medium">
                    <CheckCircleIcon className="w-5 h-5" />
                    You have already applied
                  </div>
                ) : (
                  <p className="text-gray-700">
                    Ready to apply for this position?
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100"
                >
                  Close
                </button>

                {!isApplied && (
                  <button
                    onClick={onApply}
                    disabled={applying}
                    className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                  >
                    {applying ? "Applying..." : "Apply Now"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

const Pill = ({ icon, children }) => (
  <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-sm">
    {icon}
    {children}
  </div>
);
