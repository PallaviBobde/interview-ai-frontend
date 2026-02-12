"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
  Dispatch,
  SetStateAction,
  JSX,
} from "react";
import {
  PhoneXMarkIcon,
  PlayIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../../../providers/AuthProvider";
import Button from "../../components/ui/Button";
import { supabase } from "../../../lib/supabaseClient";
import {
  BriefcaseIcon,
  ClipboardDocumentCheckIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import InterviewShell from "../../components/interview/InterviewShell";
import { AIAvatar, DesktopOnlyGate, StageWrapper } from "./InterviewUI";
import { getSpeechRecognition, isDesktopDevice } from "./interviewUtils";

type Stage = "permission" | "instructions" | "interview" | "finalizing";

type InterviewMeta = {
  jobTitle: string;
  interviewTitle: string;
  interviewType: string;
  difficulty: string;
  totalQuestions: number;
  durationMin: number;
};

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

type Message = {
  role: "ai" | "candidate";
  content: string;
};

type Status =
  | "PERMISSION"
  | "WAITING"
  | "AI_SPEAKING"
  | "AI_THINKING"
  | "READY_TO_LISTEN"
  | "LISTENING"
  | "IDLE"
  | "FINALIZING"
  | "COMPLETED";

interface InterviewAttemptPageProps {}

type Voice = "male" | "female";
type AccessBlockReason = "not_shortlisted" | "invalid" | "forbidden_role" | null;

export default function InterviewAttemptPage({}: InterviewAttemptPageProps) {
  const { jobInterviewId } = useParams<{ jobInterviewId: string }>();
  const router = useRouter();
  const { user, role } = useAuth();
  const searchParams = useSearchParams();
  const jobApplicationId = Number(searchParams.get("applicationId"));

  const [interviewMeta, setInterviewMeta] = useState<InterviewMeta | null>(
    null,
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>("PERMISSION");
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);

  const [interviewSecondsLeft, setInterviewSecondsLeft] = useState<number>(0);

  const [accessBlocked, setAccessBlocked] =
    useState<AccessBlockReason>(null);
  const [accessMessage, setAccessMessage] = useState<string>(
    "This interview link is not valid for your account.",
  );
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    message: string;
    redirectTo?: string;
  } | null>(null);

  // Refs for cleanup and state management
  const interviewTimerRef = useRef<NodeJS.Timeout | null>(null);
  const answerTimerRef = useRef<NodeJS.Timeout | null>(null);
  const listeningLock = useRef(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const endingRef = useRef(false);
  const answerFinalizedRef = useRef(false);
  const activeQuestionRef = useRef<string | null>(null);
  const sendingAnswerRef = useRef(false);
  const lastSpokenRef = useRef<string | null>(null);

  const aiAudioRef = useRef<HTMLAudioElement | null>(null);
  const prefetchedAudioMapRef = useRef<Map<string, string>>(new Map());
  const prefetchedQuestionRef = useRef<string | null>(null);
  const prefetchKeyRef = useRef<string | null>(null);
  const isSpeakingRef = useRef(false);
  const interviewStartedRef = useRef(false);
  const interviewEndedRef = useRef(false);

  const [voice, setVoice] = useState<Voice>("male");
  const [interviewStartTime, setInterviewStartTime] = useState<Date | null>(
    null,
  );
  const integrityRef = useRef({
    fullscreen_exits: 0,
    tab_switches: 0,
    mic_disabled_count: 0,
    cam_disabled_count: 0,
  });

  const integritySaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fullscreenExitLockRef = useRef(false);

  const fallbackSpeak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        isSpeakingRef.current = false;
        onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = voice === "female" ? 1.1 : 1.0;
      utterance.onend = () => {
        isSpeakingRef.current = false;
        onEnd?.();
      };
      utterance.onerror = () => {
        isSpeakingRef.current = false;
        onEnd?.();
      };

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [voice],
  );

  const playAI = useCallback(
    async (text: string, onEnd?: () => void) => {
      if (!text) return;

      const audioKey = `${voice}::${text}`;

      // 🚫 Do not replay same audio (text + voice)
      if (lastSpokenRef.current === audioKey) return;

      // 🚫 Do not interrupt ongoing speech
      if (isSpeakingRef.current) return;

      lastSpokenRef.current = audioKey;
      isSpeakingRef.current = true;

      const clearSpeaking = () => {
        aiAudioRef.current = null;
        isSpeakingRef.current = false;
      };

      try {
        const cachedUrl = prefetchedAudioMapRef.current.get(audioKey);
        if (cachedUrl) {
          const cachedAudio = new Audio(cachedUrl);
          aiAudioRef.current = cachedAudio;
          cachedAudio.onended = () => {
            clearSpeaking();
            onEnd?.();
          };
          cachedAudio.onerror = () => {
            clearSpeaking();
            fallbackSpeak(text, onEnd);
          };
          await cachedAudio.play();
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        const token = session?.access_token;

        if (!token) {
          fallbackSpeak(text, onEnd);
          return;
        }

        const controller = new AbortController();
        // Keep fallback for resilience, but give high-quality TTS enough time.
        const timeout = setTimeout(() => controller.abort(), 6500);
        let res: Response;
        try {
          res = await fetch("/api/tts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ text, voice }),
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeout);
        }

        if (!res.ok) {
          fallbackSpeak(text, onEnd);
          return;
        }

        const blob = await res.blob();
        if (!blob.size) {
          fallbackSpeak(text, onEnd);
          return;
        }

        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        aiAudioRef.current = audio;

        audio.onended = () => {
          URL.revokeObjectURL(audioUrl);
          clearSpeaking();
          onEnd?.();
        };

        audio.onerror = () => {
          URL.revokeObjectURL(audioUrl);
          clearSpeaking();
          fallbackSpeak(text, onEnd);
        };

        await audio.play();
      } catch {
        clearSpeaking();
        fallbackSpeak(text, onEnd);
      }
    },
    [voice, fallbackSpeak],
  );

  useEffect(() => {
    if (!user) return;

    const runAccessCheck = async () => {
      // ❌ Recruiter or non-candidate
      if (role !== "candidate") {
        setAccessBlocked("forbidden_role");
        setAccessMessage("This interview is only accessible to candidates.");
        setCheckingAccess(false);
        return;
      }

      // ❌ Missing params
      if (!jobApplicationId || !jobInterviewId) {
        setAccessBlocked("invalid");
        setAccessMessage("Invalid interview link.");
        setCheckingAccess(false);
        return;
      }

      // 🔍 Fetch job application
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

      // ❌ Not owner
      if (data.candidate_id !== user.id) {
        setAccessBlocked("invalid");
        setAccessMessage("Unauthorized access.");
        setCheckingAccess(false);
        return;
      }

      // ❌ Interview mismatch
      // @ts-ignore
      const interview = data.job_posting?.job_interview;

      if (!interview || String(interview.id) !== jobInterviewId) {
        setAccessBlocked("invalid");
        setAccessMessage("Invalid interview for this application.");
        setCheckingAccess(false);
        return;
      }

      // ❌ NOT SHORTLISTED
      if (data.application_status !== "shortlisted") {
        setAccessBlocked("not_shortlisted");
        setCheckingAccess(false);
        return;
      }

      // ✅ All good
      setCheckingAccess(false);
    };

    runAccessCheck();
  }, [user, role, jobInterviewId, jobApplicationId, router]);

  const prefetchTtsAudio = useCallback(
    async (text: string) => {
      const key = `${voice}::${text}`;
      if (prefetchedAudioMapRef.current.has(key)) return;

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) return;

        const res = await fetch("/api/tts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text, voice }),
        });
        if (!res.ok) return;

        const blob = await res.blob();
        if (!blob.size) return;

        const url = URL.createObjectURL(blob);
        prefetchedAudioMapRef.current.set(key, url);
      } catch {
        // Best-effort prefetch only.
      }
    },
    [voice],
  );

  useEffect(() => {
    if (status !== "WAITING") return;
    if (!user?.id || !jobInterviewId || !jobApplicationId) return;

    const prefetchKey = `${user.id}:${jobInterviewId}:${jobApplicationId}:${voice}`;
    if (prefetchKeyRef.current === prefetchKey) return;
    prefetchKeyRef.current = prefetchKey;

    let cancelled = false;
    const run = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) return;

        const res = await fetch("/api/interview/start-or-resume", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            mode: "preview",
            job_interview_id: Number(jobInterviewId),
            candidate_id: user.id,
            job_application_id: jobApplicationId,
          }),
        });
        if (!res.ok || cancelled) return;

        const data = await res.json();
        const question = data?.question;
        if (!question || typeof question !== "string" || cancelled) return;

        prefetchedQuestionRef.current = question;
        await prefetchTtsAudio(question);
      } catch {
        // Best-effort prefetch only.
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [
    status,
    user?.id,
    jobInterviewId,
    jobApplicationId,
    voice,
    prefetchTtsAudio,
  ]);

  const stage: Stage =
    status === "PERMISSION"
      ? "permission"
      : status === "WAITING"
        ? "instructions"
        : status === "FINALIZING"
          ? "finalizing"
          : "interview";

  const lastAIMessage = useMemo(
    () => [...messages].reverse().find((m) => m.role === "ai"),
    [messages],
  );

  // Enter fullscreen mode
  const enterFullscreen = useCallback(async (): Promise<void> => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (error) {
        console.warn("Fullscreen request failed:", error);
      }
    }
  }, []);

  const persistIntegrity = useCallback(() => {
    if (!interviewStartedRef.current || interviewEndedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
    }

    integritySaveTimeoutRef.current = setTimeout(async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const token = session?.access_token;
        if (!token || !jobInterviewId || !user?.id) return;

        const res = await fetch("/api/interview/integrity", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            job_interview_id: Number(jobInterviewId),
            candidate_id: user.id,
            // ...integrityRef.current,
            fullscreen_exits: integrityRef.current.fullscreen_exits ?? 0,
            tab_switches: integrityRef.current.tab_switches ?? 0,
            mic_disabled_count: integrityRef.current.mic_disabled_count,
            cam_disabled_count: integrityRef.current.cam_disabled_count,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          console.error("Integrity API error:", err);
        }
      } catch (err) {
        console.error("Integrity update failed", err);
      }
    }, 800); // ⏱ debounce window
  }, [jobInterviewId, user?.id]);

  const attachMediaTrackListeners = useCallback(
    (stream: MediaStream) => {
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
    },
    [persistIntegrity],
  );

  // Request media permissions
  const requestPermissions = useCallback(async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: "user" },
      });

      streamRef.current = stream;
      attachMediaTrackListeners(stream); // ✅ ADD THIS

      await enterFullscreen();
      setStatus("WAITING");
      setPermissionError(null);
    } catch (error) {
      console.error("Media permission error:", error);
      setPermissionError(
        "Camera and microphone access required for interview. Please check your browser settings.",
      );
    }
  }, [attachMediaTrackListeners, enterFullscreen]);

  // Video stream setup
  useEffect(() => {
    if (!videoRef.current || !streamRef.current) return;

    videoRef.current.srcObject = streamRef.current;
    videoRef.current.onloadedmetadata = () => {
      videoRef.current
        ?.play()
        .catch((e) => console.warn("Video autoplay blocked:", e));
    };
  }, [status]);

  // Cleanup resources
  const cleanup = useCallback(async (): Promise<void> => {
    if (interviewTimerRef.current) {
      clearInterval(interviewTimerRef.current);
      interviewTimerRef.current = null;
    }
    if (answerTimerRef.current) {
      clearInterval(answerTimerRef.current);
      answerTimerRef.current = null;
    }

    recognitionRef.current?.abort();
    recognitionRef.current = null;

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }

    if (aiAudioRef.current) {
      aiAudioRef.current.pause();
      aiAudioRef.current = null;
    }
    prefetchedAudioMapRef.current.forEach((url) => URL.revokeObjectURL(url));
    prefetchedAudioMapRef.current.clear();

    lastSpokenRef.current = null;
    isSpeakingRef.current = false;
  }, []);

  const flushIntegrityImmediately = useCallback(async () => {
    if (!interviewStartedRef.current || interviewEndedRef.current) return;
    if (integritySaveTimeoutRef.current) {
      clearTimeout(integritySaveTimeoutRef.current);
      integritySaveTimeoutRef.current = null;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const token = session?.access_token;
      if (!token || !jobInterviewId || !user?.id) return;

      await fetch("/api/interview/integrity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_interview_id: Number(jobInterviewId),
          candidate_id: user.id,
          ...integrityRef.current,
        }),
      });
    } catch (err) {
      console.error("Final integrity flush failed", err);
    }
  }, [jobInterviewId, user?.id]);

  // End interview flow
  const endInterviewFlow = useCallback(
    async (forceEnd = false): Promise<void> => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (token && user?.id && jobInterviewId) {
        // await persistIntegrity();
        await flushIntegrityImmediately();

        await fetch("/api/interview/end", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            candidate_id: user.id,
            job_interview_id: Number(jobInterviewId),
            job_application_id: jobApplicationId, // ADD THIS
            force_end: forceEnd,
          }),
        });
      }
      interviewEndedRef.current = true;
      interviewStartedRef.current = false;
    } catch (error) {
      console.error("End interview error:", error);
    }
    },
    [user?.id, jobInterviewId, jobApplicationId, flushIntegrityImmediately],
  );

  // End interview confirmation
  const endInterview = useCallback(async (): Promise<void> => {
    if (endingRef.current) return;
    setShowEndConfirm(true);
  }, []);

  const confirmEndInterview = useCallback(async (): Promise<void> => {
    if (endingRef.current) return;

    endingRef.current = true;
    setShowEndConfirm(false);
    setStatus("FINALIZING");
    await endInterviewFlow(true);
    await cleanup();
    setStatus("COMPLETED");
    router.replace("/dashboard/candidate/interviews");
  }, [endInterviewFlow, cleanup, router]);

  const endInterviewDueToTimeout = useCallback(async () => {
    if (endingRef.current) return;

    endingRef.current = true;
    setStatus("FINALIZING");
    await endInterviewFlow(true);
    await cleanup();
    router.replace("/dashboard/candidate/interviews");
  }, [endInterviewFlow, cleanup, router]);

  // Send candidate answer to backend
  const sendAnswer = useCallback(
    async (answer: string): Promise<void> => {
      if (interviewEndedRef.current) return;
      if (!interviewStartedRef.current) return;
      if (status === "FINALIZING" || status === "COMPLETED") return;

      recognitionRef.current?.abort();
      recognitionRef.current = null;

      setMessages((prev) => [...prev, { role: "candidate", content: answer }]);
      setStatus("AI_THINKING");

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const token = session?.access_token;
        const candidateId = session?.user?.id;

        if (!token) throw new Error("No auth token");

        const response = await fetch("/api/interview/message", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            candidate_id: candidateId,
            job_interview_id: Number(jobInterviewId),
            message: answer,
          }),
        });

        if (!response.ok) {
          let detail = "Failed to send answer";
          try {
            const err = await response.json();
            detail = err?.error || detail;
          } catch {}

          if (
            response.status === 400 &&
            detail.toLowerCase().includes("interview not active")
          ) {
            interviewEndedRef.current = true;
            endingRef.current = true;
            setStatus("FINALIZING");
            router.replace("/dashboard/candidate/interviews");
            return;
          }

          throw new Error(detail);
        }

        const data = await response.json();
        if (endingRef.current || interviewEndedRef.current) {
          return;
        }

        setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
        lastSpokenRef.current = null;

        if (data.completed) {
          setStatus("FINALIZING");
          await endInterviewFlow();
          router.replace("/dashboard/candidate/interviews");
          return;
        }

        activeQuestionRef.current = data.reply;
        setStatus("AI_SPEAKING");

        if (!isSpeakingRef.current) {
          playAI(data.reply, () => {
            if (endingRef.current || interviewEndedRef.current) {
              return;
            }
            sendingAnswerRef.current = false;
            setTimeout(() => {
              if (endingRef.current || interviewEndedRef.current) {
                return;
              }
              setStatus("READY_TO_LISTEN");
            }, 120);
          });
        }
      } catch (error) {
        sendingAnswerRef.current = false;
        console.error("Send answer error:", error);
        setStatus("IDLE");
        setInfoModal({
          title: "Connection Interrupted",
          message:
            "We could not send your answer. Please check your internet and continue. Your interview attempt remains resumable.",
        });
      }
    },
    [jobInterviewId, router, endInterviewFlow, playAI, status],
  );

  // Speech recognition setup
  const startListening = useCallback((): void => {
    if (interviewEndedRef.current) return;
    if (recognitionRef.current) return;
    if (listeningLock.current) return;

    listeningLock.current = true;

    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      listeningLock.current = false;
      setStatus("IDLE");
      return;
    }

    window.speechSynthesis.cancel();

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognitionRef.current = recognition;
    setStatus("LISTENING");

    let silenceTimeout: NodeJS.Timeout;
    const maxAnswerTimeout = setTimeout(() => {
      recognition.stop();
    }, 60_000);

    recognition.onresult = ((event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("")
        .trim();

      if (!transcript) return;

      clearTimeout(silenceTimeout);

      silenceTimeout = setTimeout(() => {
        if (sendingAnswerRef.current) return;

        sendingAnswerRef.current = true;
        clearTimeout(maxAnswerTimeout);

        answerFinalizedRef.current = true;
        recognition.stop();
        recognitionRef.current = null;

        sendAnswer(transcript);
      }, 900);
    }) as any;

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      listeningLock.current = false;
      recognitionRef.current = null;

      if (["not-allowed", "audio-capture"].includes(event.error)) {
        endInterview();
      } else {
        setStatus("IDLE");
      }
    };

    recognition.onend = () => {
      listeningLock.current = false;
      recognitionRef.current = null;

      if (answerFinalizedRef.current) {
        // Normal flow: AI will speak next
        answerFinalizedRef.current = false;
        return;
      }

      // Only idle if recognition ended unexpectedly
      setStatus("IDLE");
    };

    setTimeout(() => recognition.start(), 100);
  }, [endInterview, sendAnswer]);

  const startAuthoritativeTimer = useCallback(
    (startTimeISO: string) => {
      const start = new Date(startTimeISO);
      // setTimerStarted(true); // ✅ ADD THIS

      const totalSeconds = (interviewMeta?.durationMin || 15) * 60;

      const update = () => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - start.getTime()) / 1000);
        const remaining = totalSeconds - elapsed;

        if (remaining <= 0) {
          clearInterval(interviewTimerRef.current!);
          interviewTimerRef.current = null;
          setInterviewSecondsLeft(0);
          endInterviewDueToTimeout();
          return;
        }

        setInterviewSecondsLeft(remaining);
      };

      update();

      if (interviewTimerRef.current) {
        clearInterval(interviewTimerRef.current);
      }

      interviewTimerRef.current = setInterval(update, 1000);
    },
    [interviewMeta?.durationMin, endInterviewDueToTimeout],
  );

  // Start/resume interview
  const startInterviewFromBackend = useCallback(async (): Promise<void> => {
    if (!isDesktopDevice()) {
      setInfoModal({
        title: "Desktop Required",
        message:
          "This interview can only be taken on a desktop or laptop. Please switch devices to continue.",
      });
      return;
    }
    fullscreenExitLockRef.current = false;

    setStatus("AI_THINKING");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) throw new Error("No auth token");

      const response = await fetch("/api/interview/start-or-resume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_interview_id: Number(jobInterviewId),
          candidate_id: user?.id,
          job_application_id: jobApplicationId,
          seed_question: prefetchedQuestionRef.current ?? undefined,
        }),
      });

      if (!response.ok) {
        let detail = "Failed to start interview";
        try {
          const err = await response.json();
          detail = err?.error || detail;
        } catch {}

        if (
          response.status === 409 &&
          detail.toLowerCase().includes("already completed")
        ) {
          setInfoModal({
            title: "Interview Completed",
            message: "This interview has already been completed.",
            redirectTo: "/dashboard/candidate/interviews",
          });
          return;
        }

        throw new Error(detail);
      }

      const data = await response.json();
      if (endingRef.current || interviewEndedRef.current) {
        return;
      }

      // ✅ Interview attempt now exists in DB
      interviewStartedRef.current = true;

      if (data.start_time) {
        setInterviewStartTime(new Date(data.start_time));
      }

      if (data.resumed && data.messages?.length) {
        setMessages(data.messages);
        const lastMessage = data.messages[data.messages.length - 1];
        if (lastMessage.role === "ai") {
          activeQuestionRef.current = lastMessage.content;
          setStatus("AI_SPEAKING");
          playAI(lastMessage.content, () => {
            if (endingRef.current || interviewEndedRef.current) {
              return;
            }
            setStatus("READY_TO_LISTEN");
          });
        } else {
          setStatus("IDLE");
          startListening();
        }
        return;
      }

      // Fresh interview
      setMessages([{ role: "ai", content: data.question }]);
      activeQuestionRef.current = data.question;
      setStatus("AI_SPEAKING");

      if (!isSpeakingRef.current) {
        playAI(data.question, () => {
          if (endingRef.current || interviewEndedRef.current) {
            return;
          }
          setStatus("READY_TO_LISTEN");
        });
      }
    } catch (error) {
      console.error("Start interview error:", error);
      setStatus("IDLE");
    }
  }, [jobInterviewId, jobApplicationId, user?.id, startListening, playAI]);

  useEffect(() => {
    if (!interviewMeta?.durationMin) return;
    if (!interviewStartTime) return;
    if (interviewTimerRef.current) return;

    startAuthoritativeTimer(interviewStartTime.toISOString());
  }, [interviewMeta?.durationMin, interviewStartTime, startAuthoritativeTimer]);

  // Load interview metadata
  useEffect(() => {
    if (!jobInterviewId) return;

    const loadInterviewMeta = async (): Promise<void> => {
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
        .eq("id", jobInterviewId)
        .single();

      if (error || !data) {
        console.error("Failed to load interview metadata:", error);
        return;
      }

      setInterviewMeta({
        // @ts-ignore
        jobTitle: data.job_posting?.title || "",
        interviewTitle: data.title,
        interviewType: data.interview_type,
        difficulty: data.difficulty_level,
        totalQuestions: data.total_questions,
        durationMin: data.time_limit_min,
      });
    };

    loadInterviewMeta();
  }, [jobInterviewId]);

  // Fullscreen monitoring
  useEffect(() => {
    let fullscreenTimeout: NodeJS.Timeout;

    const onFullscreenChange = (): void => {
      if (document.fullscreenElement) {
        fullscreenExitLockRef.current = false;
        return;
      }

      clearTimeout(fullscreenTimeout);
      fullscreenTimeout = setTimeout(() => {
        if (
          !document.fullscreenElement &&
          interviewStartedRef.current &&
          !endingRef.current &&
          !fullscreenExitLockRef.current &&
          status !== "PERMISSION"
        ) {
          fullscreenExitLockRef.current = true; // ✅ ADD THIS
          integrityRef.current.fullscreen_exits += 1;
          persistIntegrity(); // ✅ SAVE

          setNotice(
            "You exited fullscreen. Return to fullscreen to continue without issues.",
          );
        }
      }, 1500);
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      clearTimeout(fullscreenTimeout);
    };
  }, [status, persistIntegrity]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (interviewStartedRef.current && status !== "COMPLETED") {
        integrityRef.current.tab_switches += 1;
        persistIntegrity();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [status, persistIntegrity]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && interviewStartedRef.current) {
        integrityRef.current.tab_switches += 1;
        persistIntegrity();
        setNotice(
          "You switched tabs. Resume the interview when you return to this tab.",
        );
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [status, persistIntegrity]);

  // Cleanup on unmount
  useEffect(() => {
    const prefetchedAudioMap = prefetchedAudioMapRef.current;
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      recognitionRef.current?.abort();
      prefetchedAudioMap.forEach((url) => URL.revokeObjectURL(url));
      prefetchedAudioMap.clear();
    };
  }, []);

  useEffect(() => {
    if (status !== "READY_TO_LISTEN") return;

    const t = setTimeout(() => {
      startListening();
    }, 120);

    return () => clearTimeout(t);
  }, [status, startListening]);

  useEffect(() => {
    console.debug("[Interview Status]", status);
  }, [status]);

  const currentQuestion = activeQuestionRef.current;

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.speechSynthesis.getVoices();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  if (checkingAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white border border-gray-100 rounded-xl px-6 py-4 text-sm text-gray-600 shadow-sm">
          Verifying interview access…
        </div>
      </div>
    );
  }

  if (accessBlocked === "not_shortlisted") {
    return <InterviewLockedScreen />;
  }

  if (accessBlocked === "invalid" || accessBlocked === "forbidden_role") {
    return (
      <InterviewAccessErrorScreen
        title="Interview Unavailable"
        message={accessMessage}
      />
    );
  }

  if (!isDesktopDevice()) {
    return <DesktopOnlyGate />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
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
            videoRef={videoRef}
            onStart={startInterviewFromBackend}
            interviewMeta={interviewMeta}
            voice={voice}
            setVoice={setVoice}
          />
        </StageWrapper>

        <StageWrapper active={stage === "interview"}>
          <LiveInterviewStage
            status={status}
            lastAIMessage={lastAIMessage}
            videoRef={videoRef}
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
          message="Are you sure you want to end the interview now? This cannot be undone, and you will not be able to resume."
          confirmLabel="Yes, End Interview"
          cancelLabel="Continue Interview"
          onCancel={() => setShowEndConfirm(false)}
          onConfirm={confirmEndInterview}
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

// Permission Stage Component
interface PermissionStageProps {
  error: string | null;
  onAllow: () => void;
  interviewMeta: InterviewMeta | null;
}

const PermissionStage = ({
  error,
  onAllow,
  interviewMeta,
}: PermissionStageProps): JSX.Element => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-lg bg-white border border-gray-100 rounded-xl shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="font-medium text-gray-700">Step 1 of 3</span>
        <span>Setup</span>
      </div>

      <div className="flex gap-3">
        <div className="h-10 w-10 rounded-lg bg-[#39b7fb]/10 flex items-center justify-center">
          <VideoCameraIcon className="h-5 w-5 text-[#39b7fb]" />
        </div>
        <h1 className="text-lg font-semibold text-gray-900">
          Camera & Microphone Access
        </h1>
      </div>

      <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
          <ShieldCheckIcon className="h-4 w-4 text-green-600" />
          Your privacy matters
        </div>
        <ul className="list-disc pl-5 space-y-1 text-xs text-gray-600">
          <li>No video or audio is recorded or stored</li>
          <li>Only your interview responses are evaluated</li>
          <li>Your data is never shared publicly</li>
        </ul>
      </div>

      {interviewMeta && (
        <div className="border border-gray-100 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 capitalize">
            <BriefcaseIcon className="h-4 w-4 text-gray-500" />
            {interviewMeta.jobTitle}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 capitalize">
              {interviewMeta.interviewType}
            </span>
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 capitalize">
              {interviewMeta.difficulty}
            </span>
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700">
              {interviewMeta.totalQuestions} questions
            </span>
            <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700">
              {interviewMeta.durationMin} min
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
          {error}
        </div>
      )}

      <div className="pt-2 space-y-2">
        <Button className="w-full" onClick={onAllow}>
          Allow Access & Continue
        </Button>
        <p className="text-xs text-gray-500 text-center">
          You&apos;ll be asked to confirm permissions in your browser
        </p>
      </div>

      <p className="text-xs text-gray-300 text-center">Powered by TalenHire</p>
    </div>
  </div>
);

