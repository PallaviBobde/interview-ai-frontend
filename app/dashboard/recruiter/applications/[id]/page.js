'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ApplicationReview({ params }) {
  const [app, setApp] = useState(null);

  useEffect(() => {
    api(`/applications/${params.id}`).then(setApp);
  }, []);

  async function startInterview() {
    const res = await api('/interviews/start', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: params.id,
        role: 'Frontend Developer',
        level: 'Mid',
        focusAreas: ['React', 'JavaScript'],
      }),
    });

    alert('Interview started');
  }

  if (!app) return <p>Loading...</p>;

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">Candidate Application</h1>

      <pre className="mt-4 border p-4 text-sm">
        {JSON.stringify(app.parsed_data, null, 2)}
      </pre>

      <button
        onClick={startInterview}
        className="mt-4 border px-4 py-2"
      >
        Start AI Interview
      </button>
    </div>
  );
}
