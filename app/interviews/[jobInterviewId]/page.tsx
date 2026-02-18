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
const LOCAL_SILENCE_MS = 1000;
const REMOTE_SILENCE_MS = 240;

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
  return /^[\x00-\x7F\s.,!?"'():;\-]+$/.test(text);
}

function validateQuestionText(text: string): string | null {
  const normalized = text.trim();
  if (!normalized) return "Empty AI response";
  if (!isLikelyEnglish(normalized)) return "AI response must be English only";
  if (!normalized.includes("?")) return "AI response must ask a question";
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

  const startedRef = useRef(false);
  const endedRef = useRef(false);
  const finalizingRef = useRef(false);
  const firstQuestionGateRef = useRef(false);
  const firstQuestionSpokenRef = useRef(false);
  const waitingFinalAnswerRef = useRef(false);
  const finalizeAfterConclusionRef = useRef(false);

  const aiResponseBufferRef = useRef("");
  const aiResponseActiveRef = useRef<
    "seed" | "question" | "repair" | "conclusion" | null
  >(null);
  const aiRepairCountRef = useRef(0);
  const aiQuestionCountRef = useRef(0);
  const candidateAnswerCountRef = useRef(0);
  const nextSequenceRef = useRef(0);
  const responseInFlightRef = useRef(false);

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

  const appendMessage = useCallback((roleValue: Role, content: string) => {
    setMessages((prev) => [...prev, { role: roleValue, content }]);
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

      const seq = ++nextSequenceRef.current;
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const token = session?.access_token;
        if (!token) return;

        void fetch("/api/interview/realtime/mirror", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            candidate_id: user.id,
            job_interview_id: jobInterviewIdNum,
            job_application_id: jobApplicationId,
            role: roleValue,
            content,
            sequence_no: seq,
          }),
        });
      } catch {
        // Non-blocking write path by design.
      }
    },
    [jobApplicationId, jobInterviewIdNum, user?.id],
  );

  const persistIntegrity = useCallback(() => {
    if (!startedRef.current || endedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
    }

    integritySaveTimeoutRef.current = setTimeout(async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const token = session?.access_token;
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
  }, [jobInterviewIdNum, user?.id]);

  const flushIntegrity = useCallback(async () => {
    if (!startedRef.current || endedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
      integritySaveTimeoutRef.current = null;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const token = session?.access_token;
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
  }, [jobInterviewIdNum, user?.id]);

  const clearRealtime = useCallback(async () => {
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
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      endedRef.current = true;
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
    (startISO: string) => {
      if (!interviewMeta?.durationMin) return;
      const start = new Date(startISO).getTime();
      if (Number.isNaN(start)) return;

      const totalSeconds = interviewMeta.durationMin * 60;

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

  const sendResponseCreate = useCallback(
    (instructions?: string) => {
      responseInFlightRef.current = true;
      aiResponseBufferRef.current = "";
      aiRepairCountRef.current = 0;
      safeSetPhase("AI_THINKING");

      sendRealtimeEvent({
        type: "response.create",
        response: {
          modalities: ["text", "audio"],
          ...(instructions ? { instructions } : {}),
        },
      });
    },
    [safeSetPhase, sendRealtimeEvent],
  );

  const handleCandidateTranscript = useCallback(
    async (text: string) => {
      const normalized = text.trim();
      if (!normalized) return;

      appendMessage("candidate", normalized);
      candidateAnswerCountRef.current += 1;
      await persistMirrorTurn("candidate", normalized);

      if (waitingFinalAnswerRef.current) {
        waitingFinalAnswerRef.current = false;
        aiResponseActiveRef.current = "conclusion";
        sendResponseCreate(
          `${HARD_INTERVIEWER_MODE} The interview is complete. Say one short professional closing statement in English, thank the candidate, and state the interview has concluded. Do not ask any question.`,
        );
      }
    },
    [appendMessage, persistMirrorTurn, sendResponseCreate],
  );

  const handleAiTranscriptCompleted = useCallback(async () => {
    const raw = aiResponseBufferRef.current.trim();
    if (!raw) return;

    if (aiResponseActiveRef.current === "seed") {
      const err = validateQuestionText(raw);
      if (err) {
        aiResponseActiveRef.current = "repair";
        sendResponseCreate(
          "Repair this output into exactly one concise interview question in English only. Return question text only.",
        );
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

      firstQuestionSpokenRef.current = true;
      firstQuestionGateRef.current = false;
      safeSetPhase("USER_SILENT");
      aiResponseActiveRef.current = null;
      aiResponseBufferRef.current = "";
      return;
    }

    if (aiResponseActiveRef.current === "conclusion") {
      appendMessage("ai", raw);
      await persistMirrorTurn("ai", raw);
      aiResponseBufferRef.current = "";
      aiResponseActiveRef.current = null;
      finalizeAfterConclusionRef.current = true;
      return;
    }

    const validationError = validateQuestionText(raw);
    if (validationError && aiRepairCountRef.current < 1) {
      aiRepairCountRef.current += 1;
      aiResponseActiveRef.current = "repair";
      sendResponseCreate(
        `${HARD_INTERVIEWER_MODE} Rewrite your prior output into one valid interviewer question ending with a question mark.`,
      );
      return;
    }

    if (validationError) {
      const fallback = "Could you walk me through a recent project and your specific contributions?";
      appendMessage("ai", fallback);
      aiQuestionCountRef.current += 1;
      await persistMirrorTurn("ai", fallback);
      // If first question was repaired/fallbacked, still unlock candidate speaking.
      if (firstQuestionGateRef.current) {
        firstQuestionGateRef.current = false;
        firstQuestionSpokenRef.current = true;
        safeSetPhase("USER_SILENT");
      }
      aiResponseBufferRef.current = "";
      aiResponseActiveRef.current = null;
      return;
    }

    appendMessage("ai", raw);
    aiQuestionCountRef.current += 1;
    await persistMirrorTurn("ai", raw);
    // If first question came via repair path, ensure we unlock listening.
    if (firstQuestionGateRef.current) {
      firstQuestionGateRef.current = false;
      firstQuestionSpokenRef.current = true;
      safeSetPhase("USER_SILENT");
    }

    aiResponseBufferRef.current = "";
    aiResponseActiveRef.current = null;
  }, [appendMessage, persistMirrorTurn, safeSetPhase, sendResponseCreate]);

  const commitUserTurnAndAdvance = useCallback(async () => {
    if (!firstQuestionSpokenRef.current || endedRef.current) return;

    sendRealtimeEvent({ type: "input_audio_buffer.commit" });

    if (
      interviewMeta?.totalQuestions &&
      aiQuestionCountRef.current >= interviewMeta.totalQuestions
    ) {
      waitingFinalAnswerRef.current = true;
      safeSetPhase("TRANSITION");
      return;
    }

    safeSetPhase("AI_THINKING");
    aiResponseActiveRef.current = "question";
    sendResponseCreate(
      `${HARD_INTERVIEWER_MODE} Continue the interview with the next role-relevant question.`,
    );
  }, [interviewMeta?.totalQuestions, safeSetPhase, sendRealtimeEvent, sendResponseCreate]);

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

      if (userAllowed && rms >= LOCAL_RMS_THRESHOLD) {
        localLastSpeechRef.current = now;

        if (!localSpeechActiveRef.current) {
          localSpeechActiveRef.current = true;

          if (turnPhaseRef.current === "AI_SPEAKING") {
            sendRealtimeEvent({ type: "response.cancel" });
            safeSetPhase("TRANSITION");
          }

          safeSetPhase("USER_SPEAKING");
        }
      }

      if (
        localSpeechActiveRef.current &&
        now - localLastSpeechRef.current > LOCAL_SILENCE_MS
      ) {
        localSpeechActiveRef.current = false;
        void commitUserTurnAndAdvance();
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
          safeSetPhase("AI_SPEAKING");
        }
      }

      if (
        remoteSpeechActiveRef.current &&
        now - remoteLastSpeechRef.current > REMOTE_SILENCE_MS
      ) {
        remoteSpeechActiveRef.current = false;

        if (!endedRef.current && !finalizingRef.current) {
          if (firstQuestionGateRef.current) {
            firstQuestionGateRef.current = false;
            firstQuestionSpokenRef.current = true;
          }

          if (turnPhaseRef.current === "AI_SPEAKING") {
            safeSetPhase("USER_SILENT");
          }

          if (finalizeAfterConclusionRef.current) {
            finalizeAfterConclusionRef.current = false;
            void endInterviewFlow(false);
          }
        }
      }

      remoteRafRef.current = requestAnimationFrame(remoteLoop);
    };

    localRafRef.current = requestAnimationFrame(localLoop);
    remoteRafRef.current = requestAnimationFrame(remoteLoop);
  }, [commitUserTurnAndAdvance, endInterviewFlow, safeSetPhase, sendRealtimeEvent]);

  const connectRealtime = useCallback(
    async (
      accessToken: string,
      seedQuestion: string,
      options?: { includeOpening?: boolean },
    ) => {
      if (!streamRef.current) throw new Error("Local media stream unavailable");

      const sessionRes = await fetch("/api/interview/realtime/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          candidate_id: user?.id,
          job_interview_id: jobInterviewIdNum,
          job_application_id: jobApplicationId,
        }),
      });

      if (!sessionRes.ok) {
        let detail = "Failed to create realtime session";
        try {
          const err = await sessionRes.json();
          detail = err?.details || err?.error || detail;
        } catch {
          // Fall back to generic error.
        }
        throw new Error(detail);
      }

      const sessionData = await sessionRes.json();
      const ephemeralKey = sessionData?.client_secret?.value;
      if (!ephemeralKey) {
        throw new Error("Realtime token missing");
      }

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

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
              silence_duration_ms: 1000,
              create_response: false,
            },
            instructions: sessionData.instructions,
          },
        });

        firstQuestionGateRef.current = true;
        firstQuestionSpokenRef.current = false;
        aiResponseActiveRef.current = "seed";
        aiResponseBufferRef.current = "";

        const includeOpening = Boolean(options?.includeOpening);
        if (includeOpening) {
          sendResponseCreate(
            `${FIRST_TURN_MODE} Start with exactly one short kickoff line like "Let's begin your interview." Then ask this first interview question exactly as written. Output only these two lines and end on the question line.\nQuestion: ${seedQuestion}`,
          );
        } else {
          sendResponseCreate(
            `${HARD_INTERVIEWER_MODE} Speak exactly this question and nothing else: ${seedQuestion}`,
          );
        }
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
            void handleAiTranscriptCompleted();
          }

          if (type === "response.done") {
            responseInFlightRef.current = false;
            void handleAiTranscriptCompleted();
          }

          if (type === "conversation.item.input_audio_transcription.completed") {
            void handleCandidateTranscript(String(payload.transcript || ""));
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
      attachEnergyDetectors,
      handleAiTranscriptCompleted,
      handleCandidateTranscript,
      jobApplicationId,
      jobInterviewIdNum,
      sendRealtimeEvent,
      sendResponseCreate,
      user?.id,
    ],
  );

  const startRealtimeInterview = useCallback(async () => {
    if (!user?.id || !jobApplicationId || !jobInterviewIdNum) return;
    if (!isDesktopDevice()) {
      setInfoModal({
        title: "Desktop Required",
        message: "This interview can only run on desktop/laptop browsers.",
      });
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const token = session?.access_token;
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
        aiQuestionCountRef.current = history.filter((m) => m.role === "ai").length;
        candidateAnswerCountRef.current = history.filter(
          (m) => m.role === "candidate",
        ).length;
        nextSequenceRef.current = history.length;
      } else {
        // Fresh start: do not prefill UI with seed text.
        // The bar should reflect what AI actually speaks via realtime transcript.
        setMessages([]);
        aiQuestionCountRef.current = 0;
        candidateAnswerCountRef.current = 0;
        nextSequenceRef.current = 0;
      }

      const repairedStart = state.start_time || startData.start_time || new Date().toISOString();
      setInterviewStartTime(new Date(repairedStart));
      startTimer(repairedStart);

      startedRef.current = true;
      endedRef.current = false;
      finalizingRef.current = false;
      waitingFinalAnswerRef.current = false;
      finalizeAfterConclusionRef.current = false;

      setStage("interview");

      if (liveVideoRef.current && streamRef.current) {
        liveVideoRef.current.srcObject = streamRef.current;
        await liveVideoRef.current.play().catch(() => {});
      }

      const seedQuestion =
        history.length > 0
          ? history[history.length - 1]?.content
          : String(startData.question || "");

      if (!seedQuestion) {
        throw new Error("Missing first interview question");
      }

      const isResume = Boolean(startData?.resumed);
      await connectRealtime(token, seedQuestion, {
        includeOpening: !isResume,
      });
    } catch (err) {
      setInfoModal({
        title: "Realtime Setup Failed",
        message:
          err instanceof Error
            ? err.message
            : "Could not initialize realtime voice interview.",
      });
      safeSetPhase("TRANSITION");
    }
  }, [
    connectRealtime,
    jobApplicationId,
    jobInterviewIdNum,
    safeSetPhase,
    startTimer,
    user?.id,
  ]);

  const endInterview = useCallback(() => {
    if (finalizingRef.current) return;
    setShowEndConfirm(true);
  }, []);

  useEffect(() => {
    if (!jobInterviewIdNum) return;

    const loadInterviewMeta = async () => {
      const { data, error } = await supabase
        .from("job_interview")
        .select(
          `
          id,
          title,
          interview_type,
          difficulty_level,
          total_questions,
          time_limit_min,
          job_posting(title)
        `,
        )
        .eq("id", jobInterviewIdNum)
        .single();

      if (error || !data) return;

      setInterviewMeta({
        // @ts-expect-error relation shape varies by RLS config
        jobTitle: data.job_posting?.title || "",
        interviewTitle: data.title,
        interviewType: data.interview_type,
        difficulty: data.difficulty_level,
        totalQuestions: data.total_questions,
        durationMin: data.time_limit_min,
      });
    };

    void loadInterviewMeta();
  }, [jobInterviewIdNum]);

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
              job_interview ( id )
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

      // @ts-expect-error relation shape varies by RLS config
      const interview = data.job_posting?.job_interview;
      if (!interview || Number(interview.id) !== jobInterviewIdNum) {
        setAccessBlocked("invalid");
        setAccessMessage("Invalid interview for this application.");
        setCheckingAccess(false);
        return;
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
      void instructionVideoRef.current.play().catch(() => {});
    }

    if (stage === "interview" && liveVideoRef.current) {
      liveVideoRef.current.srcObject = streamRef.current;
      void liveVideoRef.current.play().catch(() => {});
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
    const t = setTimeout(() => setNotice(null), 4500);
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
