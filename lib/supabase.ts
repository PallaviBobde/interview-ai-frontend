import { createClient } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

export function createSupabaseClientWithAuth(token) {
    return createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_ANON_KEY,
        {
            global: {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        }
    );
}

// Re-export the shared client (single source of truth)
export const supabaseClient = supabase;

export const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default supabaseClient;

