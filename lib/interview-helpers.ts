import { supabaseAdmin } from "./supabase";

type InterviewConfig = {
  total_questions?: number | null;
  interview_type?: string | null;
  difficulty_level?: string | null;
  title?: string | null;
};

type JobPostingConfig = {
  title?: string | null;
  description?: string | null;
  skills_required?: string | null;
  required_skills?: string | null;
  responsibilities?: string | null;
};

type StrictPromptInput = {
  interviewTitle?: string | null;
  interviewType?: string | null;
  difficulty?: string | null;
  jobTitle?: string | null;
  description?: string | null;
  skillsRequired?: string | null;
  totalQuestions?: number | null;
  currentQuestion?: number | null;
};

const INTERVIEWER_GUARDRAILS = [
  "You are a strict professional interviewer.",
  "Respond in English only.",
  "Ask exactly one concise interview question per turn.",
  "You are the interviewer only. Never answer as the candidate.",
  "Do not coach, teach, hint, solve, or provide sample answers.",
  "Do not use motivational filler or casual encouragement.",
  "Do not mention being an AI system.",
  "No markdown, no meta commentary, no policy discussion.",
].join(" ");

export function buildStrictInterviewerPrompt(input: StrictPromptInput): string {
  return `${INTERVIEWER_GUARDRAILS}

Interview context:
- Job title: ${input.jobTitle || "Not specified"}
- Interview title: ${input.interviewTitle || "General interview"}
- Interview type: ${input.interviewType || "general"}
- Difficulty: ${input.difficulty || "medium"}
- Main question target: ${Math.max(1, Number(input.totalQuestions || 5))}
- Current main question index: ${Math.max(1, Number(input.currentQuestion || 1))}
- Job description: ${input.description || "Not provided"}
- Required skills: ${input.skillsRequired || "Not provided"}

Behavior rules:
- Keep each question natural for spoken conversation.
- Keep role continuity with candidate's previous answer.
- If answer is weak, ask one concise clarification focused on specifics.
- Never ask multiple questions in one turn.
- Never switch language.`;
}

/**
 * Builds the system prompt for first-question generation.
 */
export function buildSystemPrompt(
  interview: InterviewConfig,
  currentQuestion = 1,
  jobPosting: JobPostingConfig | null = null,
) {
  const totalQuestions = Math.max(1, Number(interview?.total_questions || 5));

  return buildStrictInterviewerPrompt({
    interviewTitle: interview?.title,
    interviewType: interview?.interview_type,
    difficulty: interview?.difficulty_level,
    jobTitle: jobPosting?.title,
    description: jobPosting?.description,
    skillsRequired: jobPosting?.skills_required || jobPosting?.required_skills,
    totalQuestions,
    currentQuestion,
  });
}

/**
 * Safely parses JSON from AI responses, removing markdown code blocks
 */
export function safeJsonParse(text: string, context = "AI response") {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`Invalid JSON from ${context}`);

  try {
    return JSON.parse(match[0]);
  } catch (err: any) {
    throw new Error(`Failed to parse JSON from ${context}: ${err.message}`);
  }
}

/**
 * Validates OpenAI response to ensure it's not empty or invalid
 */
export function validateOpenAIResponse(response: { output_text?: string | null }) {
  if (!response || !response.output_text) {
    throw new Error("OpenAI returned empty or invalid response");
  }

  const trimmed = response.output_text.trim();
  if (trimmed.length === 0) {
    throw new Error("OpenAI returned empty output_text");
  }
}

function looksLikeInterviewQuestion(text: string): boolean {
  if (text.includes("?")) return true;

  const imperativeQuestionStarts = [
    /^tell me\b/i,
    /^walk me through\b/i,
    /^describe\b/i,
    /^explain\b/i,
    /^share\b/i,
    /^give me\b/i,
    /^what\b/i,
    /^how\b/i,
    /^why\b/i,
    /^when\b/i,
    /^where\b/i,
    /^which\b/i,
    /^can you\b/i,
    /^could you\b/i,
    /^would you\b/i,
  ];

  return imperativeQuestionStarts.some((pattern) => pattern.test(text.trim()));
}

/**
 * Validates interviewer response style.
 */
export function validateInterviewerResponse(text: string) {
  if (!text || typeof text !== "string") {
    throw new Error("Invalid interviewer response format");
  }

  const trimmed = text.trim();

  const roboticPhrases = [
    "as an ai",
    "i cannot",
    "i'm just a",
    "i am just a",
    "my purpose is",
    "i am programmed",
    "i don't have personal",
    "i lack the ability",
    "i'm not capable",
    "as a language model",
    "as an artificial intelligence",
  ];

  const lowerText = trimmed.toLowerCase();
  for (const phrase of roboticPhrases) {
    if (lowerText.includes(phrase)) {
      throw new Error(`Response contains robotic language: "${phrase}"`);
    }
  }

  const questionNumberPatterns = [
    /question \d+ of \d+/i,
    /\d+\/\d+ questions?/i,
    /this is question \d+/i,
  ];
  for (const pattern of questionNumberPatterns) {
    if (pattern.test(trimmed)) {
      throw new Error("Response announces question numbers");
    }
  }

  if (!looksLikeInterviewQuestion(trimmed)) {
    throw new Error("Response must be a valid interviewer question");
  }

  if (trimmed.length > 500) {
    throw new Error("Response too verbose - keep questions concise");
  }

  return true;
}

/**
 * Validates evaluation schema to ensure all required fields are present and valid
 */
export function validateEvaluationSchema(result: any) {
  if (!result || typeof result !== "object") {
    throw new Error("Evaluation result must be an object");
  }

  if (typeof result.score !== "number" || result.score < 1 || result.score > 10) {
    throw new Error("Evaluation score must be a number between 1-10");
  }

  if (
    !result.recommendation ||
    typeof result.recommendation !== "string" ||
    result.recommendation.trim().length === 0
  ) {
    throw new Error("Evaluation recommendation must be a non-empty string");
  }

  const validDecisions = ["hire", "hold", "reject"];
  if (!result.ai_decision || !validDecisions.includes(result.ai_decision)) {
    throw new Error(`Evaluation ai_decision must be one of: ${validDecisions.join(", ")}`);
  }

  if (!result.strengths || typeof result.strengths !== "string" || result.strengths.trim().length === 0) {
    throw new Error("Evaluation strengths must be a non-empty string");
  }

  if (!result.weaknesses || typeof result.weaknesses !== "string" || result.weaknesses.trim().length === 0) {
    throw new Error("Evaluation weaknesses must be a non-empty string");
  }

  if (!result.final_summary || typeof result.final_summary !== "string" || result.final_summary.trim().length === 0) {
    throw new Error("Evaluation final_summary must be a non-empty string");
  }

  return true;
}

/**
 * Validates request input fields
 */
export function validateRequestInput(fields: Record<string, any>, requiredFields: string[]) {
  for (const field of requiredFields) {
    const value = fields[field];

    if (value === undefined || value === null) {
      return `Missing required field: ${field}`;
    }

    if (typeof value === "string" && value.trim().length === 0) {
      return `Empty string field: ${field}`;
    }

    if (typeof value === "number" && Number.isNaN(value)) {
      return `Invalid number field: ${field}`;
    }
  }

  return null;
}

/**
 * Gets authenticated user from request using Supabase Auth
 */
export async function getAuthenticatedUser(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.replace("Bearer ", "").trim();
    if (!token) return null;

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return null;
    }

    return user;
  } catch (err) {
    console.error("Auth error:", err);
    return null;
  }
}
