'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function JobDetails({ params }) {
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    api(`/applications?jobId=${params.id}`).then(setApplications);
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">Applications</h1>

      <ul className="mt-4 space-y-3">
        {applications.map((app) => (
          <li key={app.id} className="border p-4">
            <p>Status: {app.status}</p>

            <a
              href={`/dashboard/recruiter/applications/${app.id}`}
              className="underline text-sm"
            >
              View Candidate
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
