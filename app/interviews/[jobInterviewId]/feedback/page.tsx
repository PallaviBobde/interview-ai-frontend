"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import Loader from "../../../components/common/Loader";
import Button from "../../../components/ui/Button";
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

export default function FeedbackPage() {
  const { jobInterviewId } = useParams();
  const { user } = useAuth();

  const [evaluation, setEvaluation] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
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

      const { data } = await supabase
        .from("interview_evaluation")
        .select("*")
        .eq("interview_attempt_id", attempt.id)
        .single();

      setEvaluation(data);
      setLoading(false);
    };

    load();
  }, [user, jobInterviewId]);

  if (loading) {
    return <Loader fullScreen text="Preparing your interview feedback…" />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* PAGE TITLE */}
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Your Interview Feedback
          </h1>
          <p className="text-sm text-gray-500">
            Review your performance and key takeaways
          </p>
        </div>

        {/* JOB HEADER */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">
            {job?.title}
          </h2>

          {job && (
            <div className="flex flex-wrap gap-2">
              {job.difficulty_level && (
                <Badge label={`Difficulty · ${job.difficulty_level}`} />
              )}
              {job.interview_type && (
                <Badge label={`${job.interview_type} interview`} />
              )}
              {job.time_limit_min && (
                <Badge label={`${job.time_limit_min} minutes`} />
              )}
            </div>
          )}
        </div>

        {/* CONTENT */}
        {!evaluation ? (
          <EmptyState text="Your feedback is being generated. Please check back shortly." />
        ) : (
          <div className="space-y-4">

            {/* PERFORMANCE SUMMARY */}
            <PerformanceSummary score={evaluation.score} />

            {/* STRENGTHS */}
            <FeedbackCard
              title="What you did well"
              description="Areas where you showed confidence and clarity."
              tone="positive"
              text={evaluation.strengths}
            />

            {/* IMPROVEMENTS */}
            <FeedbackCard
              title="What you can improve"
              description="Focus on these to strengthen future interviews."
              tone="neutral"
              text={evaluation.weaknesses}
            />

            {/* OVERALL TAKEAWAY */}
            <FeedbackCard
              title="Overall takeaway"
              description="A concise summary of your interview performance."
              tone="summary"
              text={evaluation.final_summary}
            />
          </div>
        )}

        {/* CTA */}
        <div className="pt-6 flex flex-col sm:flex-row justify-center gap-3">
          <Button href="/dashboard/candidate/interviews" variant="outline" leftIcon={<ArrowLeftIcon className="w-4 h-4"/>}>
            Back to interviews
          </Button>
          <Button href="/dashboard/candidate/jobs" rightIcon={<ArrowRightIcon  className="w-4 h-4"/>}>
            Explore more jobs
          </Button>
        </div>
      </div>
    </div>
  );
}

const Badge = ({ label }) => (
  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
    {label}
  </span>
);

const EmptyState = ({ text }) => (
  <div className="bg-white border border-gray-100 rounded-xl p-10 text-center">
    <p className="text-sm text-gray-600">{text}</p>
  </div>
);

const PerformanceSummary = ({ score }: { score: number }) => {
  const band =
    score >= 8
      ? {
          title: "Strong performance",
          message:
            "You handled the interview confidently and demonstrated strong skills.",
          className: "bg-green-50 border-green-200 text-green-700",
        }
      : score >= 5
      ? {
          title: "Good progress",
          message:
            "You showed solid understanding. A few improvements can help you stand out.",
          className: "bg-yellow-50 border-yellow-200 text-yellow-700",
        }
      : {
          title: "Growing stage",
          message:
            "This interview highlighted learning opportunities — a normal part of growth.",
          className: "bg-gray-50 border-gray-200 text-gray-700",
        };

  return (
    <div className={`border rounded-xl p-5 ${band.className}`}>
      <h3 className="font-semibold mb-1">{band.title}</h3>
      <p className="text-sm">{band.message}</p>
    </div>
  );
};

const FeedbackCard = ({ title, description, text, tone }) => {
  const styles = {
    positive: "bg-green-50 border-green-200",
    neutral: "bg-yellow-50 border-yellow-200",
    summary: "bg-gray-50 border-gray-200",
  };

  return (
    <div className={`border rounded-xl p-5 ${styles[tone]}`}>
      <h3 className="font-semibold text-gray-900">{title}</h3>
      <p className="text-xs text-gray-600 mt-1 mb-3">
        {description}
      </p>
      <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
        {text || "—"}
      </p>
    </div>
  );
};
