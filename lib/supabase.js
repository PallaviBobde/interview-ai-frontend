import { createClient } from "@supabase/supabase-js";

// ============================================================================
// SUPABASE CLIENT FACTORY - Use this in API routes
// ============================================================================
// CRITICAL: RLS policies require the user's JWT to be forwarded
// Without this, auth.uid() returns NULL and RLS policies fail
//
// Usage in routes:
//   const token = request.headers.get("authorization")?.replace("Bearer ", "");
//   const supabase = createSupabaseClientWithAuth(token);

/**
 * Creates a request-scoped Supabase client with user's JWT token
 * @param {string} token - JWT token from Authorization header (without "Bearer " prefix)
 * @returns {SupabaseClient} Supabase client with user context for RLS
 */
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

// ============================================================================
// LEGACY EXPORTS (for backward compatibility)
// ============================================================================
// WARNING: These do NOT forward JWT and will break RLS
// Use createSupabaseClientWithAuth() in API routes instead

export const supabaseClient = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

// ============================================================================
// SUPABASE ADMIN (SERVICE ROLE) - Use ONLY in server-side jobs
// ============================================================================
// ⚠️ CRITICAL SECURITY WARNING ⚠️
// This client uses the SERVICE ROLE KEY which bypasses ALL Row-Level Security (RLS) policies.
// This means ANY code using this client has FULL DATABASE ACCESS regardless of user permissions.
//
// ONLY use this for:
// - Background jobs (cron, queues)
// - Server actions (not API routes)
// - Admin operations that explicitly need to bypass RLS
//
// NEVER use this in API routes that are called from the client.

export const supabaseAdmin = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Default export uses anon key (but without JWT forwarding)
// Prefer createSupabaseClientWithAuth() in API routes
export default supabaseClient;
