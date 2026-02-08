export const DEFAULT_JOB_FORM = {
  title: "",
  location: "",
  employment_type: "full_time",
  description: "",
  status: "draft",
  work_mode: "remote",
  experience_min: null,
  experience_max: null,
  openings_count: 1,
  salary_min: null,
  salary_max: null,
  salary_currency: "INR",
  salary_period: "yearly",
  skills_required: null,
  skills_optional: null,
  ai_interview_enabled: false,
  auto_reject_enabled: false,
  is_featured: false,
  application_deadline: null,
};

export const MAX_REQUIRED_SKILLS = 10;
export const MAX_OPTIONAL_SKILLS = 10;

export const SUGGESTED_SKILLS = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Node.js",
  "Express",
  "PostgreSQL",
  "MongoDB",
  "AWS",
  "Docker",
];
