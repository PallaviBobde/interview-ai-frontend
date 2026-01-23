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

import { NextResponse } from "next/server";
import openai from "../../../../lib/openai";
import { validateOpenAIResponse } from "@/lib/interview-helpers";

export async function POST(request) {
    try {
        const {
            title,
            requiredSkills = [],
            optionalSkills = [],
            experience_min,
            experience_max,
        } = await request.json();

        if (!title) {
            return NextResponse.json(
                { error: "Job title is required" },
                { status: 400 }
            );
        }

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
Required Skills: ${requiredSkills.join(", ") || "Not specified"}
Optional Skills: ${optionalSkills.join(", ") || "Not specified"}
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

        return NextResponse.json({ description });
    } catch (err) {
        console.error("JD generation error:", err);
        return NextResponse.json(
            { error: "Failed to generate job description" },
            { status: 500 }
        );
    }
}
