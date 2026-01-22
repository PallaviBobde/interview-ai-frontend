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
 * @returns {Object} Parsed JSON object
 * @throws {Error} If JSON cannot be parsed
 */
export function safeJsonParse(text) {
    const cleaned = text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Invalid JSON from AI");

    return JSON.parse(match[0]);
}
