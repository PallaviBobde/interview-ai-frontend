"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { supabase } from "../../../lib/supabaseClient";
import { useAuth } from "../../../providers/AuthProvider";
import Loader from "../../components/common/Loader";
import Button from "../../components/ui/Button";
import JobDetailsModal from "../../components/jobs/JobDetailsModal";

dayjs.extend(relativeTime);

export default function JobDetailPage() {
  const { jobId } = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  const [role, setRole] = useState("public"); // public | candidate | recruiter
  const [isOwner, setIsOwner] = useState(false);
  const effectiveRole = !user || !job ? "public" : role;
  const effectiveIsOwner = !user || !job ? false : isOwner;

  const [applied, setApplied] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const [applying, setApplying] = useState(false);
  const effectiveApplied = effectiveRole === "candidate" ? applied : false;

  /* ---------------- LOAD JOB ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data } = await supabase
        .from("job_posting")
        .select(
          `
          *,
          company:companies (
            id,
            name,
            logo_url,
            location,
            description
          )
        `,
        )
        .eq("id", jobId)
        .single();

      setJob(data);
      setLoading(false);
    };

    load();
  }, [jobId]);

  /* ---------------- DETECT ROLE ---------------- */
  useEffect(() => {
    if (!user || !job) return;

    const detectRole = async () => {
      const { data: recruiter } = await supabase
        .from("recruiter_profile")
        .select("company_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (recruiter) {
        setRole("recruiter");
        setIsOwner(recruiter.company_id === job.company_id);
        return;
      }

      const { data: candidate } = await supabase
        .from("candidate_profile")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (candidate) {
        setRole("candidate");
      }
    };

    detectRole();
  }, [user, job]);

  /* ---------------- CHECK APPLIED ---------------- */
  useEffect(() => {
    if (effectiveRole !== "candidate" || !job) return;

    const check = async () => {
      const { data } = await supabase
        .from("job_application")
        .select("id")
        .eq("candidate_id", user.id)
        .eq("job_posting_id", job.id)
        .maybeSingle();

      setApplied(!!data);
    };

    check();
  }, [effectiveRole, job, user]);

  /* ---------------- APPLY ---------------- */
  const handleApply = async (answers = {}) => {
    if (!user) {
      router.push(`/auth/login?role=candidate&redirect=/jobs/${jobId}`);
      return;
    }

    setApplying(true);

    let screeningPayload = null;
    if (job.screening_questions?.length) {
      screeningPayload = job.screening_questions.map((q, i) => ({
        question: q.question,
        answer: answers[i] || "",
      }));
    }

    const { error } = await supabase.from("job_application").insert({
      candidate_id: user.id,
      job_posting_id: job.id,
      application_status: "applied",
      screening_answers: screeningPayload,
    });

    if (!error) {
      setApplied(true);
      setShowApply(false);
    }

    setApplying(false);
  };

  const formatSalaryLPA = (min, max, period, currency = "INR") => {
    if (!min || !max || currency !== "INR") return null;

    const annualMin = period === "monthly" ? min * 12 : min;
    const annualMax = period === "monthly" ? max * 12 : max;

    return `${(annualMin / 100000).toFixed(1)} – ${(annualMax / 100000).toFixed(
      1,
    )} LPA`;
  };

  /* ---------------- STATES ---------------- */
  if (loading) {
    return <Loader fullScreen text="Loading job..." />;
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Job not found
      </div>
    );
  }

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-4 md:px-4 py-4">
        {/* BACK */}
        <Button onClick={() => router.back()} variant="secondary">
          ← Back
        </Button>

        {/* HEADER */}
        <div className="mb-10">
          <h1 className="text-3xl font-semibold text-gray-900 capitalize mt-4">
            {job.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            <span className="font-medium text-gray-700">
              {job.company?.name}
            </span>
            <span>•</span>
            <span>{job.location || "Remote"}</span>
            <span>•</span>
            <span>{job.work_mode}</span>
            <span>•</span>
            <span>{job.employment_type}</span>
          </div>
        </div>

        {/* GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* LEFT */}
          <div className="lg:col-span-2 space-y-10">
            <section>
              <h2 className="text-lg font-semibold mb-2 text-gray-700">
                About this role
              </h2>
              <p className="text-sm text-gray-700 whitespace-pre-line">
                {job.description}
              </p>
            </section>
          </div>

          {/* RIGHT – CTA SIDEBAR */}
          <aside className="lg:sticky lg:top-24 h-fit border rounded-sm p-6 space-y-4">
            {/* CTA LOGIC */}
            {effectiveRole === "public" && (
              <Button
                className="w-full"
                onClick={() =>
                  router.push(
                    `/auth/login?role=candidate&redirect=/jobs/${job.id}`,
                  )
                }
              >
                Login to apply
              </Button>
            )}

            {effectiveRole === "candidate" && (
              <>
                {effectiveApplied ? (
                  <div className="text-center py-2 text-green-700 bg-green-100 rounded-sm">
                    Applied
                  </div>
                ) : (
                  <Button className="w-full" onClick={() => setShowApply(true)}>
                    Apply for this job
                  </Button>
                )}
              </>
            )}

            {effectiveRole === "recruiter" && effectiveIsOwner && (
              <>
                <Button
                  className="w-full"
                  href={`/dashboard/recruiter/jobs/${job.id}/applications`}
                >
                  View Applications
                </Button>

                {job.ai_interview_enabled && (
                  <Button
                    className="w-full"
                    variant="outline"
                    href={`/dashboard/recruiter/jobs/${job.id}/interview`}
                  >
                    AI Interview
                  </Button>
                )}
              </>
            )}

            {/* META */}
            <div className="pt-4 border-t border-gray-200 text-sm text-gray-600 space-y-2">
              <div>
                <strong>Experience:</strong> {job.experience_min} –{" "}
                {job.experience_max} yrs
              </div>
              <div>
                <strong>Salary:</strong>{" "}
                {job.salary_min && job.salary_max ? (
                  <>
                    {(
                      (job.salary_period === "monthly"
                        ? job.salary_min * 12
                        : job.salary_min) / 100000
                    ).toFixed(1)}
                    {" – "}
                    {(
                      (job.salary_period === "monthly"
                        ? job.salary_max * 12
                        : job.salary_max) / 100000
                    ).toFixed(1)}{" "}
                    LPA
                  </>
                ) : (
                  "—"
                )}
              </div>
              <div className="text-xs text-gray-400">
                Posted {dayjs(job.created_at).fromNow()}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* APPLY MODAL */}
      <JobDetailsModal
        open={showApply}
        job={job}
        onClose={() => setShowApply(false)}
        onApply={handleApply}
        isApplied={applied}
        applying={applying}
      />
    </div>
  );
}
