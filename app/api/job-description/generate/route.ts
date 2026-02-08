/**
 * POST /api/job-description/generate
 * 
 * Generates a job description using AI based on job requirements
 * 
 * Request Body:
 * - title: Job title (required)
 * - requiredSkills: Array of required skills
 * - optionalSkills: Array of optional skills
 * - experience_min: Minimum years of experience
 * - experience_max: Maximum years of experience
 * 
 * Returns:
 * - 200: { description: <generated_job_description> }
 * - 400: { error: "Job title is required" }
 * - 500: { error: "Failed to generate job description" }
 */

import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import openai from "../../../../lib/openai";
import { getAuthenticatedUser, validateOpenAIResponse } from "@/lib/interview-helpers";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
    try {
        const user = await getAuthenticatedUser(request);
        if (!user) {
            return jsonError("Unauthorized", 401);
        }

        const limiter = rateLimit({
            key: `job-desc:${user.id}`,
            limit: 20,
            windowMs: 60_000,
        });
        if (!limiter.ok) {
            return jsonError("Rate limit exceeded. Try again later.", 429);
        }

        const body = await parseBody(
            request,
            z
                .object({
                    title: z.string(),
                    requiredSkills: z.array(z.string()).optional(),
                    optionalSkills: z.array(z.string()).optional(),
                    experience_min: z.coerce.number().optional(),
                    experience_max: z.coerce.number().optional(),
                })
                .passthrough(),
        );

        if (!body.success) {
            return jsonError(
                "Invalid request",
                400,
                JSON.stringify(body.error.flatten()),
            );
        }

        const {
            title,
            requiredSkills = [],
            optionalSkills = [],
            experience_min,
            experience_max,
        } = body.data;

        if (!title) {
            return jsonError("Job title is required", 400);
        }

        if (title.length > 120) {
            return jsonError("Job title too long", 400);
        }

        const MAX_SKILLS = 30;
        const trimmedRequired = requiredSkills.slice(0, MAX_SKILLS);
        const trimmedOptional = optionalSkills.slice(0, MAX_SKILLS);

        // NEW OpenAI API with timeout & retry
        let description;
        let retryCount = 0;
        const maxRetries = 1;
        let model = "gpt-4o-mini";

        const systemPrompt = `You are a professional HR content writer.

STRICT OUTPUT RULES:
- Output must be plain text
- Do NOT use bold, italics, or markdown formatting
- Section titles must be normal text followed by a colon
- Bullet points are allowed ONLY using "-" or "*"
- Do NOT number lists
- Do NOT use special characters for emphasis
- Keep language professional and clear`;

        const userPrompt = `Write a job description using the structure below.
Required Skills: ${trimmedRequired.join(", ") || "Not specified"}
Optional Skills: ${trimmedOptional.join(", ") || "Not specified"}
Experience Range: ${experience_min || 0} to ${experience_max || "any"} years

Use EXACT section titles:
Role Summary:
Responsibilities:
Requirements:
Nice to Have:

Rules:
- Section titles must NOT be bold
- Use "-" or "*" for bullet points
- No numbered lists
- Plain text only`;

        while (retryCount <= maxRetries) {
            try {
                const completion = await openai.chat.completions.create({
                    model,
                    messages: [
                        { role: "system", content: systemPrompt },
                        { role: "user", content: userPrompt }
                    ],
                    max_tokens: 900,
                }, {
                    signal: AbortSignal.timeout(15000), // 15 second timeout
                });

                description = completion.choices[0].message.content;
                validateOpenAIResponse({ output_text: description });
                break; // Success
            } catch (err) {
                retryCount++;
                if (retryCount > maxRetries) {
                    throw new Error(`Job description generation failed: ${err.message}`);
                }
                model = "gpt-3.5-turbo"; // Fallback
            }
        }

        return jsonOk({ description });
    } catch (err) {
        console.error("JD generation error:", err);
        return jsonError("Failed to generate job description", 500, err.message);
    }
}
