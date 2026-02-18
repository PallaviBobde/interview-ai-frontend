"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabaseClient";
import InterviewShell from "@/app/components/interview/InterviewShell";
import { DesktopOnlyGate, StageWrapper } from "./InterviewUI";
import { isDesktopDevice } from "./interviewUtils";
import InterviewAccessBlocked from "@/app/components/interview/InterviewAccessBlocked";
import {
  AccessErrorStage,
  AppModal,
  FinalizingStage,
  InstructionStage,
  InterviewMeta,
  LiveInterviewStage,
  PermissionStage,
  Stage,
  TurnPhase,
} from "./InterviewStages";

const LOCAL_RMS_THRESHOLD = 0.03;
const REMOTE_RMS_THRESHOLD = 0.02;
const LOCAL_SILENCE_MS = 850;
const REMOTE_SILENCE_MS = 420;
const MIN_USER_SPEECH_MS = 550;
const AI_TO_USER_GRACE_MS = 220;
const AI_RESPONSE_DELAY_MS = 180;
const TRANSCRIPT_WAIT_MS = 3200;
const MIN_ANSWER_WORDS = 4;
const MIN_ANSWER_CHARS = 18;
const MIN_UNIQUE_WORDS = 3;
const MIN_CONCLUSION_PLAYBACK_MS = 3200;
const MAX_CONCLUSION_PLAYBACK_MS = 9000;
const DUPLICATE_TRANSCRIPT_WINDOW_MS = 1600;
const FIRST_QUESTION_SPEECH_TIMEOUT_MS = 6500;
const MAX_FINAL_QUESTION_CLARIFY_ATTEMPTS = 1;

type AccessBlockReason = "not_shortlisted" | "invalid" | "forbidden_role" | null;
type Role = "ai" | "candidate";
type Message = { role: Role; content: string };

type TurnState = {
  phase: TurnPhase;
  changedAt: number;
};

type TurnAction = { type: "SET_PHASE"; phase: TurnPhase };

function turnReducer(state: TurnState, action: TurnAction): TurnState {
  if (action.type === "SET_PHASE") {
    if (action.phase === state.phase) return state;
    const allowed: Record<TurnPhase, TurnPhase[]> = {
      TRANSITION: ["AI_THINKING", "USER_SILENT", "USER_SPEAKING"],
      AI_THINKING: ["AI_SPEAKING", "TRANSITION"],
      AI_SPEAKING: ["TRANSITION", "USER_SILENT", "USER_SPEAKING"],
      USER_SPEAKING: ["TRANSITION", "USER_SILENT", "AI_THINKING"],
      USER_SILENT: ["AI_THINKING", "USER_SPEAKING", "TRANSITION"],
    };
    if (!allowed[state.phase].includes(action.phase)) {
      return state;
    }
    return { phase: action.phase, changedAt: Date.now() };
  }
  return state;
}

function getRms(analyser: AnalyserNode, data: Uint8Array<ArrayBufferLike>): number {
  const frame = new Uint8Array(data.length);
  analyser.getByteTimeDomainData(frame);
  let sum = 0;
  for (let i = 0; i < frame.length; i += 1) {
    const centered = (frame[i] - 128) / 128;
    sum += centered * centered;
  }
  return Math.sqrt(sum / frame.length);
}

function isLikelyEnglish(text: string): boolean {
  if (!text.trim()) return false;
  const latinLetterCount = (text.match(/[A-Za-z]/g) || []).length;
  return latinLetterCount >= 3;
}

function looksLikeInterviewQuestion(text: string): boolean {
  if (text.includes("?")) return true;
  const starterPatterns = [
    /^tell me\b/i,
    /^walk me through\b/i,
    /^describe\b/i,
    /^explain\b/i,
    /^share\b/i,
    /^give me\b/i,
    /^what\b/i,
    /^how\b/i,
    /^why\b/i,
    /^when\b/i,
    /^where\b/i,
    /^which\b/i,
    /^can you\b/i,
    /^could you\b/i,
    /^would you\b/i,
  ];
  return starterPatterns.some((pattern) => pattern.test(text.trim()));
}

function validateQuestionText(text: string): string | null {
  const normalized = text.trim();
  if (!normalized) return "Empty AI response";
  if (!isLikelyEnglish(normalized)) return "AI response must be English only";
  if (!looksLikeInterviewQuestion(normalized)) {
    return "AI response must be an interviewer question";
  }
  if (normalized.length > 500) return "AI response too long";
  const lower = normalized.toLowerCase();
  const answerLikePatterns = [
    "in my experience",
    "i would",
    "i have worked",
    "my approach",
    "as a candidate",
    "here is my answer",
  ];
  if (answerLikePatterns.some((p) => lower.includes(p))) {
    return "AI response appears to answer instead of asking";
  }
  const coachingOrCasualPatterns = [
    "let me help you",
    "here's how",
    "you should",
    "the answer is",
    "for example, you can",
    "great job",
    "awesome",
    "no worries",
    "don't worry",
    "let's solve",
    "i'll guide you",
  ];
  if (coachingOrCasualPatterns.some((p) => lower.includes(p))) {
    return "AI response is coaching/casual instead of interviewer-style";
  }
  return null;
}

function createEventId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeSpeechText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function isMeaningfulAnswer(text: string): boolean {
  const normalized = normalizeSpeechText(text).toLowerCase();
  if (!normalized) return false;

  const words = normalized.split(" ").filter(Boolean);
  const letters = normalized.replace(/[^a-z]/g, "");
  const uniqueWords = new Set(words).size;
  if (words.length < MIN_ANSWER_WORDS) return false;
  if (letters.length < MIN_ANSWER_CHARS) return false;
  if (uniqueWords < MIN_UNIQUE_WORDS) return false;

  const lowSignal = new Set([
    "hello hello hello hello",
    "test test test test",
    "check check check check",
    "blah blah blah blah",
    "um um um um",
  ]);

  const obviousNoisePatterns = [
    /^(ha|ah|uh|um|mm|hmm|erm|eh)\b[\s,.!?]*(\1\b[\s,.!?]*)*$/i,
    /^(clap|noise|static|background noise|music|sound)\b[\s,.!?]*(\1\b[\s,.!?]*)*$/i,
    /^(yes|no|ok|okay|sure|fine)\b[\s,.!?]*(\1\b[\s,.!?]*)*$/i,
  ];
  if (obviousNoisePatterns.some((pattern) => pattern.test(normalized))) {
    return false;
  }

  return !lowSignal.has(normalized);
}

function estimateConclusionPlaybackMs(text: string): number {
  const words = normalizeSpeechText(text).split(" ").filter(Boolean).length;
  // Roughly 3 words/sec + extra tail for buffering and natural pauses.
  const estimated = 1700 + words * 330;
  return Math.max(
    MIN_CONCLUSION_PLAYBACK_MS,
    Math.min(MAX_CONCLUSION_PLAYBACK_MS, estimated),
  );
}

function resolveQuestionTarget(
  metaTarget: number | null | undefined,
  refTarget: number | null | undefined,
): number {
  return Math.max(1, Number(metaTarget || refTarget || 5));
}

function extractResponseId(payload: Record<string, unknown>): string | null {
  const direct = payload.response_id;
  if (typeof direct === "string" && direct) return direct;

  const response = payload.response as Record<string, unknown> | undefined;
  const nested = response?.id;
  if (typeof nested === "string" && nested) return nested;

  const itemId = payload.item_id;
  if (typeof itemId === "string" && itemId) return itemId;
  return null;
}

const HARD_INTERVIEWER_MODE = [
  "You are a strict professional interviewer.",
  "Do not coach, hint, teach, solve, or provide sample answers.",
  "Do not use casual encouragement or friendly filler.",
  "Do not roleplay as candidate.",
  "Ask exactly one concise interview question in English only.",
  "No preface, no explanation, only the question text.",
].join(" ");

const FIRST_TURN_MODE = [
  "You are a strict professional interviewer.",
  "Do not coach, hint, teach, solve, or provide sample answers.",
  "Do not use casual encouragement or friendly filler.",
  "Do not roleplay as candidate.",
  "Respond in English only.",
].join(" ");

