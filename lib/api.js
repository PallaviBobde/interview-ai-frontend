export const interviewApi = {
  startAttempt: (data) =>
    fetch("/api/interview/start-or-resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((r) => r.json()),

  sendMessage: (data) =>
    fetch("/api/interview/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then((r) => r.json()),

  endAttempt: (attemptId) =>
    fetch("/api/interview/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interview_attempt_id: attemptId }),
    }).then((r) => r.json()),

  resumeAttempt: (attemptId) =>
    fetch(`/api/interview/start-or-resume?attemptId=${attemptId}`).then((r) => r.json()),
};

import { supabase } from "./supabaseClient";

export async function api(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(path, {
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
