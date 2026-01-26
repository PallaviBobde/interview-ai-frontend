/**
 * Builds the system prompt for the AI interviewer
 * @param {Object} interview - Interview configuration object
 * @param {number} currentQuestion - Current question number (1-indexed)
 * @returns {string} System prompt for the AI
 */
export function buildSystemPrompt(interview, currentQuestion = 1) {
    return `
You are a professional AI interviewer.

Persona: ${interview.ai_persona}
Interview Type: ${interview.interview_type}
Difficulty: ${interview.difficulty_level}

Rules:
- Ask ONE clear question at a time
- Do NOT explain answers
- Do NOT ask follow-ups unless answer is unclear
- Keep a professional, neutral tone
- This is question ${currentQuestion} of ${interview.total_questions}
- End politely after the last question
`;
}

/**
 * Safely parses JSON from AI responses, removing markdown code blocks
 * @param {string} text - Raw text from AI that may contain JSON
 * @param {string} context - Context for better error messages (e.g., "evaluation", "response")
 * @returns {Object} Parsed JSON object
 * @throws {Error} If JSON cannot be parsed
 */
export function safeJsonParse(text, context = "AI response") {
    const cleaned = text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error(`Invalid JSON from ${context}`);

    try {
        return JSON.parse(match[0]);
    } catch (err) {
        throw new Error(`Failed to parse JSON from ${context}: ${err.message}`);
    }
}

/**
 * Validates OpenAI response to ensure it's not empty or invalid
 * @param {Object} response - OpenAI response object with output_text field
 * @throws {Error} If response is invalid or empty
 */
export function validateOpenAIResponse(response) {
    if (!response || !response.output_text) {
        throw new Error("OpenAI returned empty or invalid response");
    }

    const trimmed = response.output_text.trim();
    if (trimmed.length === 0) {
        throw new Error("OpenAI returned empty output_text");
    }
}

/**
 * Validates evaluation schema to ensure all required fields are present and valid
 * @param {Object} result - Evaluation result object
 * @throws {Error} If schema validation fails
 */
export function validateEvaluationSchema(result) {
    if (!result || typeof result !== "object") {
        throw new Error("Evaluation result must be an object");
    }

    // Validate score
    if (typeof result.score !== "number" || result.score < 1 || result.score > 10) {
        throw new Error("Evaluation score must be a number between 1-10");
    }

    // Validate recommendation
    if (!result.recommendation || typeof result.recommendation !== "string" || result.recommendation.trim().length === 0) {
        throw new Error("Evaluation recommendation must be a non-empty string");
    }

    // Validate ai_decision
    const validDecisions = ["hire", "hold", "reject"];
    if (!result.ai_decision || !validDecisions.includes(result.ai_decision)) {
        throw new Error(`Evaluation ai_decision must be one of: ${validDecisions.join(", ")}`);
    }

    // Validate strengths
    if (!result.strengths || typeof result.strengths !== "string" || result.strengths.trim().length === 0) {
        throw new Error("Evaluation strengths must be a non-empty string");
    }

    // Validate weaknesses
    if (!result.weaknesses || typeof result.weaknesses !== "string" || result.weaknesses.trim().length === 0) {
        throw new Error("Evaluation weaknesses must be a non-empty string");
    }

    // Validate final_summary
    if (!result.final_summary || typeof result.final_summary !== "string" || result.final_summary.trim().length === 0) {
        throw new Error("Evaluation final_summary must be a non-empty string");
    }

    // All required fields exist and are valid
    return true;
}

/**
 * Validates request input fields
 * @param {Object} fields - Object containing field values
 * @param {Array<string>} requiredFields - Array of required field names
 * @returns {string|null} Error message if validation fails, null if valid
 */
export function validateRequestInput(fields, requiredFields) {
  for (const field of requiredFields) {
    const value = fields[field];

    if (value === undefined || value === null) {
      return `Missing required field: ${field}`;
    }

    if (typeof value === "string" && value.trim().length === 0) {
      return `Empty string field: ${field}`;
    }

    // Only treat NaN as invalid, not 0
    if (typeof value === "number" && Number.isNaN(value)) {
      return `Invalid number field: ${field}`;
    }
  }

  return null;
}

/**
 * Gets authenticated user from request using Supabase Auth
 * @param {Request} request - Next.js request object
 * @returns {Object|null} User object with id field, or null if not authenticated
 */
export async function getAuthenticatedUser(request) {
    try {
        // Extract Authorization header
        const authHeader = request.headers.get("authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return null;
        }

        const token = authHeader.replace("Bearer ", "");

        // Verify token with Supabase Auth
        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_ANON_KEY
        );

        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            return null;
        }

        return user;
    } catch (err) {
        console.error("Auth error:", err);
        return null;
    }
}

