export default function ScoreBadge({ score }) {
  let color = 'bg-gray-400';

  if (score >= 8) color = 'bg-green-600';
  else if (score >= 6) color = 'bg-yellow-500';
  else color = 'bg-red-500';

  return (
    <span
      className={`${color} text-white px-3 py-1 rounded-full text-sm`}
    >
      {score?.toFixed(1)} 10
    </span>
  );
}
