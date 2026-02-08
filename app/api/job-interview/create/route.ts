/**
 * POST /api/job-interview/create
 * 
 * Creates a new job interview configuration
 * 
 * Request Body:
 * - job_posting_id: ID of the job posting
 * - recruiter_id: ID of the recruiter creating the interview
 * - title: Interview title
 * - instructions: Interview instructions
 * - difficulty_level: Difficulty level (e.g., 'easy', 'intermediate', 'hard')
 * - interview_type: Type of interview (e.g., 'technical', 'behavioral')
 * - total_questions: Total number of questions in the interview
 * 
 * Returns:
 * - 200: { success: true, interview: <interview_object> }
 * - 500: { error: <error_message> }
 */

import { jsonError, jsonOk } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { createSupabaseClientWithAuth } from "@/lib/supabase";
import { getAuthenticatedUser, validateRequestInput } from "@/lib/interview-helpers";

export async function POST(request: Request) {
    try {
        const user = await getAuthenticatedUser(request);
        if (!user) {
            return jsonError("Unauthorized", 401);
        }

        const body = await parseBody(
            request,
            z
                .object({
                    job_posting_id: z.union([z.string().min(1), z.number()]),
                    recruiter_id: z.union([z.string().min(1), z.number()]),
                    title: z.string(),
                    instructions: z.string(),
                    difficulty_level: z.string(),
                    interview_type: z.string(),
                    total_questions: z.coerce.number().int().min(1),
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
            job_posting_id,
            recruiter_id,
            title,
            instructions,
            difficulty_level,
            interview_type,
            total_questions,
        } = body.data;

        const validationError = validateRequestInput(
            {
                job_posting_id,
                recruiter_id,
                title,
                instructions,
                difficulty_level,
                interview_type,
                total_questions,
            },
            [
                "job_posting_id",
                "recruiter_id",
                "title",
                "instructions",
                "difficulty_level",
                "interview_type",
                "total_questions",
            ]
        );

        if (validationError) {
            return jsonError(validationError, 400);
        }

        if (user.id !== recruiter_id) {
            return jsonError("Forbidden", 403);
        }

        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        const supabase = createSupabaseClientWithAuth(token);

        const { data, error } = await supabase
            .from("job_interview")
            .insert({
                job_posting_id,
                recruiter_id,
                title,
                instructions,
                difficulty_level,
                interview_type,
                total_questions,
            })
            .select()
            .single();

        if (error) throw error;

        return jsonOk({ success: true, interview: data });
    } catch (err) {
        return jsonError("Internal server error", 500, err.message);
    }
}
