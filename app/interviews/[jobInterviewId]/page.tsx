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
  MicrophoneIcon,
  ComputerDesktopIcon,
} from "@heroicons/react/24/solid";
import {
  ClockIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  UserIcon,
  SparklesIcon,
  CheckCircleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../../providers/AuthProvider";
import Button from "../../components/ui/Button";
import { supabase } from "../../../lib/supabaseClient";
import InterviewShell from "../../components/interview/InterviewShell";
import { AIAvatar, DesktopOnlyGate, StageWrapper } from "./InterviewUI";
import { getSpeechRecognition, isDesktopDevice } from "./interviewUtils";
import InterviewAccessBlocked from "@/app/components/interview/InterviewAccessBlocked";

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
type AccessBlockReason =
  | "not_shortlisted"
  | "invalid"
  | "forbidden_role"
  | null;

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

  const [accessBlocked, setAccessBlocked] = useState<AccessBlockReason>(null);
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

  const [hasExistingAttempt, setHasExistingAttempt] = useState(false);

  // Refs for cleanup and state management
  const interviewTimerRef = useRef<NodeJS.Timeout | null>(null);
  const answerTimerRef = useRef<NodeJS.Timeout | null>(null);
  const listeningLock = useRef(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // const videoRef = useRef<HTMLVideoElement>(null);
  const instructionVideoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);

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
    async (text: string, onEnd?: () => void, forcePlay = false) => {
      if (!text) return;

      const audioKey = `${voice}::${text}`;

      // 🚫 Do not replay same audio (text + voice) UNLESS forced
      if (!forcePlay && lastSpokenRef.current === audioKey) return;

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
        const timeout = setTimeout(() => controller.abort(), 5000);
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

      // 🔎 Check if interview attempt already exists
      const { data: attempt } = await supabase
        .from("interview_attempt")
        .select("id")
        .eq("job_interview_id", jobInterviewId)
        .eq("candidate_id", user.id)
        .maybeSingle();

      if (attempt) {
        setHasExistingAttempt(true);
      }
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
      (window as any).__interviewStream = stream;
      // if (videoRef.current) {
      //   videoRef.current.srcObject = stream;
      //   videoRef.current.play().catch(() => {});
      // }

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

  useEffect(() => {
    const stream = streamRef.current;
    if (!stream) return;

    if (status === "WAITING" && instructionVideoRef.current) {
      instructionVideoRef.current.srcObject = stream;
      instructionVideoRef.current.play().catch(() => {});
    }

    if (
      status !== "PERMISSION" &&
      status !== "WAITING" &&
      liveVideoRef.current
    ) {
      liveVideoRef.current.srcObject = stream;
      liveVideoRef.current.play().catch(() => {});
    }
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

        // **HANDLE STREAMING RESPONSE**
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let streamedReply = "";

        if (!reader) throw new Error("No response stream");

        setStatus("AI_SPEAKING");

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.error) {
                  throw new Error(data.error);
                }

                if (data.chunk) {
                  streamedReply += data.chunk;

                  // Update UI with streaming text in real-time
                  setMessages((prev) => {
                    const lastMsg = prev[prev.length - 1];
                    if (lastMsg?.role === "ai") {
                      return [
                        ...prev.slice(0, -1),
                        { role: "ai", content: streamedReply },
                      ];
                    } else {
                      return [...prev, { role: "ai", content: streamedReply }];
                    }
                  });
                }

                if (data.done) {
                  if (endingRef.current || interviewEndedRef.current) {
                    return;
                  }

                  activeQuestionRef.current = streamedReply;

                  // Check if interview completed
                  if (data.completed) {
                    setStatus("FINALIZING");
                    await endInterviewFlow();
                    router.replace("/dashboard/candidate/interviews");
                    return;
                  }

                  // Speak the FULL response once streaming is complete
                  // Use forcePlay=true to bypass the duplicate check
                  playAI(
                    streamedReply,
                    () => {
                      if (endingRef.current || interviewEndedRef.current)
                        return;
                      sendingAnswerRef.current = false;
                      setStatus("READY_TO_LISTEN");
                    },
                    true,
                  ); // Force play even if it's the same text
                }
              } catch (parseError) {
                console.error("Parse error:", parseError);
              }
            }
          }
        }
      } catch (error) {
        sendingAnswerRef.current = false;
        console.error("Send answer error:", error);
        setStatus("IDLE");
        setInfoModal({
          title: "Connection Interrupted",
          message:
            "We could not send your answer. Please check your internet and continue.",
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
      }, 600);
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

    // setTimeout(() => recognition.start(), 100);
    recognition.start();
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
    startListening();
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100/50">
        <div className="bg-white border border-gray-200 rounded-xl px-6 py-4 text-sm text-gray-600 flex items-center gap-3">
          <ArrowPathIcon className="w-4 h-4 text-[#39b7fb] animate-spin" />
          Verifying interview access…
        </div>
      </div>
    );
  }

  if (accessBlocked) {
    return (
      <InterviewAccessBlocked
        reason={accessBlocked}
        customMessage={accessMessage}
      />
    );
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
            onStart={startInterviewFromBackend}
            interviewMeta={interviewMeta}
            voice={voice}
            setVoice={setVoice}
            hasExistingAttempt={hasExistingAttempt}
          />
        </StageWrapper>

        <StageWrapper active={stage === "interview"}>
          <LiveInterviewStage
            status={status}
            lastAIMessage={lastAIMessage}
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
  <div className="h-full flex items-center justify-center p-6">
    <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl p-6 md:p-8 space-y-6">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
            Step 1 of 3
          </span>
          <span className="text-xs text-gray-400">Setup</span>
        </div>
        <div className="flex items-center gap-1">
          <ComputerDesktopIcon className="w-4 h-4 text-gray-300" />
          <span className="text-xs text-gray-300">Desktop only</span>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-start gap-4">
        {/* <div className="p-3 rounded-xl bg-[#39b7fb]/10">
          <VideoCameraIcon className="h-6 w-6 text-[#39b7fb]" />
        </div> */}
        <div>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">
            Camera & Microphone Access
          </h1>
          <p className="text-sm text-gray-500">
            Required for the AI interview to work
          </p>
        </div>
      </div>

      {/* Privacy Card */}
      <div className="bg-gradient-to-r from-gray-50 to-white border border-gray-100 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="p-1.5 bg-white rounded-lg">
            <ShieldCheckIcon className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900 mb-1">
              Your privacy is protected
            </p>
            <ul className="text-xs text-gray-500 space-y-1 list-disc list-inside">
              <li>No video or audio is recorded or stored</li>
              <li>Only your responses are evaluated by AI</li>
              <li>Your data is never shared publicly</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Interview Meta */}
      {interviewMeta && (
        <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
          <div className="flex items-center gap-2 mb-3">
            {/* <BriefcaseIcon className="h-4 w-4 text-gray-500" /> */}
            <span className="text-sm font-semibold text-gray-900 capitalize">
              {interviewMeta.jobTitle}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-gray-200 text-gray-700 capitalize">
              {interviewMeta.interviewType}
            </span>
            <span className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-gray-200 text-gray-700 capitalize">
              {interviewMeta.difficulty}
            </span>
            <span className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-gray-200 text-gray-700">
              {interviewMeta.totalQuestions} questions
            </span>
            <span className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-gray-200 text-gray-700">
              {interviewMeta.durationMin} min
            </span>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="h-5 w-5 text-rose-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-rose-800 mb-1">
                Permission Required
              </p>
              <p className="text-xs text-rose-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Action */}
      <div className="space-y-3 pt-2">
        <Button
          onClick={onAllow}
          className="w-full bg-[#39b7fb] hover:bg-[#2aaae9] text-white py-3 px-4"
          leftIcon={<VideoCameraIcon className="w-4 h-4" />}
        >
          Allow Access & Continue
        </Button>
        <p className="text-xs text-gray-400 text-center">
          You&apos;ll be asked to confirm permissions in your browser
        </p>
      </div>

      <p className="text-[10px] text-gray-300 text-center pt-2 border-t border-gray-100">
        Powered by TalenHire AI
      </p>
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
  hasExistingAttempt: boolean;
}

const InstructionStage = ({
  videoRef,
  onStart,
  interviewMeta,
  voice,
  setVoice,
  hasExistingAttempt,
}: InstructionStageProps): JSX.Element => (
  <div className="h-full flex items-center justify-center p-6">
    <div className="w-full max-w-6xl bg-white border border-gray-200 rounded-2xl grid md:grid-cols-2 gap-6 p-6 md:p-8">
      {/* Left Column - Instructions */}
      <div className="space-y-6">
        {/* Progress */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
              Step 2 of 3
            </span>
            <span className="text-xs text-gray-400">Setup</span>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start gap-4">
          {/* <div className="p-3 rounded-xl bg-[#39b7fb]/10">
            <ClipboardDocumentCheckIcon className="h-6 w-6 text-[#39b7fb]" />
          </div> */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-1">
              Interview Instructions
            </h2>
            <p className="text-sm text-gray-500">
              Please read these carefully before you begin
            </p>
          </div>
        </div>

        {/* Guidelines */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <p className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            {/* <span className="w-1.5 h-1.5 rounded-full bg-[#39b7fb]" /> */}
            Important guidelines
          </p>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <span>Choose a quiet, well-lit environment</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <span>You only get one interview attempt</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <span>Do not leave fullscreen during the interview</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <span>Speak clearly and answer within the allotted time</span>
            </li>
          </ul>
        </div>

        {/* Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-800">
              Leaving fullscreen or switching tabs will end the interview to
              ensure fairness. You will receive one warning before the interview
              is terminated.
            </p>
          </div>
        </div>

        {/* Voice Selection */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Choose AI voice
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant={voice === "male" ? "primary" : "secondary"}
              onClick={() => setVoice("male")}
            >
              Male
            </Button>
            <Button
              variant={voice === "female" ? "primary" : "secondary"}
              onClick={() => setVoice("female")}
            >
              Female
            </Button>
          </div>
        </div>

        {/* Action */}
        <div className="space-y-3 pt-2">
          <Button
            onClick={onStart}
            leftIcon={<PlayIcon className="w-4 h-4" />}
            className="w-full bg-[#39b7fb] hover:bg-[#2aaae9] text-white py-3 px-4"
          >
            {hasExistingAttempt ? "Resume Interview" : "Start Interview"}
          </Button>
          <p className="text-xs text-gray-400 text-center">
            Once started, the interview cannot be paused or restarted
          </p>
        </div>
      </div>

      {/* Right Column - Camera Preview */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#39b7fb]/10">
            <VideoCameraIcon className="h-4 w-4 text-[#39b7fb]" />
          </div>
          <span className="text-sm font-medium text-gray-700">
            Camera Preview
          </span>
        </div>

        <div className="relative aspect-video bg-black rounded-xl overflow-hidden border-2 border-gray-200">
          {/* <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          /> */}

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />

          <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs text-white">Live preview</span>
          </div>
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
  videoRef,
  onEnd,
  interviewSecondsLeft,
  interviewMeta,
  currentQuestion,
  notice,
}: LiveInterviewStageProps): JSX.Element => {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const isListening = status === "LISTENING";
  const isReadyToList = status === "READY_TO_LISTEN";
  const isAISpeaking = status === "AI_SPEAKING";
  const isAIThinking = status === "AI_THINKING";

  const timerColor =
    interviewSecondsLeft < 60
      ? "text-rose-600"
      : interviewSecondsLeft < 180
        ? "text-amber-600"
        : "text-gray-900";

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="p-2 rounded-lg bg-[#39b7fb]/10">
            <SparklesIcon className="w-5 h-5 text-[#39b7fb]" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-900">
              {interviewMeta?.jobTitle || "AI Interview"}
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-gray-500 capitalize">
                {interviewMeta?.interviewType}
              </span>
              <span className="w-1 h-1 bg-gray-300 rounded-full" />
              <span className="text-xs text-gray-500 capitalize">
                {interviewMeta?.difficulty}
              </span>
              <span className="w-1 h-1 bg-gray-300 rounded-full" />
              <span className="text-xs text-gray-500">
                {interviewMeta?.totalQuestions} questions
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Timer */}
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg">
            <ClockIcon className="w-4 h-4 text-gray-500" />
            <span className={`text-sm font-mono font-medium ${timerColor}`}>
              {formatTime(interviewSecondsLeft)}
            </span>
          </div>

          {/* End Button */}
          <Button
            onClick={onEnd}
            variant="danger"
            size="sm"
            leftIcon={<PhoneXMarkIcon className="w-4 h-4" />}
            className="bg-rose-600 hover:bg-rose-700 text-white border-0"
          >
            End
          </Button>
        </div>
      </div>

      {/* Current Question */}
      {/* {currentQuestion && (
        <div className="px-6 py-4 bg-gradient-to-r from-[#39b7fb]/5 to-transparent border-b border-gray-100">
          {notice && (
            <div className="mb-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-xs text-yellow-800">
              {notice}
            </div>
          )}
          <div className="flex items-start gap-3 max-w-4xl">
            <div className="p-1.5 rounded-lg bg-white border border-gray-200 mt-0.5">
              <SparklesIcon className="w-4 h-4 text-[#39b7fb]" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">
                Current Question
              </p>
              <p className="text-sm text-gray-900 leading-relaxed">
                {currentQuestion}
              </p>
            </div>
          </div>
        </div>
      )} */}

      {/* Main Content */}
      {/* <div className="flex-1 px-6 py-6 grid md:grid-cols-2 gap-6"> */}
      <div className="flex-1 px-6 py-6 grid md:grid-cols-2 gap-6 items-stretch">
        {/* AI Interviewer */}
        <div
          className={`
    relative
    h-full
    rounded-2xl
    border-2
    p-6
    flex flex-col items-center justify-center gap-6
    transition-all duration-300
    ${
      isAISpeaking
        ? "border-blue-500 bg-gradient-to-br from-blue-50 to-white shadow-lg shadow-blue-200/50"
        : isListening
          ? "border-emerald-500 bg-gradient-to-br from-emerald-50 to-white shadow-lg shadow-emerald-200/50"
          : "border-gray-200 bg-gray-50"
    }
  `}
        >
          <div className="relative">
            {isAISpeaking && (
              <span className="absolute inset-0 rounded-full border-4 border-blue-400 animate-ping opacity-40" />
            )}
            <AIAvatar speaking={isAISpeaking} />
            {isListening && (
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />
            )}
          </div>

          <p className="text-sm font-medium text-gray-900">AI Interviewer</p>

          {isAISpeaking && (
            <span className="text-xs px-4 py-2 rounded-full bg-[#39b7fb]/10 text-[#39b7fb] flex items-center gap-2">
              <span className="w-2 h-2 bg-[#39b7fb] rounded-full animate-pulse" />
              Speaking...
            </span>
          )}

          {isAIThinking && (
            <span className="text-xs px-4 py-2 rounded-full bg-gray-100 text-gray-600 flex items-center gap-2">
              <ArrowPathIcon className="w-3 h-3 animate-spin" />
              Thinking...
            </span>
          )}

          {isReadyToList && !isListening && (
            <span className="text-xs px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-2">
              <MicrophoneIcon className="w-3 h-3" />
              Ready to listen
            </span>
          )}
        </div>

        {/* Candidate Video */}
        <div className="relative">
          <div
            className={`
    relative
    h-full
    rounded-2xl
    overflow-hidden
    bg-black
    border-2
    transition-all duration-300
    ${
      isListening
        ? "border-emerald-500 shadow-lg shadow-emerald-200/50"
        : isAISpeaking
          ? "border-blue-500 shadow-lg shadow-blue-200/50"
          : "border-gray-200"
    }
  `}
          >
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {/* Status Badge */}
            <div className="absolute top-4 left-4">
              {isListening ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-lg">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  Listening...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-black/60 backdrop-blur-sm text-white rounded-lg">
                  <UserIcon className="w-3 h-3" />
                  You
                </span>
              )}
            </div>

            {/* Timer Warning */}
            {interviewSecondsLeft < 300 && (
              <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-black/80 backdrop-blur-sm border border-amber-500 rounded-lg px-4 py-2">
                  <p className="text-xs text-amber-400 flex items-center gap-2">
                    <ClockIcon className="w-4 h-4" />
                    {interviewSecondsLeft < 60
                      ? "Less than 1 minute remaining!"
                      : `${Math.ceil(interviewSecondsLeft / 60)} minutes remaining`}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {currentQuestion && (
        <div className="px-6 py-4 bg-gradient-to-r from-[#39b7fb]/5 to-transparent border-b border-gray-100">
          {notice && (
            <div className="mb-3 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-xs text-yellow-800">
              {notice}
            </div>
          )}
          <div className="flex items-start gap-3 max-w-4xl">
            <div className="p-1.5 rounded-lg bg-white border border-gray-200 mt-0.5">
              <SparklesIcon className="w-4 h-4 text-[#39b7fb]" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">
                Current Question
              </p>
              <p className="text-sm text-gray-900 leading-relaxed">
                {currentQuestion}
              </p>
            </div>
          </div>
        </div>
      )}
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
    <div className="h-full flex items-center justify-center p-6">
      <div className="bg-white border border-gray-200 rounded-2xl px-8 py-10 text-center max-w-md">
        <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
          <CheckCircleIcon className="w-8 h-8 text-emerald-600" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Interview Completed
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          Thank you for completing the interview. Your responses have been
          recorded and will be evaluated.
        </p>
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <ArrowPathIcon className="w-3 h-3 animate-spin" />
          Redirecting to your dashboard...
        </div>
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
