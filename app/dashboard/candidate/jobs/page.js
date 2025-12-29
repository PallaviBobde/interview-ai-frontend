import OpenJobsPage from "../../../components/jobs/OpenJobs";

export default function JobsPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <OpenJobsPage hideApplied />
    </div>
  );
}
