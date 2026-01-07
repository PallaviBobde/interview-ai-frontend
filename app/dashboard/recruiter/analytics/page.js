"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../../lib/supabaseClient";
import { useAuth } from "../../../../providers/AuthProvider";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

/* ======================================================
   CONSTANTS
====================================================== */

const JOB_STATUS_COLORS = {
  open: "#22c55e",
  draft: "#f59e0b",
  closed: "#ef4444",
};

const OUTCOME_COLORS = {
  "strong hire": "#16a34a",
  hire: "#2563eb",
  maybe: "#f59e0b",
  reject: "#dc2626",
};

/* ======================================================
   PAGE
====================================================== */

export default function RecruiterAnalyticsPage() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      setLoading(true);

      const { data: jobsData } = await supabase
        .from("job_posting")
        .select("id, status")
        .eq("recruiter_id", user.id);

      const jobIds = jobsData?.map((j) => j.id) || [];

      const { data: appsData } = jobIds.length
        ? await supabase
            .from("job_application")
            .select("id")
            .in("job_posting_id", jobIds)
        : { data: [] };

      const { data: interviewData } = await supabase
        .from("job_interview")
        .select("id")
        .eq("recruiter_id", user.id);

      const interviewIds = interviewData?.map((i) => i.id) || [];

      const { data: attemptsData } = interviewIds.length
        ? await supabase
            .from("interview_attempt")
            .select("id, status, recommendation")
            .in("job_interview_id", interviewIds)
        : { data: [] };

      setJobs(jobsData || []);
      setApplications(appsData || []);
      setInterviews(interviewData || []);
      setAttempts(attemptsData || []);
      setLoading(false);
    };

    load();
  }, [user]);

  /* ---------------- Derived Data ---------------- */

  const completed = attempts.filter((a) => a.status === "completed").length;
  const strongHires = attempts.filter(
    (a) => a.recommendation === "hire" || a.recommendation === "strong_hire"
  ).length;

  const completionRate = applications.length
    ? Math.round((completed / applications.length) * 100)
    : 0;

  const funnelData = useMemo(
    () => [
      { stage: "Applications", value: applications.length },
      { stage: "Interviews Created", value: interviews.length },
      { stage: "Completed", value: completed },
      { stage: "Strong Hires", value: strongHires },
    ],
    [applications, interviews, completed, strongHires]
  );

  const jobStatusData = useMemo(() => {
    const map = { open: 0, draft: 0, closed: 0 };
    jobs.forEach((j) => map[j.status]++);
    return Object.keys(map).map((k) => ({ name: k, value: map[k] }));
  }, [jobs]);

  const interviewOutcomeData = useMemo(() => {
    const map = { strong_hire: 0, hire: 0, maybe: 0, reject: 0 };
    attempts.forEach((a) => {
      if (a.recommendation) map[a.recommendation]++;
    });
    return Object.keys(map).map((k) => ({
      name: k.replace("_", " "),
      value: map[k],
    }));
  }, [attempts]);

  /* ---------------- Loading ---------------- */

  if (loading) {
    return <AnalyticsSkeleton />;
  }

  if (!applications.length && !interviews.length) {
    return (
      <EmptyState />
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Hiring Analytics
          </h1>
          <p className="text-gray-600 mt-1">
            Insights across your hiring pipeline
          </p>
        </div>

        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-500"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="all">All time</option>
        </select>
      </div>

      {/* KPI */}
      <SectionHeader title="Performance Overview" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric title="Applications" value={applications.length} />
        <Metric title="AI Interviews" value={interviews.length} />
        <Metric title="Completed" value={completed} />
        <Metric title="Strong Hires" value={strongHires} />
      </div>

      {/* INSIGHT */}
      <Card>
        <p className="text-sm text-gray-500">Key Insight</p>
        <p className="text-lg font-semibold text-gray-900 mt-2">
          {completionRate}% of applicants complete AI interviews
        </p>
      </Card>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="Hiring Funnel" subtitle="Candidate conversion flow">
            <ChartWrapper>
              <BarChart data={funnelData}>
                <XAxis dataKey="stage" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#2563eb" />
              </BarChart>
            </ChartWrapper>
            <p className="text-sm text-gray-500 mt-4">
              Completion Rate:{" "}
              <span className="font-semibold text-gray-900">
                {completionRate}%
              </span>
            </p>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Job Status">
            <ChartWrapper>
              <PieChart>
                <Pie data={jobStatusData} dataKey="value" outerRadius={90} label>
                  {jobStatusData.map((item, i) => (
                    <Cell
                      key={i}
                      fill={JOB_STATUS_COLORS[item.name]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ChartWrapper>
          </Card>

          <Card title="Interview Outcomes">
            <ChartWrapper>
              <PieChart>
                <Pie
                  data={interviewOutcomeData}
                  dataKey="value"
                  outerRadius={90}
                  label
                >
                  {interviewOutcomeData.map((item, i) => (
                    <Cell
                      key={i}
                      fill={OUTCOME_COLORS[item.name]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ChartWrapper>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ======================================================
   UI COMPONENTS
====================================================== */

function SectionHeader({ title }) {
  return (
    <h2 className="text-lg font-semibold text-gray-900">
      {title}
    </h2>
  );
}

function Metric({ title, value }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-all">
      <div className="flex justify-between items-center">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500">
          •
        </div>
      </div>
      <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {(title || subtitle) && (
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
}

function ChartWrapper({ children }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="p-6 animate-pulse space-y-8">
      <div className="h-8 w-1/3 bg-gray-200 rounded" />
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-gray-200 rounded-xl" />
        ))}
      </div>
      <div className="h-72 bg-gray-200 rounded-xl" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-24 text-gray-500">
      <p className="font-semibold text-gray-900">
        No analytics data yet
      </p>
      <p className="text-sm mt-1">
        Publish jobs and start interviews to see insights
      </p>
    </div>
  );
}
