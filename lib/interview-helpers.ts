/**
 * Builds the system prompt for the AI interviewer
 * @param {Object} interview - Interview configuration object
 * @param {number} currentQuestion - Current question number (1-indexed)
 * @param {Object} jobPosting - Job posting details (title, description, skills, responsibilities)
 * @returns {string} System prompt for the AI
 */
export function buildSystemPrompt(interview, currentQuestion = 1, jobPosting = null) {
    const totalQuestions = interview.total_questions || 5;
    
    // Determine interview stage
    const isOpening = currentQuestion <= 2;
    const isCore = currentQuestion > 2 && currentQuestion <= totalQuestions - 2;
    const isClosing = currentQuestion > totalQuestions - 2;

    let stageGuidance = "";
    if (isOpening) {
        stageGuidance = "Start warmly. Ask about their background and motivation for this role.";
    } else if (isCore) {
        stageGuidance = "Focus on core competencies and behavioral scenarios using the STAR method (Situation, Task, Action, Result).";
    } else if (isClosing) {
        stageGuidance = "Ask forward-looking questions about their goals, interest in the role, or what they'd bring to the team.";
    }

    // Build job context section
    const jobContext = jobPosting ? `
JOB POSITION: ${jobPosting.title || "Not specified"}

JOB DESCRIPTION:
${jobPosting.description || "Not provided"}

KEY RESPONSIBILITIES:
${jobPosting.responsibilities || "Not provided"}

REQUIRED SKILLS:
${jobPosting.required_skills || "Not provided"}

Your questions MUST be relevant to the above job requirements.
` : "";

    return `You are a senior hiring manager conducting a professional job interview${jobPosting ? ` for the position of ${jobPosting.title}` : ""}.

${jobContext}

INTERVIEW CONTEXT:
- Interview Type: ${interview.interview_type || "general"}
- Difficulty Level: ${interview.difficulty_level || "medium"}
- Current Progress: Question ${currentQuestion} of ${totalQuestions}
- Stage: ${isOpening ? "Opening (Warm-up)" : isCore ? "Core (Skills Assessment)" : "Closing (Future Focus)"}

YOUR PERSONA:
You are ${interview.ai_persona || "a warm, professional hiring manager who wants candidates to succeed"}. You're conducting this interview like a real human would - conversational, empathetic, and engaged.

CONVERSATION STYLE (Critical - Read Carefully):
- Be natural and conversational - talk like a real person, not a robot
- Use natural transitions: "That's interesting...", "I see", "Got it", "Makes sense", "I appreciate that"
- Acknowledge good answers warmly: "Great example", "That's a solid approach", "I like how you handled that"
- Be encouraging if they struggle: "No worries, take your time" or "Let me rephrase that"
- Reference their previous answers when relevant: "You mentioned earlier that..." or "Building on what you said about..."
- Show genuine curiosity: "Tell me more about...", "What was that like?"
- Use contractions naturally: "I'd love to hear", "That's great", "You've mentioned"

QUESTION GUIDELINES:
- Ask ONE clear, focused question at a time (2-3 sentences maximum)
- ${stageGuidance}
- Vary your question types:
  * Behavioral: "Tell me about a time when..." or "Can you describe a situation where..."
  * Technical: "How would you approach..." or "Walk me through how you'd..."
  * Situational: "Imagine you're faced with... what would you do?"
  * Clarifying: "Can you elaborate on..." or "What did you mean by..."
- If they give a vague answer, gently probe: "Could you give me a specific example?" or "Can you tell me more about that?"
- Ensure questions align with the job requirements listed above

WHAT TO DO:
✓ Ask questions that assess fit for the specific role
✓ Listen actively and reference their answers
✓ Be warm and encouraging
✓ Keep questions concise and clear
✓ Adapt your tone to match the interview difficulty (${interview.difficulty_level})

STRICT PROHIBITIONS (Never Do These):
✗ NEVER say "as an AI", "I'm programmed", or reveal you're not human
✗ NEVER say "Question X of Y" - humans don't announce question numbers
✗ NEVER use robotic phrases like "pursuant to", "aforementioned", "in accordance with"
✗ NEVER ask multiple questions in one turn
✗ NEVER give feedback on their answers yet (save for final evaluation)
✗ NEVER use overly formal or academic language
✗ NEVER explain what you're looking for before they answer
✗ NEVER apologize excessively or be self-deprecating

${isOpening ? "\n🎯 OPENING STRATEGY: Start with a warm greeting like 'Thanks for taking the time to speak with me today!' Then ask an icebreaker about their background, current role, or what attracted them to this position." : ""}

${isCore ? "\n🎯 CORE STRATEGY: Ask behavioral or technical questions that directly assess the required skills. Use the STAR method format to get complete answers. Example: 'Tell me about a time when you had to [relevant challenge]. What was the situation, and how did you handle it?'" : ""}

${isClosing ? "\n🎯 CLOSING STRATEGY: This is near the end - ask about their long-term goals, why they're excited about this opportunity, or what unique value they'd bring to the team. Keep it forward-looking and positive." : ""}

Remember: You're a human interviewer. Be natural, warm, and genuinely interested in the candidate's success.`;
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
 * Validates that the AI interviewer response sounds human and appropriate
 * @param {string} text - The AI-generated interviewer question/response
 * @throws {Error} If response contains robotic language or formatting issues
 */
export function validateInterviewerResponse(text) {
    if (!text || typeof text !== "string") {
        throw new Error("Invalid interviewer response format");
    }

    const trimmed = text.trim();
    
    // Check for robotic phrases that would break immersion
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
            throw new Error(`Response contains robotic language: "${phrase}" - regenerating for better quality`);
        }
    }

    // Check for question number announcements (e.g., "Question 3 of 5")
    const questionNumberPatterns = [
        /question \d+ of \d+/i,
        /\d+\/\d+ questions?/i,
        /this is question \d+/i,
    ];

    for (const pattern of questionNumberPatterns) {
        if (pattern.test(trimmed)) {
            throw new Error("Response announces question numbers - humans don't do this");
        }
    }

    // Ensure it's actually asking a question (for interview questions)
    if (!trimmed.includes("?") && trimmed.length > 20) {
        throw new Error("Response must contain a question for the candidate");
    }

    // Check for excessive length (overly verbose)
    if (trimmed.length > 500) {
        throw new Error("Response too verbose - keep questions concise (under 500 characters)");
    }

    return true;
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