export default function InterviewAttemptPage() {
  const { jobInterviewId } = useParams<{ jobInterviewId: string }>();
  const jobInterviewIdNum = Number(jobInterviewId);
  const searchParams = useSearchParams();
  const jobApplicationId = Number(searchParams.get("applicationId"));

  const router = useRouter();
  const { user, role } = useAuth();

  const [stage, setStage] = useState<Stage>("permission");
  const initialTurnState: TurnState = {
    phase: "TRANSITION",
    changedAt: Date.now(),
  };

  const [turn, dispatchTurn] = useReducer(turnReducer, initialTurnState);
  const turnPhaseRef = useRef<TurnPhase>(initialTurnState.phase);
  const stageRef = useRef<Stage>("permission");

  const [interviewMeta, setInterviewMeta] = useState<InterviewMeta | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [interviewStartTime, setInterviewStartTime] = useState<Date | null>(null);
  const [interviewSecondsLeft, setInterviewSecondsLeft] = useState(0);

  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessBlocked, setAccessBlocked] = useState<AccessBlockReason>(null);
  const [accessMessage, setAccessMessage] = useState(
    "This interview link is not valid for your account.",
  );
  const [hasExistingAttempt, setHasExistingAttempt] = useState(false);
  const [startingInterview, setStartingInterview] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    message: string;
    redirectTo?: string;
  } | null>(null);

  const instructionVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const localAnalyserRef = useRef<AnalyserNode | null>(null);
  const remoteAnalyserRef = useRef<AnalyserNode | null>(null);
  const localArrayRef = useRef<Uint8Array | null>(null);
  const remoteArrayRef = useRef<Uint8Array | null>(null);

  const localRafRef = useRef<number | null>(null);
  const remoteRafRef = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const integritySaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const localLastSpeechRef = useRef(0);
  const remoteLastSpeechRef = useRef(0);
  const remoteSpeechActiveRef = useRef(false);
  const localSpeechActiveRef = useRef(false);
  const localSpeechStartedAtRef = useRef(0);
  const aiLastEndedAtRef = useRef(0);
  const awaitingCandidateTranscriptRef = useRef(false);
  const transcriptTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const conclusionReadyAtRef = useRef(0);
  const conclusionForceEndTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const aiDoneFallbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queuedResponseTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const firstQuestionSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const firstQuestionAudioStartedRef = useRef(false);
  const startInFlightRef = useRef(false);
  const handlingAiCompletionRef = useRef(false);
  const handlingCandidateTranscriptRef = useRef(false);
  const lastHandledAiResponseIdRef = useRef<string | null>(null);
  const lastCandidateTranscriptRef = useRef("");
  const lastCandidateTranscriptAtRef = useRef(0);

  const startedRef = useRef(false);
  const endedRef = useRef(false);
  const finalizingRef = useRef(false);
  const firstQuestionGateRef = useRef(false);
  const firstQuestionSpokenRef = useRef(false);
  const waitingFinalAnswerRef = useRef(false);
  const finalizeAfterConclusionRef = useRef(false);
  const followupPendingRef = useRef(false);
  const followupAskedRef = useRef(false);
  const conclusionAttemptsRef = useRef(0);
  const conclusionRequestedRef = useRef(false);
  const finalQuestionClarifyAttemptsRef = useRef(0);

  const aiResponseBufferRef = useRef("");
  const aiResponseActiveRef = useRef<
    "seed" | "question" | "followup" | "clarify" | "conclusion" | null
  >(null);
  const aiRepairCountRef = useRef(0);
  const aiQuestionCountRef = useRef(0);
  const interviewQuestionTargetRef = useRef(5);
  const candidateAnswerCountRef = useRef(0);
  const nextSequenceRef = useRef(0);
  const responseInFlightRef = useRef(false);
  const aiTurnLockedRef = useRef(false);
  const interviewEndingRef = useRef(false);
  const authTokenRef = useRef<string | null>(null);
  const lastPersistSignatureRef = useRef<{ at: number; key: string }>({
    at: 0,
    key: "",
  });

  const integrityRef = useRef({
    fullscreen_exits: 0,
    tab_switches: 0,
    mic_disabled_count: 0,
    cam_disabled_count: 0,
  });

  const currentQuestion = useMemo(() => {
    const lastAi = [...messages].reverse().find((m) => m.role === "ai");
    return lastAi?.content ?? null;
  }, [messages]);

  const safeSetPhase = useCallback((phase: TurnPhase) => {
    dispatchTurn({ type: "SET_PHASE", phase });
  }, []);

  useEffect(() => {
    turnPhaseRef.current = turn.phase;
  }, [turn.phase]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    authTokenRef.current = null;
  }, [user?.id]);

  const appendMessage = useCallback((roleValue: Role, content: string) => {
    setMessages((prev) => [...prev, { role: roleValue, content }]);
  }, []);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (authTokenRef.current) return authTokenRef.current;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token ?? null;
    authTokenRef.current = token;
    return token;
  }, []);

  const sendRealtimeEvent = useCallback((payload: Record<string, unknown>) => {
    const dc = dataChannelRef.current;
    if (!dc || dc.readyState !== "open") return false;
    dc.send(JSON.stringify({ event_id: createEventId("evt"), ...payload }));
    return true;
  }, []);

  const persistMirrorTurn = useCallback(
    async (roleValue: Role, content: string) => {
      if (!user?.id || !jobInterviewIdNum || !jobApplicationId) return;
      const now = Date.now();
      const signature = `${roleValue}:${content}`;
      if (
        lastPersistSignatureRef.current.key === signature &&
        now - lastPersistSignatureRef.current.at < 300
      ) {
        return;
      }
      lastPersistSignatureRef.current = { at: now, key: signature };

      const seq = ++nextSequenceRef.current;
      try {
        const token = await getAccessToken();
        if (!token) return;

        const payload = JSON.stringify({
          candidate_id: user.id,
          job_interview_id: jobInterviewIdNum,
          job_application_id: jobApplicationId,
          role: roleValue,
          content,
          sequence_no: seq,
        });

        let ok = false;
        for (let i = 0; i < 3; i += 1) {
          try {
            const res = await fetch("/api/interview/realtime/mirror", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: payload,
            });
            if (res.ok) {
              ok = true;
              break;
            }
          } catch {
            // retry
          }
          if (i < 2) {
            await new Promise((r) => setTimeout(r, 180));
          }
        }
        if (!ok && stageRef.current === "interview") {
          setNotice("Network is unstable. Some transcript sync is delayed.");
        }
      } catch {
        // Non-blocking write path by design.
      }
    },
    [getAccessToken, jobApplicationId, jobInterviewIdNum, user?.id],
  );

  const persistIntegrity = useCallback(() => {
    if (!startedRef.current || endedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
    }

    integritySaveTimeoutRef.current = setTimeout(async () => {
      try {
        const token = await getAccessToken();
        if (!token || !user?.id || !jobInterviewIdNum) return;

        await fetch("/api/interview/integrity", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            candidate_id: user.id,
            job_interview_id: jobInterviewIdNum,
            ...integrityRef.current,
          }),
        });
      } catch {
        // Best effort telemetry.
      }
    }, 800);
  }, [getAccessToken, jobInterviewIdNum, user?.id]);

  const flushIntegrity = useCallback(async () => {
    if (!startedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
      integritySaveTimeoutRef.current = null;
    }

    try {
      const token = await getAccessToken();
      if (!token || !user?.id || !jobInterviewIdNum) return;

      await fetch("/api/interview/integrity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          candidate_id: user.id,
          job_interview_id: jobInterviewIdNum,
          ...integrityRef.current,
        }),
      });
    } catch {
      // Final flush best effort.
    }
  }, [getAccessToken, jobInterviewIdNum, user?.id]);

  const clearRealtime = useCallback(async () => {
    if (transcriptTimeoutRef.current) {
      clearTimeout(transcriptTimeoutRef.current);
      transcriptTimeoutRef.current = null;
    }
    if (conclusionForceEndTimeoutRef.current) {
      clearTimeout(conclusionForceEndTimeoutRef.current);
      conclusionForceEndTimeoutRef.current = null;
    }
    if (aiDoneFallbackTimeoutRef.current) {
      clearTimeout(aiDoneFallbackTimeoutRef.current);
      aiDoneFallbackTimeoutRef.current = null;
    }
    if (queuedResponseTimeoutRef.current) {
      clearTimeout(queuedResponseTimeoutRef.current);
      queuedResponseTimeoutRef.current = null;
    }
    if (firstQuestionSpeechTimeoutRef.current) {
      clearTimeout(firstQuestionSpeechTimeoutRef.current);
      firstQuestionSpeechTimeoutRef.current = null;
    }
    conclusionReadyAtRef.current = 0;
    conclusionAttemptsRef.current = 0;
    conclusionRequestedRef.current = false;
    finalQuestionClarifyAttemptsRef.current = 0;
    firstQuestionAudioStartedRef.current = false;
    followupPendingRef.current = false;
    followupAskedRef.current = false;
    responseInFlightRef.current = false;
    aiTurnLockedRef.current = false;
    interviewEndingRef.current = false;
    handlingAiCompletionRef.current = false;
    lastHandledAiResponseIdRef.current = null;
    awaitingCandidateTranscriptRef.current = false;
    aiResponseBufferRef.current = "";
    startInFlightRef.current = false;

    if (localRafRef.current) cancelAnimationFrame(localRafRef.current);
    if (remoteRafRef.current) cancelAnimationFrame(remoteRafRef.current);
    localRafRef.current = null;
    remoteRafRef.current = null;

    dataChannelRef.current?.close();
    dataChannelRef.current = null;

    pcRef.current?.getSenders().forEach((sender) => sender.track?.stop());
    pcRef.current?.close();
    pcRef.current = null;

    if (remoteAudioRef.current) {
      remoteAudioRef.current.pause();
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }

    localAnalyserRef.current = null;
    remoteAnalyserRef.current = null;
    localArrayRef.current = null;
    remoteArrayRef.current = null;

    if (audioContextRef.current) {
      await audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, []);

  const cleanup = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    await clearRealtime();

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }
  }, [clearRealtime]);

  const endInterviewFlow = useCallback(
    async (forceEnd = false) => {
      if (interviewEndingRef.current) return;
      interviewEndingRef.current = true;
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      endedRef.current = true;
      aiTurnLockedRef.current = false;
      responseInFlightRef.current = false;
      if (queuedResponseTimeoutRef.current) {
        clearTimeout(queuedResponseTimeoutRef.current);
        queuedResponseTimeoutRef.current = null;
      }
      sendRealtimeEvent({ type: "response.cancel" });
      if (remoteAudioRef.current) {
        remoteAudioRef.current.pause();
        remoteAudioRef.current.srcObject = null;
      }
      setStage("finalizing");

      try {
        await flushIntegrity();

        const {
          data: { session },
        } = await supabase.auth.getSession();

        const token = session?.access_token;
        if (token && user?.id && jobInterviewIdNum && jobApplicationId) {
          const endRes = await fetch("/api/interview/end", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              candidate_id: user.id,
              job_interview_id: jobInterviewIdNum,
              job_application_id: jobApplicationId,
              force_end: forceEnd,
            }),
          });

          if (!endRes.ok && !forceEnd) {
            await fetch("/api/interview/end", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                candidate_id: user.id,
                job_interview_id: jobInterviewIdNum,
                job_application_id: jobApplicationId,
                force_end: true,
              }),
            });
          }
        }
      } catch {
        // Continue redirect even if end call fails.
      } finally {
        await cleanup();
        router.replace("/dashboard/candidate/interviews");
      }
    },
    [
      cleanup,
      flushIntegrity,
      interviewEndingRef,
      jobApplicationId,
      jobInterviewIdNum,
      router,
      sendRealtimeEvent,
      user?.id,
    ],
  );

  const requestPermissions = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: "user" },
      });

      streamRef.current = stream;

      stream.getAudioTracks().forEach((track) => {
        track.onmute = () => {
          integrityRef.current.mic_disabled_count += 1;
          persistIntegrity();
        };
        track.onended = () => {
          integrityRef.current.mic_disabled_count += 1;
          persistIntegrity();
        };
      });

      stream.getVideoTracks().forEach((track) => {
        track.onmute = () => {
          integrityRef.current.cam_disabled_count += 1;
          persistIntegrity();
        };
        track.onended = () => {
          integrityRef.current.cam_disabled_count += 1;
          persistIntegrity();
        };
      });

      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }

      setPermissionError(null);
      setStage("instructions");
    } catch {
      setPermissionError(
        "Camera and microphone access are required to continue with realtime voice interview.",
      );
    }
  }, [persistIntegrity]);

  const startTimer = useCallback(
    (startISO: string, durationMin?: number | null) => {
      const effectiveDurationMin = Number(durationMin || interviewMeta?.durationMin || 0);
      if (!effectiveDurationMin || effectiveDurationMin <= 0) return;
      const start = new Date(startISO).getTime();
      if (Number.isNaN(start)) return;

      const totalSeconds = effectiveDurationMin * 60;

      const tick = () => {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        const remaining = totalSeconds - elapsed;

        if (remaining <= 0) {
          setInterviewSecondsLeft(0);
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          void endInterviewFlow(true);
          return;
        }

        setInterviewSecondsLeft(remaining);
      };

      tick();
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(tick, 1000);
    },
    [endInterviewFlow, interviewMeta?.durationMin],
  );

  const ensureAudioPlaybackReady = useCallback(async () => {
    const ctx = new AudioContext();
    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      if (ctx.state !== "running") {
        throw new Error("Audio playback is blocked by browser settings.");
      }
    } finally {
      await ctx.close().catch(() => { });
    }
  }, []);

  const sendResponseCreate = useCallback(
    (instructions?: string, options?: { delayMs?: number; immediate?: boolean }) => {
      if (endedRef.current || finalizingRef.current) return false;
      if (conclusionRequestedRef.current && aiResponseActiveRef.current !== "conclusion") {
        return false;
      }
      const questionTarget = resolveQuestionTarget(
        interviewMeta?.totalQuestions,
        interviewQuestionTargetRef.current,
      );
      // Hard gate: once the question limit is reached, only "conclusion" and
      // "clarify" (re-ask same question) are allowed through. Everything else
      // — including followups and new questions — is blocked.
      const isOverLimit =
        interviewQuestionTargetRef.current > 0 &&
        aiQuestionCountRef.current >= questionTarget;
      const isAllowedPastLimit =
        aiResponseActiveRef.current === "conclusion" ||
        aiResponseActiveRef.current === "clarify";
      if (isOverLimit && !isAllowedPastLimit) {
        return false;
      }
      if (responseInFlightRef.current || aiTurnLockedRef.current) return false;

      aiTurnLockedRef.current = true;
      responseInFlightRef.current = true;
      aiResponseBufferRef.current = "";
      safeSetPhase("AI_THINKING");

      const dispatch = () => {
        if (endedRef.current || finalizingRef.current) {
          aiTurnLockedRef.current = false;
          responseInFlightRef.current = false;
          return;
        }
        const sent = sendRealtimeEvent({
          type: "response.create",
          response: {
            modalities: ["text", "audio"],
            ...(instructions ? { instructions } : {}),
          },
        });
        if (!sent) {
          aiTurnLockedRef.current = false;
          responseInFlightRef.current = false;
          setNotice("Connection interrupted. Please check your internet and continue.");
        }
      };

      if (queuedResponseTimeoutRef.current) {
        clearTimeout(queuedResponseTimeoutRef.current);
        queuedResponseTimeoutRef.current = null;
      }

      const delayMs =
        options?.immediate === true
          ? 0
          : Math.max(0, options?.delayMs ?? AI_RESPONSE_DELAY_MS);
      if (delayMs === 0) {
        dispatch();
      } else {
        queuedResponseTimeoutRef.current = setTimeout(() => {
          queuedResponseTimeoutRef.current = null;
          dispatch();
        }, delayMs);
      }

      return true;
    },
    [interviewMeta?.totalQuestions, safeSetPhase, sendRealtimeEvent],
  );

  /**
   * Sends a session.update to override the AI model's instructions with
   * "interview is over — do not ask any more questions". This is the only
   * reliable way to stop the model from autonomously generating new questions
   * after the limit is reached, since client-side guards only block our own
   * sendResponseCreate calls.
   */
  const lockSessionToConclusion = useCallback(() => {
    sendRealtimeEvent({
      type: "session.update",
      session: {
        instructions: [
          "The interview is now complete. All questions have been asked.",
          "Do NOT ask any more interview questions under any circumstances.",
          "Do NOT continue the interview.",
          "Wait silently. You will be given an explicit instruction to deliver a closing statement.",
        ].join(" "),
      },
    });
  }, [sendRealtimeEvent]);


  const requestConclusionStatement = useCallback(() => {
    if (endedRef.current || finalizingRef.current) return false;
    if (
      conclusionRequestedRef.current &&
      (responseInFlightRef.current ||
        aiResponseActiveRef.current === "conclusion" ||
        finalizeAfterConclusionRef.current)
    ) {
      return true;
    }
    conclusionRequestedRef.current = true;
    waitingFinalAnswerRef.current = false;
    followupPendingRef.current = false;
    followupAskedRef.current = false;
    aiResponseActiveRef.current = "conclusion";
    const sent = sendResponseCreate(
      `${HARD_INTERVIEWER_MODE} The interview is complete. Say one short professional closing statement in English, thank the candidate, and state the interview has concluded. Do not ask any question.`,
    );
    if (!sent) {
      aiResponseActiveRef.current = null;
      return false;
    }
    return true;
  }, [sendResponseCreate]);

  const requestDepthFollowup = useCallback(
    (candidateAnswer: string) => {
      // Hard limit check — second line of defense independent of sendResponseCreate.
      const questionTarget = resolveQuestionTarget(
        interviewMeta?.totalQuestions,
        interviewQuestionTargetRef.current,
      );
      if (
        interviewQuestionTargetRef.current > 0 &&
        aiQuestionCountRef.current >= questionTarget
      ) {
        // Limit already reached — request conclusion instead of followup.
        return requestConclusionStatement();
      }
      aiResponseActiveRef.current = "followup";
      const sent = sendResponseCreate(
        `${HARD_INTERVIEWER_MODE} Candidate answer: "${candidateAnswer}". Previous question: "${currentQuestion || ""}". Ask exactly one concise in-depth follow-up that probes specifics, impact, trade-offs, or decisions from this exact answer. Do not change topic.`,
      );
      if (!sent) {
        aiResponseActiveRef.current = null;
        return false;
      }
      return true;
    },
    [currentQuestion, interviewMeta?.totalQuestions, requestConclusionStatement, sendResponseCreate],
  );

  const askForClarifiedAnswer = useCallback(
    (reason: string) => {
      awaitingCandidateTranscriptRef.current = false;
      if (transcriptTimeoutRef.current) {
        clearTimeout(transcriptTimeoutRef.current);
        transcriptTimeoutRef.current = null;
      }

      aiResponseActiveRef.current = "clarify";
      aiRepairCountRef.current = 0;
      const sent = sendResponseCreate(
        `${HARD_INTERVIEWER_MODE} The candidate's latest answer was not clear enough (${reason}). Re-ask the same question in one concise line and request a specific example. Do not change topic. Current question: ${currentQuestion || "Please answer the previous question with details."}`,
      );
      if (!sent) {
        aiResponseActiveRef.current = null;
      }
    },
    [currentQuestion, sendResponseCreate],
  );

  const handleCandidateTranscript = useCallback(
    async (text: string) => {
      if (handlingCandidateTranscriptRef.current) {
        return;
      }
      const normalized = normalizeSpeechText(text);
      const wasAwaitingTranscript = awaitingCandidateTranscriptRef.current;
      let shouldProcessTranscript =
        wasAwaitingTranscript || waitingFinalAnswerRef.current;

      if (!shouldProcessTranscript) {
        const canRecoverUnawaitedTranscript =
          Boolean(normalized) &&
          stageRef.current === "interview" &&
          firstQuestionSpokenRef.current &&
          !endedRef.current &&
          !finalizingRef.current &&
          turnPhaseRef.current !== "AI_SPEAKING" &&
          !responseInFlightRef.current;

        if (!canRecoverUnawaitedTranscript) {
          return;
        }
        shouldProcessTranscript = true;
      }

      handlingCandidateTranscriptRef.current = true;

      try {
        const questionTarget = resolveQuestionTarget(
          interviewMeta?.totalQuestions,
          interviewQuestionTargetRef.current,
        );
        const inFinalQuestionGate =
          aiQuestionCountRef.current >= questionTarget || waitingFinalAnswerRef.current;

        if (!normalized) {
          if (inFinalQuestionGate) {
            if (
              finalQuestionClarifyAttemptsRef.current < MAX_FINAL_QUESTION_CLARIFY_ATTEMPTS
            ) {
              finalQuestionClarifyAttemptsRef.current += 1;
              askForClarifiedAnswer("no usable speech detected");
            } else {
              awaitingCandidateTranscriptRef.current = false;
              if (transcriptTimeoutRef.current) {
                clearTimeout(transcriptTimeoutRef.current);
                transcriptTimeoutRef.current = null;
              }
              const sent = requestConclusionStatement();
              if (!sent) return;
            }
            return;
          }
          if (awaitingCandidateTranscriptRef.current || waitingFinalAnswerRef.current) {
            askForClarifiedAnswer("no usable speech detected");
          }
          return;
        }

        appendMessage("candidate", normalized);
        candidateAnswerCountRef.current += 1;
        await persistMirrorTurn("candidate", normalized);

        const meaningful = isMeaningfulAnswer(normalized);
        const strongAnswer = meaningful && normalized.length > 80;
        if (!meaningful) {
          if (inFinalQuestionGate) {
            if (
              finalQuestionClarifyAttemptsRef.current < MAX_FINAL_QUESTION_CLARIFY_ATTEMPTS
            ) {
              finalQuestionClarifyAttemptsRef.current += 1;
              askForClarifiedAnswer("answer too brief or unclear");
            } else {
              awaitingCandidateTranscriptRef.current = false;
              if (transcriptTimeoutRef.current) {
                clearTimeout(transcriptTimeoutRef.current);
                transcriptTimeoutRef.current = null;
              }
              const sent = requestConclusionStatement();
              if (!sent) return;
            }
            return;
          }
          if (awaitingCandidateTranscriptRef.current || waitingFinalAnswerRef.current) {
            askForClarifiedAnswer("answer too brief or unclear");
          }
          return;
        }

        awaitingCandidateTranscriptRef.current = false;
        if (transcriptTimeoutRef.current) {
          clearTimeout(transcriptTimeoutRef.current);
          transcriptTimeoutRef.current = null;
        }

        // Always check conclusion FIRST — before any followup logic.
        // This ensures the last answer always ends the interview, not triggers a followup.
        if (inFinalQuestionGate) {
          finalQuestionClarifyAttemptsRef.current = 0;
          followupPendingRef.current = false;
          followupAskedRef.current = false;
          const sent = requestConclusionStatement();
          if (!sent) return;
          return;
        }

        if (followupPendingRef.current && !followupAskedRef.current) {
          if (strongAnswer) {
            const sent = requestDepthFollowup(normalized);
            if (sent) {
              followupAskedRef.current = true;
            }
            return;
          }
          followupPendingRef.current = false;
          followupAskedRef.current = false;
        }

        aiResponseActiveRef.current = "question";
        aiRepairCountRef.current = 0;
        const sent = sendResponseCreate(
          `${HARD_INTERVIEWER_MODE} Candidate answer: "${normalized}". Previous question: "${currentQuestion || ""}". Ask the next best role-relevant question connected to this answer. Keep continuity natural and avoid abrupt topic jumps.`,
        );
        if (!sent) {
          aiResponseActiveRef.current = null;
          return;
        }

        followupPendingRef.current = true;
        followupAskedRef.current = false;
      } finally {
        handlingCandidateTranscriptRef.current = false;
      }
    },
    [
      appendMessage,
      askForClarifiedAnswer,
      currentQuestion,
      interviewMeta?.totalQuestions,
      persistMirrorTurn,
      requestConclusionStatement,
      requestDepthFollowup,
      sendResponseCreate,
    ],
  );

  const handleAiTranscriptCompleted = useCallback(async (responseId?: string) => {
    if (handlingAiCompletionRef.current) return;
    if (responseId && lastHandledAiResponseIdRef.current === responseId) return;

    handlingAiCompletionRef.current = true;
    const raw = aiResponseBufferRef.current.trim();
    if (!raw) {
      aiTurnLockedRef.current = false;
      responseInFlightRef.current = false;
      handlingAiCompletionRef.current = false;
      if (responseId) {
        lastHandledAiResponseIdRef.current = responseId;
      }
      return;
    }

    try {
      responseInFlightRef.current = false;
      if (aiResponseActiveRef.current === "seed") {
        const err = validateQuestionText(raw);
        if (err) {
          if (aiRepairCountRef.current < 1) {
            aiRepairCountRef.current += 1;
            const sent = sendResponseCreate(
              "Repair this output into exactly one concise interview question in English only. Return question text only.",
            );
            if (!sent) {
              aiResponseActiveRef.current = null;
            }
            return;
          }

          const roleContext = interviewMeta?.jobTitle
            ? ` for the ${interviewMeta.jobTitle} role`
            : "";
          const fallbackSeed =
            `Could you introduce yourself briefly and share one project most relevant${roleContext}?`;
          setMessages((prev) => {
            if (prev.length === 0) return [{ role: "ai", content: fallbackSeed }];
            const last = prev[prev.length - 1];
            if (last.role === "ai") {
              return [...prev.slice(0, -1), { role: "ai", content: fallbackSeed }];
            }
            return [...prev, { role: "ai", content: fallbackSeed }];
          });
          await persistMirrorTurn("ai", fallbackSeed);
          if (aiQuestionCountRef.current === 0) {
            aiQuestionCountRef.current = 1;
          }
          followupPendingRef.current = true;
          followupAskedRef.current = false;
          aiResponseActiveRef.current = null;
          aiResponseBufferRef.current = "";
          return;
        }

        // Keep the "Current Question" bar aligned with what AI actually spoke first.
        setMessages((prev) => {
          if (prev.length === 0) return [{ role: "ai", content: raw }];
          const last = prev[prev.length - 1];
          if (last.role === "ai") {
            return [...prev.slice(0, -1), { role: "ai", content: raw }];
          }
          return [...prev, { role: "ai", content: raw }];
        });

        if (aiQuestionCountRef.current === 0) {
          aiQuestionCountRef.current = 1;
        }
        aiRepairCountRef.current = 0;
        followupPendingRef.current = true;
        followupAskedRef.current = false;
        aiResponseActiveRef.current = null;
        aiResponseBufferRef.current = "";
        return;
      }

      if (aiResponseActiveRef.current === "conclusion") {
        appendMessage("ai", raw);
        await persistMirrorTurn("ai", raw);
        conclusionAttemptsRef.current = 0;
        followupPendingRef.current = false;
        followupAskedRef.current = false;
        const waitMs = estimateConclusionPlaybackMs(raw);
        conclusionReadyAtRef.current = Date.now() + waitMs;
        if (conclusionForceEndTimeoutRef.current) {
          clearTimeout(conclusionForceEndTimeoutRef.current);
        }
        conclusionForceEndTimeoutRef.current = setTimeout(() => {
          if (endedRef.current || finalizingRef.current || interviewEndingRef.current) return;
          void endInterviewFlow(false);
        }, waitMs + 1200);
        aiResponseBufferRef.current = "";
        aiResponseActiveRef.current = null;
        finalizeAfterConclusionRef.current = true;
        return;
      }

      const activeType = aiResponseActiveRef.current;
      if (!activeType) {
        aiResponseBufferRef.current = "";
        return;
      }

      const countAsMainQuestion = aiResponseActiveRef.current === "question";
      const countAsFollowup = aiResponseActiveRef.current === "followup";
      const countAsClarify = aiResponseActiveRef.current === "clarify";
      const isQuestionTurn = countAsMainQuestion || countAsFollowup;

      const questionTarget = resolveQuestionTarget(
        interviewMeta?.totalQuestions,
        interviewQuestionTargetRef.current,
      );
      if (isQuestionTurn && aiQuestionCountRef.current >= questionTarget) {
        aiResponseBufferRef.current = "";
        aiResponseActiveRef.current = null;
        if (!finalizeAfterConclusionRef.current && !endedRef.current && !finalizingRef.current) {
          requestConclusionStatement();
        }
        return;
      }

      const validationError = validateQuestionText(raw);
      if (validationError && aiRepairCountRef.current < 1) {
        aiRepairCountRef.current += 1;
        const sent = sendResponseCreate(
          `${HARD_INTERVIEWER_MODE} Rewrite your prior output into one valid interviewer question ending with a question mark.`,
        );
        if (!sent) {
          aiResponseActiveRef.current = null;
        }
        return;
      }

      if (validationError) {
        const roleContext = interviewMeta?.jobTitle
          ? ` relevant to the ${interviewMeta.jobTitle} role`
          : " relevant to this role";
        const fallback = `Could you walk me through a recent project and your specific contributions${roleContext}?`;
        appendMessage("ai", fallback);
        if (countAsMainQuestion) {
          aiQuestionCountRef.current += 1;
          finalQuestionClarifyAttemptsRef.current = 0;
        }
        // Check limit AFTER incrementing — same pattern as the happy path below.
        if (aiQuestionCountRef.current >= questionTarget) {
          waitingFinalAnswerRef.current = true;
          followupPendingRef.current = false;
          followupAskedRef.current = false;
        } else {
          if (countAsMainQuestion) {
            followupPendingRef.current = true;
            followupAskedRef.current = false;
          } else if (countAsFollowup) {
            followupPendingRef.current = true;
            followupAskedRef.current = true;
          }
        }
        await persistMirrorTurn("ai", fallback);
        aiResponseBufferRef.current = "";
        aiResponseActiveRef.current = null;
        return;
      }

      appendMessage("ai", raw);
      if (countAsMainQuestion) {
        aiQuestionCountRef.current += 1;
        finalQuestionClarifyAttemptsRef.current = 0;
      }
      if (aiQuestionCountRef.current >= questionTarget) {
        // Limit reached — immediately lock the AI model via session.update so it
        // cannot autonomously generate more questions. This is the critical fix:
        // client-side guards only block our sendResponseCreate calls, but the
        // model can still respond on its own without this lock.
        lockSessionToConclusion();
        waitingFinalAnswerRef.current = true;
        followupPendingRef.current = false;
        followupAskedRef.current = false;
      } else {
        // Limit not yet reached — allow followup on the next candidate answer.
        if (countAsMainQuestion) {
          followupPendingRef.current = true;
          followupAskedRef.current = false;
        } else if (countAsFollowup) {
          followupPendingRef.current = true;
          followupAskedRef.current = true;
        }
      }
      await persistMirrorTurn("ai", raw);

      aiResponseBufferRef.current = "";
      aiResponseActiveRef.current = null;
    } finally {
      aiTurnLockedRef.current = false;
      responseInFlightRef.current = false;
      handlingAiCompletionRef.current = false;
      if (responseId) {
        lastHandledAiResponseIdRef.current = responseId;
      }
    }
  }, [
    appendMessage,
    endInterviewFlow,
    interviewMeta?.jobTitle,
    interviewMeta?.totalQuestions,
    lockSessionToConclusion,
    persistMirrorTurn,
    requestConclusionStatement,
    sendResponseCreate,
  ]);

  const commitUserTurnForTranscription = useCallback(() => {
    if (!firstQuestionSpokenRef.current || endedRef.current) return;
    if (awaitingCandidateTranscriptRef.current) return;
    if (turnPhaseRef.current === "AI_SPEAKING") return;

    const committed = sendRealtimeEvent({ type: "input_audio_buffer.commit" });
    if (!committed) {
      setNotice("Realtime commit failed. Please check your connection and continue.");
      return;
    }
    awaitingCandidateTranscriptRef.current = true;
    safeSetPhase("AI_THINKING");

    if (transcriptTimeoutRef.current) {
      clearTimeout(transcriptTimeoutRef.current);
    }
    transcriptTimeoutRef.current = setTimeout(() => {
      if (!awaitingCandidateTranscriptRef.current) return;
      if (turnPhaseRef.current === "USER_SPEAKING") {
        transcriptTimeoutRef.current = setTimeout(() => {
          if (!awaitingCandidateTranscriptRef.current) return;
          askForClarifiedAnswer("I could not hear a complete answer");
        }, 1800);
        return;
      }
      askForClarifiedAnswer("I could not hear a complete answer");
    }, TRANSCRIPT_WAIT_MS);
  }, [askForClarifiedAnswer, safeSetPhase, sendRealtimeEvent]);

  const attachEnergyDetectors = useCallback(() => {
    const localAnalyser = localAnalyserRef.current;
    const localData = localArrayRef.current;
    const remoteAnalyser = remoteAnalyserRef.current;
    const remoteData = remoteArrayRef.current;

    if (!localAnalyser || !localData || !remoteAnalyser || !remoteData) return;

    const localLoop = () => {
      const rms = getRms(localAnalyser, localData);
      const now = performance.now();
      const userAllowed =
        stageRef.current === "interview" && firstQuestionSpokenRef.current;

      const canCaptureUser =
        userAllowed &&
        now - aiLastEndedAtRef.current > AI_TO_USER_GRACE_MS;

      if (canCaptureUser && rms >= LOCAL_RMS_THRESHOLD) {
        localLastSpeechRef.current = now;

        if (!localSpeechActiveRef.current) {
          localSpeechActiveRef.current = true;
          localSpeechStartedAtRef.current = now;

          if (
            turnPhaseRef.current === "AI_SPEAKING" ||
            turnPhaseRef.current === "AI_THINKING"
          ) {
            if (now - aiLastEndedAtRef.current > 700) {
              const hadQueuedResponse = Boolean(queuedResponseTimeoutRef.current);
              if (queuedResponseTimeoutRef.current) {
                clearTimeout(queuedResponseTimeoutRef.current);
                queuedResponseTimeoutRef.current = null;
              }
              if (!hadQueuedResponse && responseInFlightRef.current) {
                sendRealtimeEvent({ type: "response.cancel" });
              }
              aiTurnLockedRef.current = false;
              responseInFlightRef.current = false;
              safeSetPhase("TRANSITION");
            }
          }

          safeSetPhase("USER_SPEAKING");
        }
      }

      if (
        localSpeechActiveRef.current &&
        now - localLastSpeechRef.current > LOCAL_SILENCE_MS
      ) {
        localSpeechActiveRef.current = false;
        const userSpeechMs = now - localSpeechStartedAtRef.current;
        if (userSpeechMs >= MIN_USER_SPEECH_MS) {
          commitUserTurnForTranscription();
        } else if (!endedRef.current && !finalizingRef.current) {
          safeSetPhase("USER_SILENT");
        }
      }

      localRafRef.current = requestAnimationFrame(localLoop);
    };

    const remoteLoop = () => {
      const rms = getRms(remoteAnalyser, remoteData);
      const now = performance.now();

      if (rms >= REMOTE_RMS_THRESHOLD) {
        remoteLastSpeechRef.current = now;

        if (!remoteSpeechActiveRef.current) {
          remoteSpeechActiveRef.current = true;
          if (firstQuestionGateRef.current) {
            firstQuestionAudioStartedRef.current = true;
            if (firstQuestionSpeechTimeoutRef.current) {
              clearTimeout(firstQuestionSpeechTimeoutRef.current);
              firstQuestionSpeechTimeoutRef.current = null;
            }
          }
          safeSetPhase("AI_SPEAKING");
        }
      }

      if (
        remoteSpeechActiveRef.current &&
        now - remoteLastSpeechRef.current > REMOTE_SILENCE_MS
      ) {
        remoteSpeechActiveRef.current = false;
        aiLastEndedAtRef.current = now;

        if (!endedRef.current && !finalizingRef.current) {
          if (firstQuestionGateRef.current) {
            firstQuestionGateRef.current = false;
            firstQuestionSpokenRef.current = true;
            if (firstQuestionSpeechTimeoutRef.current) {
              clearTimeout(firstQuestionSpeechTimeoutRef.current);
              firstQuestionSpeechTimeoutRef.current = null;
            }
          }

          if (turnPhaseRef.current === "AI_SPEAKING") {
            safeSetPhase("USER_SILENT");
          }

          if (finalizeAfterConclusionRef.current) {
            if (Date.now() >= conclusionReadyAtRef.current) {
              finalizeAfterConclusionRef.current = false;
              void endInterviewFlow(false);
            }
          }
        }
      }

      remoteRafRef.current = requestAnimationFrame(remoteLoop);
    };

    localRafRef.current = requestAnimationFrame(localLoop);
    remoteRafRef.current = requestAnimationFrame(remoteLoop);
  }, [
    commitUserTurnForTranscription,
    endInterviewFlow,
    safeSetPhase,
    sendRealtimeEvent,
  ]);

  const connectRealtime = useCallback(
    async (
      accessToken: string,
      seedQuestion: string,
      options?: { includeOpening?: boolean },
    ) => {
      if (!streamRef.current) throw new Error("Local media stream unavailable");

      const sessionPayload = JSON.stringify({
        candidate_id: user?.id,
        job_interview_id: jobInterviewIdNum,
        job_application_id: jobApplicationId,
      });

      let sessionData: any = null;
      let sessionErrorDetail = "Failed to create realtime session";
      for (let i = 0; i < 3; i += 1) {
        try {
          const sessionRes = await fetch("/api/interview/realtime/session", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: sessionPayload,
          });

          if (sessionRes.ok) {
            sessionData = await sessionRes.json();
            break;
          }

          try {
            const err = await sessionRes.json();
            sessionErrorDetail =
              err?.details || err?.error || sessionErrorDetail;
          } catch {
            // Keep last known detail.
          }
        } catch {
          sessionErrorDetail = "Network error while creating realtime session";
        }

        if (i < 2) {
          await new Promise((resolve) => setTimeout(resolve, 200 * (i + 1)));
        }
      }

      if (!sessionData) {
        throw new Error(sessionErrorDetail);
      }
      const ephemeralKey = sessionData?.client_secret?.value;
      if (!ephemeralKey) {
        throw new Error("Realtime token missing");
      }

      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      pc.onconnectionstatechange = () => {
        if (["failed", "closed", "disconnected"].includes(pc.connectionState)) {
          responseInFlightRef.current = false;
          if (!endedRef.current && stageRef.current === "interview") {
            setInfoModal({
              title: "Connection Interrupted",
              message: "Interview connection was interrupted. Please rejoin.",
              redirectTo: "/dashboard/candidate/interviews",
            });
          }
        }
      };

      streamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current as MediaStream);
      });

      const remoteReady = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("Remote audio timeout")), 9000);

        pc.ontrack = async (event) => {
          try {
            const [remoteStream] = event.streams;
            if (!remoteStream) return;

            const audioEl = new Audio();
            audioEl.autoplay = true;
            audioEl.srcObject = remoteStream;
            remoteAudioRef.current = audioEl;
            await audioEl.play();

            if (!audioContextRef.current) {
              audioContextRef.current = new AudioContext();
            }

            if (audioContextRef.current.state === "suspended") {
              await audioContextRef.current.resume();
            }

            const context = audioContextRef.current;
            const localSource = context.createMediaStreamSource(streamRef.current as MediaStream);
            const localAnalyser = context.createAnalyser();
            localAnalyser.fftSize = 1024;
            localSource.connect(localAnalyser);

            const remoteSource = context.createMediaStreamSource(remoteStream);
            const remoteAnalyser = context.createAnalyser();
            remoteAnalyser.fftSize = 1024;
            remoteSource.connect(remoteAnalyser);

            localAnalyserRef.current = localAnalyser;
            remoteAnalyserRef.current = remoteAnalyser;
            localArrayRef.current = new Uint8Array(localAnalyser.frequencyBinCount);
            remoteArrayRef.current = new Uint8Array(remoteAnalyser.frequencyBinCount);

            clearTimeout(timeout);
            resolve();
          } catch (err) {
            clearTimeout(timeout);
            reject(err instanceof Error ? err : new Error("Audio play failed"));
          }
        };
      });

      const channel = pc.createDataChannel("oai-events");
      dataChannelRef.current = channel;

      channel.onopen = () => {
        sendRealtimeEvent({
          type: "session.update",
          session: {
            modalities: ["text", "audio"],
            voice: "alloy",
            input_audio_transcription: { model: "gpt-4o-mini-transcribe" },
            turn_detection: {
              type: "server_vad",
              silence_duration_ms: 220,
              create_response: false,
            },
            instructions: sessionData.instructions,
          },
        });

        firstQuestionGateRef.current = true;
        firstQuestionSpokenRef.current = false;
        firstQuestionAudioStartedRef.current = false;
        aiTurnLockedRef.current = false;
        responseInFlightRef.current = false;
        aiResponseActiveRef.current = "seed";
        aiResponseBufferRef.current = "";
        aiRepairCountRef.current = 0;
        lastHandledAiResponseIdRef.current = null;
        if (firstQuestionSpeechTimeoutRef.current) {
          clearTimeout(firstQuestionSpeechTimeoutRef.current);
          firstQuestionSpeechTimeoutRef.current = null;
        }

        const includeOpening = Boolean(options?.includeOpening);
        const seedInstructions = includeOpening
          ? `${FIRST_TURN_MODE} Start with exactly one short kickoff line like "Let's begin your interview." Then ask this first interview question exactly as written. Output only these two lines and end on the question line.\nQuestion: ${seedQuestion}`
          : `${HARD_INTERVIEWER_MODE} Speak exactly this question and nothing else: ${seedQuestion}`;
        firstQuestionSpeechTimeoutRef.current = setTimeout(() => {
          if (
            endedRef.current ||
            finalizingRef.current ||
            !firstQuestionGateRef.current ||
            firstQuestionAudioStartedRef.current
          ) {
            return;
          }
          aiTurnLockedRef.current = false;
          responseInFlightRef.current = false;
          sendRealtimeEvent({ type: "response.cancel" });
          aiResponseActiveRef.current = "seed";
          const recovered = sendResponseCreate(seedInstructions, { immediate: true });
          if (!recovered) {
            setInfoModal({
              title: "Audio Start Failed",
              message:
                "Could not confirm AI audio for the opening question. Please rejoin the interview.",
              redirectTo: "/dashboard/candidate/interviews",
            });
          }
        }, FIRST_QUESTION_SPEECH_TIMEOUT_MS);

        sendResponseCreate(seedInstructions);
      };

      channel.onclose = () => {
        responseInFlightRef.current = false;
        if (!endedRef.current && stageRef.current === "interview") {
          setInfoModal({
            title: "Connection Lost",
            message: "Realtime connection dropped. Please rejoin the interview.",
            redirectTo: "/dashboard/candidate/interviews",
          });
        }
      };

      channel.onerror = () => {
        responseInFlightRef.current = false;
      };

      channel.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          const type = payload?.type as string | undefined;

          if (!type) return;

          if (
            type === "response.audio_transcript.delta" ||
            type === "response.output_text.delta"
          ) {
            aiResponseBufferRef.current += payload.delta || "";
          }

          if (
            type === "response.audio_transcript.done" ||
            type === "response.output_text.done"
          ) {
            if (payload.transcript) {
              aiResponseBufferRef.current = String(payload.transcript);
            }
            if (aiDoneFallbackTimeoutRef.current) {
              clearTimeout(aiDoneFallbackTimeoutRef.current);
            }
            const responseId = extractResponseId(payload);
            aiDoneFallbackTimeoutRef.current = setTimeout(() => {
              void handleAiTranscriptCompleted(responseId || undefined);
            }, 550);
          }

          if (type === "response.done") {
            if (aiDoneFallbackTimeoutRef.current) {
              clearTimeout(aiDoneFallbackTimeoutRef.current);
              aiDoneFallbackTimeoutRef.current = null;
            }
            const responseId = extractResponseId(payload);
            void handleAiTranscriptCompleted(responseId || undefined);
          }

          if (type === "response.failed" || type === "error") {
            const errorLike = (payload.error || payload) as Record<string, unknown>;
            const code = String(errorLike?.code || "").toLowerCase();
            const message = String(errorLike?.message || "").toLowerCase();
            const reason = String(errorLike?.reason || "").toLowerCase();
            const combined = `${code} ${message} ${reason}`;
            const failedActive = aiResponseActiveRef.current;

            const inUserTurn =
              awaitingCandidateTranscriptRef.current ||
              turnPhaseRef.current === "USER_SPEAKING" ||
              turnPhaseRef.current === "TRANSITION" ||
              turnPhaseRef.current === "AI_THINKING";

            const isExpectedCancel =
              combined.includes("cancel") ||
              combined.includes("aborted") ||
              combined.includes("interrupted") ||
              combined.includes("superseded");

            aiTurnLockedRef.current = false;
            responseInFlightRef.current = false;
            handlingAiCompletionRef.current = false;
            aiResponseActiveRef.current = null;

            if (failedActive === "conclusion" && !endedRef.current && !finalizingRef.current) {
              conclusionAttemptsRef.current += 1;
              if (conclusionAttemptsRef.current <= 2) {
                const retried = requestConclusionStatement();
                if (retried) return;
              }
              appendMessage("ai", "Thank you for your time today. This interview is now concluded.");
              finalizeAfterConclusionRef.current = true;
              conclusionReadyAtRef.current = Date.now() + 1500;
              return;
            }

            if (isExpectedCancel || inUserTurn) {
              return;
            }

            if (!endedRef.current && firstQuestionSpokenRef.current) {
              setNotice("Connection hiccup detected. Please continue your answer.");
            }
          }

          if (type === "conversation.item.input_audio_transcription.completed") {
            const transcript = normalizeSpeechText(String(payload.transcript || ""));
            const nowMs = Date.now();
            if (
              transcript &&
              transcript === lastCandidateTranscriptRef.current &&
              nowMs - lastCandidateTranscriptAtRef.current < DUPLICATE_TRANSCRIPT_WINDOW_MS
            ) {
              return;
            }
            if (transcript) {
              lastCandidateTranscriptRef.current = transcript;
              lastCandidateTranscriptAtRef.current = nowMs;
            }
            void handleCandidateTranscript(transcript);
          }
        } catch {
          // Ignore malformed advisory events.
        }
      };

      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);

      const sdpRes = await fetch(
        "https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2025-06-03",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${ephemeralKey}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp,
        },
      );

      if (!sdpRes.ok) {
        throw new Error("Failed to establish realtime peer connection");
      }

      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });

      await remoteReady;
      attachEnergyDetectors();
    },
    [
      appendMessage,
      attachEnergyDetectors,
      handleAiTranscriptCompleted,
      handleCandidateTranscript,
      jobApplicationId,
      jobInterviewIdNum,
      requestConclusionStatement,
      sendRealtimeEvent,
      sendResponseCreate,
      user?.id,
    ],
  );

  const startRealtimeInterview = useCallback(async () => {
    if (!user?.id || !jobApplicationId || !jobInterviewIdNum) return;
    if (startInFlightRef.current || stageRef.current === "interview") return;
    if (!isDesktopDevice()) {
      setInfoModal({
        title: "Desktop Required",
        message: "This interview can only run on desktop/laptop browsers.",
      });
      return;
    }

    startInFlightRef.current = true;
    setStartingInterview(true);
    try {
      await ensureAudioPlaybackReady();

      const token = await getAccessToken();
      if (!token) throw new Error("No auth token");

      const startRes = await fetch("/api/interview/start-or-resume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          candidate_id: user.id,
          job_interview_id: jobInterviewIdNum,
          job_application_id: jobApplicationId,
        }),
      });

      if (!startRes.ok) {
        const err = await startRes.json().catch(() => ({}));
        throw new Error(err?.error || "Failed to start interview");
      }

      const startData = await startRes.json();

      const stateRes = await fetch("/api/interview/realtime/state", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          candidate_id: user.id,
          job_interview_id: jobInterviewIdNum,
          job_application_id: jobApplicationId,
        }),
      });

      if (!stateRes.ok) {
        throw new Error("Could not verify interview state");
      }

      const state = await stateRes.json();
      if (Number(state.total_questions) > 0) {
        interviewQuestionTargetRef.current = Number(state.total_questions);
      }
      if (state.is_expired || state.status === "completed") {
        setInfoModal({
          title: "Interview Unavailable",
          message: "This interview attempt is already expired or completed.",
          redirectTo: "/dashboard/candidate/interviews",
        });
        return;
      }

      const history = (startData.messages || []) as Message[];
      if (history.length > 0) {
        setMessages(history.map((m) => ({ role: m.role, content: m.content })));
        const aiMessageCount = history.filter((m) => m.role === "ai").length;
        const candidateMessageCount = history.filter(
          (m) => m.role === "candidate",
        ).length;
        const backendMainAiCount = Number(state.main_ai_count || 0);
        aiQuestionCountRef.current =
          backendMainAiCount > 0
            ? backendMainAiCount
            : Math.min(aiMessageCount, candidateMessageCount + 1);
        candidateAnswerCountRef.current = candidateMessageCount;
        nextSequenceRef.current = history.length;
        followupPendingRef.current = true;
        followupAskedRef.current =
          candidateAnswerCountRef.current >= aiQuestionCountRef.current;
        const questionTarget = resolveQuestionTarget(
          interviewMeta?.totalQuestions,
          interviewQuestionTargetRef.current,
        );
        waitingFinalAnswerRef.current =
          aiQuestionCountRef.current >= questionTarget &&
          candidateAnswerCountRef.current < aiQuestionCountRef.current;
      } else {
        // Fresh start: do not prefill UI with seed text.
        // The bar should reflect what AI actually speaks via realtime transcript.
        setMessages([]);
        aiQuestionCountRef.current = 0;
        candidateAnswerCountRef.current = 0;
        nextSequenceRef.current = 0;
        followupPendingRef.current = false;
        followupAskedRef.current = false;
        waitingFinalAnswerRef.current = false;
      }

      const repairedStart = state.start_time || startData.start_time || new Date().toISOString();
      setInterviewStartTime(new Date(repairedStart));
      startTimer(
        repairedStart,
        Number(state.time_limit_min || interviewMeta?.durationMin || 0),
      );

      startedRef.current = true;
      endedRef.current = false;
      finalizingRef.current = false;
      interviewEndingRef.current = false;
      finalizeAfterConclusionRef.current = false;
      conclusionRequestedRef.current = false;
      finalQuestionClarifyAttemptsRef.current = 0;
      conclusionReadyAtRef.current = 0;
      conclusionAttemptsRef.current = 0;
      if (conclusionForceEndTimeoutRef.current) {
        clearTimeout(conclusionForceEndTimeoutRef.current);
        conclusionForceEndTimeoutRef.current = null;
      }

      setStage("interview");

      if (liveVideoRef.current && streamRef.current) {
        liveVideoRef.current.srcObject = streamRef.current;
        await liveVideoRef.current.play().catch(() => { });
      }

      const lastAiQuestion = [...history].reverse().find((m) => m.role === "ai");
      const seedQuestion =
        history.length > 0
          ? String(lastAiQuestion?.content || "")
          : String(startData.question || "");

      if (!seedQuestion) {
        throw new Error("Missing first interview question");
      }

      const isResume = Boolean(startData?.resumed);
      await connectRealtime(token, seedQuestion, {
        includeOpening: !isResume,
      });
    } catch (err) {
      await clearRealtime();
      setInfoModal({
        title: "Realtime Setup Failed",
        message:
          err instanceof Error
            ? err.message
            : "Could not initialize realtime voice interview.",
      });
      safeSetPhase("TRANSITION");
    } finally {
      startInFlightRef.current = false;
      setStartingInterview(false);
    }
  }, [
    clearRealtime,
    ensureAudioPlaybackReady,
    getAccessToken,
    connectRealtime,
    interviewEndingRef,
    jobApplicationId,
    jobInterviewIdNum,
    safeSetPhase,
    interviewMeta?.durationMin,
    interviewMeta?.totalQuestions,
    startTimer,
    user?.id,
  ]);

  const endInterview = useCallback(() => {
    if (finalizingRef.current) return;
    setShowEndConfirm(true);
  }, []);

  useEffect(() => {
    if (!user) return;

    const runAccessCheck = async () => {
      if (role !== "candidate") {
        setAccessBlocked("forbidden_role");
        setAccessMessage("This interview is only accessible to candidates.");
        setCheckingAccess(false);
        return;
      }

      if (!jobApplicationId || !jobInterviewIdNum) {
        setAccessBlocked("invalid");
        setAccessMessage("Invalid interview link.");
        setCheckingAccess(false);
        return;
      }

      const { data, error } = await supabase
        .from("job_application")
        .select(
          `
            id,
            application_status,
            candidate_id,
            job_posting (
              title,
              job_interview (
                id,
                title,
                interview_type,
                difficulty_level,
                total_questions,
                time_limit_min
              )
            )
          `,
        )
        .eq("id", jobApplicationId)
        .single();

      if (error || !data) {
        setAccessBlocked("invalid");
        setAccessMessage("Application not found.");
        setCheckingAccess(false);
        return;
      }

      if (data.candidate_id !== user.id) {
        setAccessBlocked("invalid");
        setAccessMessage("Unauthorized access.");
        setCheckingAccess(false);
        return;
      }

      const postingRaw = data.job_posting;
      const posting = Array.isArray(postingRaw) ? postingRaw[0] : postingRaw;
      const interviewRaw = posting?.job_interview;
      const interview = Array.isArray(interviewRaw) ? interviewRaw[0] : interviewRaw;
      if (!interview || Number(interview.id) !== jobInterviewIdNum) {
        setAccessBlocked("invalid");
        setAccessMessage("Invalid interview for this application.");
        setCheckingAccess(false);
        return;
      }

      setInterviewMeta({
        jobTitle: posting?.title || "",
        interviewTitle: interview.title,
        interviewType: interview.interview_type,
        difficulty: interview.difficulty_level,
        totalQuestions: interview.total_questions,
        durationMin: interview.time_limit_min,
      });
      if (Number(interview.total_questions) > 0) {
        interviewQuestionTargetRef.current = Number(interview.total_questions);
      }

      if (data.application_status !== "shortlisted") {
        setAccessBlocked("not_shortlisted");
        setCheckingAccess(false);
        return;
      }

      const { data: attempt } = await supabase
        .from("interview_attempt")
        .select("id")
        .eq("job_interview_id", jobInterviewIdNum)
        .eq("candidate_id", user.id)
        .maybeSingle();

      setHasExistingAttempt(Boolean(attempt));
      setCheckingAccess(false);
    };

    void runAccessCheck();
  }, [jobApplicationId, jobInterviewIdNum, role, user]);

  useEffect(() => {
    if (!streamRef.current) return;

    if (stage === "instructions" && instructionVideoRef.current) {
      instructionVideoRef.current.srcObject = streamRef.current;
      void instructionVideoRef.current.play().catch(() => { });
    }

    if (stage === "interview" && liveVideoRef.current) {
      liveVideoRef.current.srcObject = streamRef.current;
      void liveVideoRef.current.play().catch(() => { });
    }
  }, [stage]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (document.fullscreenElement || !startedRef.current || endedRef.current) return;
      integrityRef.current.fullscreen_exits += 1;
      persistIntegrity();
      setNotice("You exited fullscreen. Please return to fullscreen immediately.");
    };

    const onVisibilityChange = () => {
      if (document.hidden && startedRef.current && !endedRef.current) {
        integrityRef.current.tab_switches += 1;
        persistIntegrity();
        setNotice("Tab switch detected. Please return focus to the interview.");
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [persistIntegrity]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 9000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    return () => {
      void cleanup();
    };
  }, [cleanup]);

  if (checkingAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100/50">
        <div className="bg-white border border-gray-200 rounded-xl px-6 py-4 text-sm text-gray-600 flex items-center gap-3">
          <ArrowPathIcon className="w-4 h-4 text-[#39b7fb] animate-spin" />
          Verifying interview access…
        </div>
      </div>
    );
  }

  if (accessBlocked === "not_shortlisted") {
    return (
      <InterviewAccessBlocked reason={accessBlocked} customMessage={accessMessage} />
    );
  }

  if (accessBlocked) {
    return (
      <AccessErrorStage
        title="Interview Unavailable"
        message={accessMessage}
        onBack={() => router.replace("/dashboard/candidate/interviews")}
      />
    );
  }

  if (!isDesktopDevice()) {
    return <DesktopOnlyGate />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100/50">
      <InterviewShell stage={stage}>
        <StageWrapper active={stage === "permission"}>
          <PermissionStage
            error={permissionError}
            onAllow={requestPermissions}
            interviewMeta={interviewMeta}
          />
        </StageWrapper>

        <StageWrapper active={stage === "instructions"}>
          <InstructionStage
            videoRef={instructionVideoRef}
            onStart={startRealtimeInterview}
            interviewMeta={interviewMeta}
            hasExistingAttempt={hasExistingAttempt}
            isStarting={startingInterview}
          />
        </StageWrapper>

        <StageWrapper active={stage === "interview"}>
          <LiveInterviewStage
            status={turn.phase}
            videoRef={liveVideoRef}
            onEnd={endInterview}
            interviewSecondsLeft={interviewSecondsLeft}
            interviewMeta={interviewMeta}
            currentQuestion={currentQuestion}
            notice={notice}
          />
        </StageWrapper>

        <StageWrapper active={stage === "finalizing"}>
          <FinalizingStage />
        </StageWrapper>
      </InterviewShell>

      {showEndConfirm && (
        <AppModal
          title="End Interview?"
          message="Are you sure you want to end the interview now? This cannot be undone."
          confirmLabel="Yes, End Interview"
          cancelLabel="Continue Interview"
          onCancel={() => setShowEndConfirm(false)}
          onConfirm={() => {
            setShowEndConfirm(false);
            void endInterviewFlow(true);
          }}
          danger
        />
      )}

      {infoModal && (
        <AppModal
          title={infoModal.title}
          message={infoModal.message}
          confirmLabel="OK"
          onCancel={() => {
            const redirect = infoModal.redirectTo;
            setInfoModal(null);
            if (redirect) router.replace(redirect);
          }}
          onConfirm={() => {
            const redirect = infoModal.redirectTo;
            setInfoModal(null);
            if (redirect) router.replace(redirect);
          }}
        />
      )}
    </div>
  );
}
