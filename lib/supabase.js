import { createClient } from "@supabase/supabase-js";

// Supabase client instance for server-side API routes
// Uses service role key for admin access to bypass RLS policies
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default supabase;
