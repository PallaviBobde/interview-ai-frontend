function RoleSelector({ role, setRole }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Sign up as
      </label>

      <div className="grid grid-cols-2 gap-3">
        {/* Candidate */}
        <button
          type="button"
          onClick={() => setRole('candidate')}
          className={`rounded-lg border p-4 text-left transition ${
            role === 'candidate'
              ? 'border-blue-600 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <div className="text-lg font-semibold text-gray-900">Candidate</div>
          <p className="text-sm text-gray-600 mt-1">
            Practice interviews, get AI feedback, improve skills
          </p>
        </button>

        {/* Recruiter */}
        <button
          type="button"
          onClick={() => setRole('recruiter')}
          className={`rounded-lg border p-4 text-left transition ${
            role === 'recruiter'
              ? 'border-blue-600 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <div className="text-lg font-semibold text-gray-900">Recruiter</div>
          <p className="text-sm text-gray-600 mt-1">
            Post jobs, interview candidates, view AI reports
          </p>
        </button>
      </div>
    </div>
  );
}
export default RoleSelector;