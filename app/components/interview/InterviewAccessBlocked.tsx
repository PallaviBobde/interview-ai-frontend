"use client";

import { JSX } from "react";
import {
  ExclamationTriangleIcon,
  LockClosedIcon,
  ArrowLeftIcon,
} from "@heroicons/react/24/outline";
import Button from "../../components/ui/Button";

type AccessBlockReason =
  | "not_shortlisted"
  | "invalid"
  | "forbidden_role";

interface InterviewAccessBlockedProps {
  reason: AccessBlockReason;
  customMessage?: string;
}

export default function InterviewAccessBlocked({
  reason,
  customMessage,
}: InterviewAccessBlockedProps): JSX.Element {
  const getConfig = () => {
    switch (reason) {
      case "not_shortlisted":
        return {
          icon: <LockClosedIcon className="h-8 w-8 text-amber-600" />,
          title: "Interview Locked",
          message:
            customMessage ||
            "You have not been shortlisted for this position yet. Once shortlisted, you'll be able to access the interview here.",
          color: "amber",
        };

      case "forbidden_role":
        return {
          icon: <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />,
          title: "Access Restricted",
          message:
            customMessage ||
            "This interview is only accessible to candidates.",
          color: "red",
        };

      case "invalid":
      default:
        return {
          icon: <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />,
          title: "Interview Unavailable",
          message:
            customMessage ||
            "This interview link is invalid or no longer available.",
          color: "red",
        };
    }
  };

  const { icon, title, message } = getConfig();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100/50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center space-y-6">

        <div className="mx-auto h-16 w-16 rounded-full bg-gray-50 flex items-center justify-center">
          {icon}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            {title}
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            {message}
          </p>
        </div>

        <Button
          variant="secondary"
          className="w-full"
          leftIcon={<ArrowLeftIcon className="w-4 h-4" />}
          onClick={() =>
            (window.location.href = "/dashboard/candidate/interviews")
          }
        >
          Back to Interviews
        </Button>

        <p className="text-[11px] text-gray-300 pt-4 border-t border-gray-100">
          Powered by TalenHire AI
        </p>
      </div>
    </div>
  );
}
