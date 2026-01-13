"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../../../lib/supabaseClient";
import { useAuth } from "../../../../../../providers/AuthProvider";
import Loader from "../../../../../components/common/Loader";
import Button from "../../../../../components/ui/Button";

export default function FeedbackPage() {
  const { jobInterviewId } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const loadFeedback = async () => {
      setLoading(true);

      const { data: jobData } = await supabase
        .from("job_interview")
        .select("title, difficulty_level, interview_type, time_limit_min")
        .eq("id", Number(jobInterviewId))
        .single();

      setJob(jobData);

      const { data: attempt } = await supabase
        .from("interview_attempt")
        .select("id")
        .eq("candidate_id", user.id)
        .eq("job_interview_id", Number(jobInterviewId))
        .single();

      if (!attempt) {
        setLoading(false);
        return;
      }

      const { data: evaluation } = await supabase
        .from("interview_evaluation")
        .select("*")
        .eq("interview_attempt_id", attempt.id)
        .single();

      setData(evaluation);
      setLoading(false);
    };

    loadFeedback();
  }, [user, jobInterviewId]);

  if (loading || !data) {
    return (
      <Loader
        fullScreen
        role="candidate"
        text="Preparing your interview feedback..."
      />
    );
  }

  const performance =
    data.score >= 8
      ? {
          label: "Strong performance",
          tone: "You handled the interview confidently and showed strong potential.",
          color: "bg-green-50 text-green-700",
        }
      : data.score >= 5
      ? {
          label: "Good progress",
          tone: "You did well overall — a few focused improvements can help you stand out.",
          color: "bg-yellow-50 text-yellow-700",
        }
      : {
          label: "Developing",
          tone: "This interview highlighted areas to work on — a normal part of growth.",
          color: "bg-gray-50 text-gray-700",
        };

  return (
    <>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="w-full max-w-3xl bg-white rounded-lg border p-8">
          {/* Job Context */}
          {job && (
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 capitalize">
                {job.title}
              </h2>

              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {job.difficulty_level && (
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
                    Difficulty:{" "}
                    <span className="font-medium capitalize">
                      {job.difficulty_level}
                    </span>
                  </span>
                )}

                {job.interview_type && (
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 capitalize">
                    {job.interview_type} interview
                  </span>
                )}

                {job.time_limit_min && (
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
                    {job.time_limit_min} min
                  </span>
                )}
              </div>
            </div>
          )}

          <hr className="mb-6" />

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-md font-bold text-gray-900">
              Interview feedback
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              This feedback is designed to help you learn and improve for future
              interviews.
            </p>
          </div>

          {/* Performance */}
          <div className="mb-6 gap-4">
            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${performance.color}`}
              >
                {performance.label}
              </span>
            </div>

            <p className="text-sm italic text-gray-400">{performance.tone}</p>
          </div>

          <hr className="my-6" />

          {/* Strengths */}
          <div className="mb-6 flex gap-3">
            <div>
              <h2 className="font-semibold text-gray-900 mb-1">
                What you did well
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {data.strengths || "No specific strengths were highlighted."}
              </p>
            </div>
          </div>

          {/* Improvements */}
          <div className="mb-6 flex gap-3">
            <div>
              <h2 className="font-semibold text-gray-900 mb-1">
                Areas to improve
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {data.weaknesses || "No major improvement areas were noted."}
              </p>
            </div>
          </div>

          {/* Summary */}
          <div className="flex gap-3">
            <div>
              <h2 className="font-semibold text-gray-900 mb-1">
                Overall summary
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {data.final_summary}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-xs text-gray-500">
            Every interview is a step forward. Use this feedback to keep
            improving.
          </div>
        </div>
      </div>
      <div className="my-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Button href={'/dashboard/candidate/interviews'} variant="outline">Back to my interviews</Button>
        <Button href={'/dashboard/candidate/jobs'}>Explore more jobs</Button>
      </div>
    </>
  );
}