// Instruction Stage Component
interface InstructionStageProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  onStart: () => void;
  interviewMeta: InterviewMeta | null;
  voice: Voice;
  setVoice: Dispatch<SetStateAction<Voice>>;
}

const InstructionStage = ({
  videoRef,
  onStart,
  voice,
  setVoice,
}: InstructionStageProps): JSX.Element => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-5xl bg-white border border-gray-100 rounded-xl shadow-sm grid md:grid-cols-2 gap-6 p-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium text-gray-700">Step 2 of 3</span>
          <span>Instructions</span>
        </div>

        <div className="flex gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#39b7fb]/10 flex items-center justify-center">
            <ClipboardDocumentCheckIcon className="h-5 w-5 text-[#39b7fb]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Interview Instructions
            </h2>
            <p className="text-sm text-gray-600">
              Please read these carefully before you begin.
            </p>
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 space-y-2">
          <p className="text-sm font-medium text-gray-800">
            Important guidelines
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-gray-600">
            <li>Choose a quiet, well-lit environment</li>
            <li>You only get one interview attempt</li>
            <li>Do not leave fullscreen during the interview</li>
            <li>Speak clearly and answer within the allotted time</li>
          </ul>
        </div>

        <div className="flex gap-3 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mt-0.5" />
          <p className="text-sm text-yellow-800 leading-relaxed">
            Leaving fullscreen or switching tabs will end the interview to
            ensure fairness.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setVoice("male")}
            className={`px-3 py-1 rounded-full border ${
              voice === "male"
                ? "bg-[#39b7fb] text-white border-[#39b7fb]"
                : "bg-white text-gray-600 border-gray-300"
            }`}
          >
            Male
          </button>

          <button
            onClick={() => setVoice("female")}
            className={`px-3 py-1 rounded-full border ${
              voice === "female"
                ? "bg-[#39b7fb] text-white border-[#39b7fb]"
                : "bg-white text-gray-600 border-gray-300"
            }`}
          >
            Female
          </button>
        </div>

        <div className="pt-2 space-y-2">
          <Button
            onClick={onStart}
            leftIcon={<PlayIcon className="w-4 h-4" />}
            className="w-full"
          >
            Start Interview
          </Button>
          {!isDesktopDevice() && (
            <p className="text-xs text-red-500 text-center">
              Desktop or laptop required to start the interview
            </p>
          )}

          <p className="text-xs text-gray-500 text-center">
            Once started, the interview cannot be paused or restarted
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <VideoCameraIcon className="h-4 w-4 text-gray-500" />
          Camera Preview
        </div>
        <div className="w-full aspect-video bg-black rounded-xl overflow-hidden border border-gray-100">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
        </div>
        <p className="text-xs text-gray-500 text-center">
          Make sure your face is clearly visible and centered
        </p>
      </div>
    </div>
  </div>
);

