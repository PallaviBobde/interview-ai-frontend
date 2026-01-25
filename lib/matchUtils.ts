// lib/matchUtils.ts
export const normalizeSkillNames = (skills: any[] = []) => {
  if (!Array.isArray(skills)) return [];

  return skills
    .map((s) =>
      typeof s === "string"
        ? s.toLowerCase().trim()
        : s?.name?.toLowerCase().trim(),
    )
    .filter(Boolean);
};

export const calculateMatch = (job: any, app: any) => {
  if (!job) return 0;

  const required = normalizeSkillNames(job.skills_required || []);
  const optional = normalizeSkillNames(job.skills_optional || []);
  const candidate = normalizeSkillNames(app.candidate_profile?.skills || []);

  const requiredScore = required.length
    ? required.filter((s) => candidate.includes(s)).length / required.length
    : 1;

  const optionalScore = optional.length
    ? optional.filter((s) => candidate.includes(s)).length / optional.length
    : 0;

  const expScore = job.experience_min
    ? Math.min(
        (app.candidate_profile?.experience_years || 0) /
          job.experience_min,
        1,
      )
    : 1;

  const screeningAnswered =
    job.screening_questions?.filter((q) =>
      app.screening_answers?.some(
        (a) => a.question === q.question && a.answer?.trim(),
      ),
    ).length || 0;

  const screeningScore = job.screening_questions?.length
    ? screeningAnswered / job.screening_questions.length
    : 1;

  return Math.round(
    (requiredScore * 0.45 +
      optionalScore * 0.15 +
      expScore * 0.2 +
      screeningScore * 0.2) *
      100,
  );
};
