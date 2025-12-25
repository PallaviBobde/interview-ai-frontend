'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/providers/AuthProvider';
import Loader from '@/app/components/common/Loader';
// import Loader from '@/components/common/Loader';

/* ============================
   PAGE
============================ */
export default function CandidateApplicationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [applications, setApplications] = useState([]);
  const [fetching, setFetching] = useState(true);

  /* ============================
     AUTH GUARD
  ============================ */
  useEffect(() => {
    if (!loading && !user) {
      router.replace(
        '/auth/login?role=candidate&redirect=/candidate/applications'
      );
    }
  }, [user, loading, router]);

  /* ============================
     FETCH APPLICATIONS
  ============================ */
  useEffect(() => {
    if (!user) return;

    const fetchApplications = async () => {
      setFetching(true);

      const { data, error } = await supabase
        .from('job_application')
        .select(`
          id,
          application_status,
          applied_at,
          job_posting (
            id,
            title,
            location,
            employment_type
          )
        `)
        .eq('candidate_id', user.id)
        .order('applied_at', { ascending: false });

      if (!error) {
        setApplications(data || []);
      }

      setFetching(false);
    };

    fetchApplications();
  }, [user]);

  /* ============================
     LOADING
  ============================ */
  if (loading || fetching) {
    return (
      <Loader
        fullScreen
        role="candidate"
        text="Loading your applications..."
      />
    );
  }

  /* ============================
     EMPTY
  ============================ */
  if (applications.length === 0) {
    return (
      <EmptyState />
    );
  }

  /* ============================
     UI
  ============================ */
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">

        {/* HEADER */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            My Applications
          </h1>
          <p className="text-gray-600 mt-1">
            Jobs you’ve applied to
          </p>
        </div>

        {/* TABLE */}
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100 text-sm text-gray-700">
              <tr>
                <th className="px-6 py-3 text-left">Job</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Applied On</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4">
                    <Link
                      href={`/jobs/${app.job_posting.id}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {app.job_posting.title}
                    </Link>
                  </td>

                  <td className="px-6 py-4 text-gray-700">
                    {app.job_posting.location || 'Remote'}
                  </td>

                  <td className="px-6 py-4 text-gray-700 capitalize">
                    {app.job_posting.employment_type?.replace('_', ' ')}
                  </td>

                  <td className="px-6 py-4">
                    <StatusBadge status={app.application_status} />
                  </td>

                  <td className="px-6 py-4 text-right text-gray-600 text-sm">
                    {new Date(app.applied_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================
   STATUS BADGE
============================ */
function StatusBadge({ status }) {
  const styles = {
    applied: 'bg-blue-100 text-blue-700',
    shortlisted: 'bg-yellow-100 text-yellow-700',
    rejected: 'bg-red-100 text-red-700',
    hired: 'bg-green-100 text-green-700',
  };

  return (
    <span
      className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
        styles[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {status}
    </span>
  );
}

/* ============================
   EMPTY STATE
============================ */
function EmptyState() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          No applications yet
        </h2>
        <p className="text-gray-500">
          Start applying to jobs to see them here.
        </p>
        <Link
          href="/jobs"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Browse Jobs
        </Link>
      </div>
    </div>
  );
}
