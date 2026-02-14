"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import { interviewApi } from "../../../../../../lib/api";
import { useAuth } from "../../../../../../providers/AuthProvider";

import {
  ClockIcon,
  AcademicCapIcon,
  SparklesIcon,
  QuestionMarkCircleIcon,
  MicrophoneIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

export default function StartInterview() {
  const { applicationId } = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const [jobInterview, setJobInterview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("job_application")
        .select("job_posting_id")
        .eq("id", applicationId)
        .single();

      const res = await supabase
        .from("job_interview")
        .select("*")
        .eq("job_posting_id", data.job_posting_id)
        .single();

      setJobInterview(res.data);
      setLoading(false);
    };

    load();
  }, [applicationId]);

  const startInterview = async () => {
    const res = await interviewApi.startAttempt({
      job_interview_id: jobInterview.id,
      candidate_id: user.id,
      job_application_id: applicationId,
    });

    router.push(`/interviews/${jobInterview.id}?applicationId=${applicationId}`);
  };

  if (loading)
    return <p className="text-gray-500 p-8">Loading interview…</p>;

  if (!jobInterview)
    return (
      <div className="max-w-xl mx-auto bg-white p-8 rounded-sm border text-center text-gray-500">
        No interview assigned for this job yet.
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white border rounded-sm shadow-sm overflow-hidden">
        {/* Header */}
        <div className="border-b p-8">
          <h1 className="text-2xl font-bold text-gray-900">
            AI Interview
          </h1>
          <p className="text-gray-500 mt-1">
            {jobInterview.title}
          </p>
        </div>

        {/* Body */}
        <div className="p-8 space-y-4">
          {/* Info grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            <Info
              icon={AcademicCapIcon}
              label="Difficulty"
              value={jobInterview.difficulty_level}
            />

            <Info
              icon={SparklesIcon}
              label="Interview Type"
              value={jobInterview.interview_type}
            />

            <Info
              icon={QuestionMarkCircleIcon}
              label="Questions"
              value={`${jobInterview.total_questions}`}
            />

            <Info
              icon={ClockIcon}
              label="Time Limit"
              value={`${jobInterview.time_limit_min} minutes`}
            />
          </div>

          {/* Instructions */}
          {jobInterview.instructions && (
            <div className="bg-gray-50 border rounded-sm p-6 flex gap-4">
              <InformationCircleIcon className="w-6 h-6 text-blue-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">
                  Recruiter Instructions
                </h3>
                <p className="text-gray-700 whitespace-pre-line">
                  {jobInterview.instructions}
                </p>
              </div>
            </div>
          )}

          {/* CTA */}
          <div className="flex justify-between items-center pt-6 border-t">
            <p className="text-gray-500 text-sm max-w-md">
              You’ll speak with an AI interviewer. Make sure your microphone is
              working and you’re in a quiet environment.
            </p>

            <button
              onClick={startInterview}
              className="flex items-center gap-2 px-7 py-3 bg-blue-600 text-white rounded-sm font-semibold hover:bg-blue-700 shadow-sm"
            >
              <MicrophoneIcon className="w-5 h-5" />
              Start Interview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-4 bg-gray-50 p-5 rounded-sm border">
      <Icon className="w-6 h-6 text-gray-600" />
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="font-semibold text-gray-900 capitalize">
          {value}
        </p>
      </div>
    </div>
  );
}
