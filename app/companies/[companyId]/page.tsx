"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { supabase } from "../../../lib/supabaseClient";
import Loader from "../../components/common/Loader";
import CandidateJobCard from "../../components/jobs/CandidateJobCard";
import Button from "../../components/ui/Button";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Image from "next/image";

dayjs.extend(relativeTime);

export default function CompanyDetailsPage() {
  const { companyId } = useParams();
  const router = useRouter();

  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ---------------- LOAD COMPANY + JOBS ---------------- */
  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const { data: companyData } = await supabase
        .from("companies")
        .select("*")
        .eq("id", companyId)
        .single();

      const { data: jobData } = await supabase
        .from("job_posting")
        .select(
          `
          id,
          title,
          description,
          location,
          employment_type,
          work_mode,
          experience_min,
          experience_max,
          salary_min,
          salary_max,
          salary_period,
          is_featured,
          created_at,
          company:companies (
            id,
            name,
            logo_url,
            location
          )
        `
        )
        .eq("company_id", companyId)
        .eq("status", "open")
        .order("created_at", { ascending: false });

      setCompany(companyData);
      setJobs(jobData || []);
      setLoading(false);
    };

    load();
  }, [companyId]);

  if (loading) {
    return <Loader fullScreen text="Loading company..." />;
  }

  if (!company) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Company not found
      </div>
    );
  }

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 md:px-4 py-4 space-y-4">
        {/* BACK */}
        <Button onClick={() => router.back()} variant="secondary">← Back</Button>

        {/* COMPANY HERO */}
        <section className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-5">
              {company.logo_url ? (
                <Image
                  src={company.logo_url}
                  alt={company.name}
                  width={80}
                  height={80}
                  unoptimized
                  className="h-20 w-20 rounded-2xl object-contain border bg-white"
                />
              ) : (
                <div className="h-20 w-20 rounded-2xl bg-gray-100 flex items-center justify-center text-2xl font-semibold text-gray-700">
                  {company.name[0]}
                </div>
              )}

              <div className="space-y-1">
                <h1 className="text-3xl font-semibold text-gray-900">
                  {company.name}
                </h1>

                <p className="text-sm text-gray-500">
                  {company.industry || "—"} • {company.company_size || "—"} •{" "}
                  {company.location || "—"}
                </p>
              </div>
            </div>

            {company.website && (
              <Button href={company.website} target="_blank" variant="outline">
                Visit Website
              </Button>
            )}
          </div>

          {/* META GRID */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
            <Info label="Industry" value={company.industry} />
            <Info label="Company Size" value={company.company_size} />
            <Info label="Location" value={company.location} />
            <Info label="Work Mode" value={company.work_mode} />
          </div>
        </section>

        {/* ABOUT */}
        <section className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            About {company.name}
          </h2>

          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
            {company.description || "No company description available."}
          </p>
        </section>

        {/* OPEN JOBS */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 mt-4">
              Open roles at {company.name}
            </h2>

            <span className="text-sm text-gray-500">
              {jobs.length} open position{jobs.length !== 1 && "s"}
            </span>
          </div>

          {jobs.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-sm p-6 text-sm text-gray-500">
              No open roles at the moment.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {jobs.map((job) => (
                <CandidateJobCard
                  key={job.id}
                  job={job}
                  company={company}
                  viewOnly
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------------- SMALL COMPONENTS ---------------- */

const Info = ({ label, value }) => (
  <div className="rounded-sm bg-gray-50 border border-gray-200 p-4">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="text-sm font-semibold text-gray-900 mt-1">
      {value || "—"}
    </p>
  </div>
);