// Live Interview Stage Component
interface LiveInterviewStageProps {
  status: Status;
  lastAIMessage: Message | undefined;
  videoRef: React.RefObject<HTMLVideoElement>;
  onEnd: () => void;
  interviewSecondsLeft: number;
  interviewMeta: InterviewMeta | null;
  currentQuestion: string | null;
  notice: string | null;
}

const LiveInterviewStage = ({
  status,
  lastAIMessage,
  videoRef,
  onEnd,
  interviewSecondsLeft,
  interviewMeta,
  currentQuestion,
  notice,
}: LiveInterviewStageProps): JSX.Element => {
  const formatTime = (seconds: number): string =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const isListening = status === "LISTENING";
  const isAISpeaking = status === "AI_SPEAKING";

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100">
        <div className="space-y-0.5">
          <h1 className="text-sm font-semibold text-gray-900">
            {interviewMeta?.jobTitle || "AI Interview"}
          </h1>
          <p className="text-xs text-gray-500">
            {interviewMeta?.interviewType} · {interviewMeta?.difficulty} ·{" "}
            {interviewMeta?.totalQuestions} questions ·{" "}
            {interviewMeta?.durationMin} min
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500 px-3 py-1 rounded-full border border-gray-200 bg-white">
            <ClockIcon className="h-4 w-4 text-gray-400" />
            {formatTime(interviewSecondsLeft)} left
          </div>
          <Button
            onClick={onEnd}
            variant="danger"
            size="sm"
            leftIcon={<PhoneXMarkIcon className="w-4 h-4" />}
          >
            End
          </Button>
        </div>
      </div>

      {lastAIMessage && (
        <div className="px-6 pt-6">
          {notice && (
            <div className="mb-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-xs text-yellow-800">
              {notice}
            </div>
          )}
          <div className="bg-[#39b7fb]/10 border border-[#39b7fb]/20 rounded-2xl px-4 py-4 shadow-sm">
            {/* <p className="text-[10px] uppercase tracking-wide text-gray-400 font-medium">
              Current Question
            </p> */}
            <p className="text-sm text-gray-700 leading-relaxed">
              {currentQuestion}
            </p>
          </div>
        </div>
      )}

      <div className="flex-1 px-6 py-6 grid md:grid-cols-[1fr_1.3fr] gap-6">
        <div
          className={`bg-white rounded-2xl p-6 flex flex-col items-center justify-center gap-4 transition-opacity ${
            isListening
              ? "border border-gray-100"
              : "border-4 border-[#39b7fb]/50"
          }`}
        >
          <AIAvatar speaking={isAISpeaking} />
          <p className="text-sm font-medium text-gray-700">AI Interviewer</p>
          {isAISpeaking && (
            <span className="text-xs px-4 py-1.5 rounded-full bg-[#39b7fb]/10 text-[#39b7fb] flex items-center gap-2">
              <span className="w-2 h-2 bg-[#39b7fb] rounded-full animate-pulse" />
              Speaking…
            </span>
          )}
          {status === "AI_THINKING" && (
            <span className="text-xs px-4 py-1.5 rounded-full bg-gray-100 text-gray-600">
              Thinking…
            </span>
          )}
        </div>

        <div
          className={`relative rounded-2xl overflow-hidden bg-black transition-all duration-300 ${
            isListening
              ? "ring-4 ring-[#39b7fb]/50 shadow-lg"
              : "border border-gray-100"
          }`}
        >
          <div className="absolute top-4 left-4 z-10">
            {(status === "READY_TO_LISTEN" || status === "LISTENING") && (
              <span className="text-xs px-4 py-1.5 rounded-full bg-green-100 text-green-700">
                Listening to you
              </span>
            )}
          </div>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur px-3 py-1.5 rounded-full flex items-center gap-2 text-xs text-gray-700">
            <UserIcon className="h-3.5 w-3.5" />
            You
          </div>
        </div>
      </div>
    </div>
  );
};

