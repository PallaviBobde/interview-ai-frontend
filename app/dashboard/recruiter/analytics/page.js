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
   PAGE
====================================================== */

export default function RecruiterAnalyticsPage() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const funnelData = useMemo(
    () => [
      { stage: "Applications", value: applications.length },
      { stage: "Interviews Created", value: interviews.length },
      { stage: "Completed", value: completed },
      { stage: "Strong Hires", value: strongHires },
    ],
    [applications, interviews, attempts, completed, strongHires]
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

  if (loading) {
    return <p className="text-gray-600 p-6">Loading analytics…</p>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-6">
      {/* HEADER */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Hiring Analytics
            </h1>
            <p className="text-gray-600 mt-1">
              Performance insights across your hiring pipeline
            </p>
          </div>
          <div className="text-sm text-gray-500">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>
      </div>

      {/* KPI ROW */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-5">
          Performance Overview
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Metric
            title="Applications"
            value={applications.length}
            color="blue"
          />
          <Metric
            title="AI Interviews"
            value={interviews.length}
            color="purple"
          />
          <Metric title="Completed" value={completed} color="green" />
          <Metric title="Strong Hires" value={strongHires} color="indigo" />
        </div>
      </div>

      {/* CHART GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Funnel */}
        <div className="lg:col-span-2">
          <Card title="Hiring Funnel" subtitle="Candidate conversion flow">
            <ChartWrapper>
              <BarChart data={funnelData}>
                <XAxis dataKey="stage" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" />
              </BarChart>
            </ChartWrapper>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <Card title="Job Status" subtitle="Open vs Draft vs Closed">
            <ChartWrapper>
              <PieChart>
                <Pie
                  data={jobStatusData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  label
                >
                  {jobStatusData.map((_, i) => (
                    <Cell key={i} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ChartWrapper>
          </Card>

          <Card title="Interview Outcomes" subtitle="AI recommendations">
            <ChartWrapper>
              <PieChart>
                <Pie
                  data={interviewOutcomeData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  label
                >
                  {interviewOutcomeData.map((_, i) => (
                    <Cell key={i} />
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
   UI COMPONENTS (Dashboard Style)
====================================================== */

function Metric({ title, value, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    green: "bg-green-50 text-green-600 border-green-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
  };

  return (
    <div className={`bg-white border ${colors[color]} rounded-xl p-5`}>
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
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
