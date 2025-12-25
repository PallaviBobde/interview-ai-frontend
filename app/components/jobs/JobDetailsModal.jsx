"use client";

// import Modal from '@/components/common/Modal';
import {
  MapPinIcon,
  BriefcaseIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import Modal from "../common/Modal";

export default function JobDetailsModal({
  open,
  onClose,
  job,
  onApply,
  isApplied,
  applying,
}) {
  if (!job) return null;

  return (
    <Modal open={open} onClose={onClose} title="Job Details">
      <div className="space-y-6">
        {/* Title */}
        <div>
          <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
          <p className="text-sm text-gray-600 mt-1">
            {job.location || "Remote"}
          </p>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-4 text-sm text-gray-700">
          <Meta
            icon={BriefcaseIcon}
            label={job.employment_type?.replace("_", " ")}
          />
          <Meta
            icon={ClockIcon}
            label={`Posted ${new Date(job.created_at).toLocaleDateString()}`}
          />
          <Meta icon={MapPinIcon} label={job.location || "Remote"} />
        </div>

        {/* Description */}
        <div>
          <h4 className="font-semibold text-gray-800 mb-2">Job Description</h4>
          <p className="text-gray-700 whitespace-pre-line">{job.description}</p>
        </div>

        {/* Actions */}
        {onApply && (
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Close
            </button>
            {isApplied ? (
              <span className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg">
                Applied
              </span>
            ) : (
              <button
                onClick={onApply}
                disabled={applying}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {applying ? "Applying..." : "Apply Now"}
              </button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ---------- Meta Item ---------- */
function Meta({ icon: Icon, label }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-gray-500" />
      <span>{label}</span>
    </div>
  );
}
