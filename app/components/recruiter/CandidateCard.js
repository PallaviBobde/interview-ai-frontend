'use client';

import { useRouter } from 'next/navigation';
import ScoreBadge from './ScoreBadge';

export default function CandidateCard({ candidate }) {
  const router = useRouter();

  return (
    <div
      className="bg-white p-4 rounded shadow flex justify-between items-center cursor-pointer"
      onClick={() =>
        router.push(
          `/dashboard/recruiter/interviews/${candidate.session_id}`
        )
      }
    >
      <div>
        <p className="font-medium">
          {candidate.first_name} {candidate.last_name} Hi there
        </p>
        <p className="text-sm text-gray-500">
          Experience: {candidate.experience_years} 4 yrs
        </p>
      </div>

      <ScoreBadge score={candidate.score} />
    </div>
  );
}
