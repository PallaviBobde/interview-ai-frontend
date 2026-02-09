'use client';

import { useRouter } from 'next/navigation';

export default function InterviewTableRow({ interview, jobId }) {
  const router = useRouter();

  function badgeColor(value) {
    if (value >= 8) return 'bg-green-600';
    if (value >= 6) return 'bg-yellow-500';
    return 'bg-red-500';
  }

  function recommendationColor(rec) {
    if (rec === 'strong_yes' || rec === 'yes') return 'text-green-600';
    if (rec === 'maybe') return 'text-yellow-600';
    return 'text-red-600';
  }

  return (
    <tr className="border-t hover:bg-gray-50">
      <td className="p-3 font-medium">
        {interview.candidate.first_name}{' '}
        {interview.candidate.last_name}
      </td>

      <td className="p-3">
        {interview.candidate.experience_years} yrs
      </td>

      <td className="p-3">
        <span
          className={`${badgeColor(interview.score)} text-white px-2 py-1 rounded`}
        >
          {interview.score.toFixed(1)}
        </span>
      </td>

      <td className="p-3">{interview.confidence}</td>
      <td className="p-3">{interview.communication}</td>
      <td className="p-3">{interview.technical_depth}</td>

      <td className="p-3">
        <span className={recommendationColor(interview.hire_recommendation)}>
          {interview.hire_recommendation.replace('_', ' ')}
        </span>
      </td>

      <td className="p-3">
        <button
          onClick={() =>
            router.push(
              `/dashboard/recruiter/interviews/${interview.session_id}`
            )
          }
          className="text-blue-600 text-sm"
        >
          View Report →
        </button>
      </td>
    </tr>
  );
}