interface AppModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

const AppModal = ({
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  danger = false,
}: AppModalProps): JSX.Element => (
  <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 p-4">
    <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-600">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          size="sm"
          variant={danger ? "danger" : undefined}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  </div>
);

// Finalizing Stage Component
const FinalizingStage = (): JSX.Element => {
  return (
    <div className="h-full flex items-center justify-center bg-gray-50">
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm px-8 py-6 text-center space-y-3 max-w-sm">
        <p className="text-sm font-semibold text-[#39b7fb]">
          Interview completed
        </p>
        <p className="text-xs text-gray-500">
          Wrapping things up and redirecting you to your interviews
        </p>
        <p className="text-xs text-gray-400">Please don’t close this tab</p>
      </div>
    </div>
  );
};

const InterviewAccessErrorScreen = ({
  title,
  message,
}: {
  title: string;
  message: string;
}): JSX.Element => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-sm p-6 text-center space-y-6">
        <div className="mx-auto h-14 w-14 rounded-full bg-red-50 flex items-center justify-center">
          <ExclamationTriangleIcon className="h-7 w-7 text-red-600" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-600">{message}</p>
        </div>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() =>
            (window.location.href = "/dashboard/candidate/interviews")
          }
        >
          Back to Interviews
        </Button>
      </div>
    </div>
  );
};

const InterviewLockedScreen = (): JSX.Element => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-sm p-6 text-center space-y-6">
        <div className="mx-auto h-14 w-14 rounded-full bg-yellow-50 flex items-center justify-center">
          <ShieldCheckIcon className="h-7 w-7 text-yellow-600" />
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-gray-900">
            Interview Locked
          </h2>
          <p className="text-sm text-gray-600">
            Your application hasn’t been shortlisted yet.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4 text-sm text-gray-600 leading-relaxed">
          Once the recruiter shortlists your application, this interview will
          unlock automatically and you’ll be able to start immediately.
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 justify-center">
          <ClockIcon className="h-4 w-4" />
          Waiting for recruiter approval
        </div>

        <Button
          variant="secondary"
          className="w-full"
          onClick={() =>
            (window.location.href = "/dashboard/candidate/interviews")
          }
        >
          Back to Interviews
        </Button>

        <p className="text-[11px] text-gray-400">
          You’ll be notified once you’re shortlisted
        </p>
      </div>
    </div>
  );
};
