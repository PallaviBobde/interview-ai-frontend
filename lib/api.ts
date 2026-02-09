import { supabase } from "./supabaseClient";

// ============================================================================
// HELPER: Get authentication headers for API calls
// ============================================================================
async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    throw new Error("No active session. User must be logged in.");
  }

  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  };
}

// ============================================================================
// INTERVIEW API - Updated with authentication
// ============================================================================
export const interviewApi = {
  /**
   * Start or resume an interview attempt
   * @param {Object} data - { candidate_id, job_interview_id, job_application_id }
   * @returns {Promise<Object>} { resumed: boolean, question?: string, messages?: Array }
   */
  startAttempt: async (data) => {
    const headers = await getAuthHeaders();
    const response = await fetch("/api/interview/start-or-resume", {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  },

  /**
   * Send a message in an ongoing interview
   * @param {Object} data - { candidate_id, job_interview_id, message }
   * @returns {Promise<Object>} { reply: string, completed?: boolean }
   */
  sendMessage: async (data) => {
    const headers = await getAuthHeaders();
    const response = await fetch("/api/interview/message", {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  },

  /**
   * End an interview and get evaluation
   * @param {string} candidateId - ID of the candidate (must match logged-in user)
   * @param {string} jobInterviewId - ID of the job interview
   * @returns {Promise<Object>} { success: boolean, evaluation: Object }
   */
  endAttempt: async (candidateId, jobInterviewId) => {
    const headers = await getAuthHeaders();
    const response = await fetch("/api/interview/end", {
      method: "POST",
      headers,
      body: JSON.stringify({
        candidate_id: candidateId,
        job_interview_id: jobInterviewId
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  },

  /**
   * Resume an existing interview attempt (alias for startAttempt)
   * @deprecated Use startAttempt instead
   */
  resumeAttempt: async (data) => {
    return interviewApi.startAttempt(data);
  },
};

// ============================================================================
// GENERIC API HELPER - For other authenticated API calls
// ============================================================================
/**
 * Generic authenticated API call helper
 * @param {string} path - API endpoint path
 * @param {Object} options - Fetch options
 * @returns {Promise<Object>} Response JSON
 */
export async function api(path: string, options: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const baseHeaders =
    options.headers instanceof Headers
      ? Object.fromEntries(options.headers.entries())
      : options.headers || {};

  const res = await fetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...baseHeaders,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}
