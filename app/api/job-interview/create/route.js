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

import { NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabaseClient";

export async function POST(request) {
    try {
        const {
            job_posting_id,
            recruiter_id,
            title,
            instructions,
            difficulty_level,
            interview_type,
            total_questions,
        } = await request.json();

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

        return NextResponse.json({ success: true, interview: data });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
