export const interviewApi = {
  startAttempt: (data) =>
    fetch("http://localhost:4000/api/interview-attempt/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((r) => r.json()),

  sendMessage: (data) =>
    fetch("http://localhost:4000/api/interview-attempt/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((r) => r.json()),

  endAttempt: (attemptId) =>
    fetch("http://localhost:4000/api/interview-attempt/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interview_attempt_id: attemptId }),
    }).then((r) => r.json()),

  resumeAttempt: (attemptId) =>
    fetch(`http://localhost:4000/api/interview-attempt/resume/${attemptId}`).then((r) => r.json()),
};

// New to be kept --------------------------------------------------------------
import { supabase } from "./supabaseClient";

export async function api(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`http://localhost:4000${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
    },
  });

  return res.json();
}
