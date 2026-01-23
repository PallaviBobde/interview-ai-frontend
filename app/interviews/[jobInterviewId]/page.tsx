"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

type Stage = "permission" | "instructions" | "interview" | "finalizing";

type InterviewMeta = {
  jobTitle: string;
  interviewTitle: string;
  interviewType: string;
  difficulty: string;
  totalQuestions: number;
  durationMin: number;
};

// const StageWrapper = ({
//   active,
//   children,
// }: {
//   active: boolean;
//   children: React.ReactNode;
// }) => (
//   <div
//     className={`absolute inset-0 transition-all duration-500 ease-out
//       ${
//         active
//           ? "opacity-100 translate-y-0 scale-100"
//           : "opacity-0 translate-y-4 scale-[0.98] pointer-events-none"
//       }
//     `}
//   >
//     {children}
//   </div>
// );

const StageWrapper = ({ active, children }) => (
  <div
    className={`absolute inset-0 transition-all duration-500 ease-out
      ${
        active
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6 pointer-events-none"
      }`}
  >
    {children}
  </div>
);


const getSpeechRecognition = () =>
  typeof window !== "undefined"
    ? (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition
    : null;

const speak = (text: string, onEnd?: () => void) => {
  if (!text || typeof window === "undefined") return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;

  utterance.onend = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
};

function AIAvatar({ speaking }: { speaking: boolean }) {
  return (
    <div
      className={`w-24 h-24 rounded-full flex items-center justify-center
      font-semibold transition-all
      ${
        speaking
          ? "bg-[#39b7fb] text-white shadow-md scale-105"
          : "bg-[#39b7fb]/80 text-white"
      }`}
    >
      <span className="text-sm">AI</span>
    </div>
  );
}

const InterviewProgress = ({ stage }: { stage: Stage }) => {
  const steps = ["permission", "instructions", "interview"];
  const current = steps.indexOf(stage);

  return (
    <div className="absolute top-4 right-6 hidden sm:flex items-center gap-2">
      {steps.map((_, i) => (
        <span
          key={i}
          className={`h-2 w-2 rounded-full ${
            i <= current ? "bg-[#39b7fb]" : "bg-gray-300"
          }`}
        />
      ))}
    </div>
  );
};

type Message = {
  role: "ai" | "candidate";
  content: string;
};

type Status =
  | "PERMISSION"
  | "WAITING"
  | "AI_SPEAKING"
  | "AI_THINKING"
  | "LISTENING"
  | "IDLE"
  | "FINALIZING"
  | "COMPLETED";

export default function InterviewAttemptPage() {
  const { jobInterviewId } = useParams<{ jobInterviewId: string }>();
  const router = useRouter();

  const [interviewMeta, setInterviewMeta] = useState<InterviewMeta | null>(
    null,
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>("PERMISSION");
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const INTERVIEW_DURATION = 15 * 60; // 15 min (adjust if needed)

  const [interviewSecondsLeft, setInterviewSecondsLeft] =
    useState(INTERVIEW_DURATION);

  const interviewTimerRef = useRef<NodeJS.Timeout | null>(null);
  const answerTimerRef = useRef<NodeJS.Timeout | null>(null);

  const stage: Stage =
    status === "PERMISSION"
      ? "permission"
      : status === "WAITING"
        ? "instructions"
        : status === "FINALIZING"
          ? "finalizing"
          : "interview";

  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { user } = useAuth();

  const searchParams = useSearchParams();
  const jobApplicationId = Number(searchParams.get("applicationId"));

  const enterFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
  };

  const requestPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: "user" },
      });

      streamRef.current = stream;

      await enterFullscreen();

      setStatus("WAITING"); // render video first
    } catch (err) {
      console.error(err);
      setPermissionError(
        "Camera and microphone access are required to start the interview.",
      );
    }
  };

  useEffect(() => {
    if (!videoRef.current) return;
    if (!streamRef.current) return;

    // Attach stream every time video mounts
    videoRef.current.srcObject = streamRef.current;

    videoRef.current.onloadedmetadata = () => {
      videoRef.current?.play().catch(() => console.warn("Autoplay blocked"));
    };
  }, [status]);

  const startListening = () => {
    if (recognitionRef.current) return;

    const SR = getSpeechRecognition();
    if (!SR) {
      alert("Speech recognition not supported");
      return;
    }

    window.speechSynthesis.cancel();

    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognitionRef.current = recognition;
    setStatus("LISTENING");

    let silenceTimeout: any;
    const maxAnswerTimeout = setTimeout(() => {
      recognition.stop();
    }, 60_000);

    recognition.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("")
        .trim();

      if (!transcript) return;

      clearTimeout(silenceTimeout);

      silenceTimeout = setTimeout(() => {
        clearTimeout(maxAnswerTimeout);
        recognition.stop();
        recognitionRef.current = null;
        sendAnswer(transcript);
      }, 1200);
    };

    recognition.onerror = () => {
      clearInterval(answerTimerRef.current!);
      answerTimerRef.current = null;

      clearTimeout(maxAnswerTimeout);
      recognitionRef.current = null;
      setStatus("IDLE");
    };

    recognition.onend = () => {
      clearInterval(answerTimerRef.current!);
      answerTimerRef.current = null;

      clearTimeout(maxAnswerTimeout);
      recognitionRef.current = null;
      if (status === "LISTENING") setStatus("IDLE");
    };

    setTimeout(() => recognition.start(), 300);
  };

  const sendAnswer = async (answer: string) => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;

    setMessages((m) => [...m, { role: "candidate", content: answer }]);
    setStatus("AI_SPEAKING");

    // Get auth token
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;

    const res = await fetch("/api/interview/message", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        candidate_id: user?.id,
        job_interview_id: Number(jobInterviewId),
        message: answer,
      }),
    });

    const data = await res.json();

    setMessages((m) => [...m, { role: "ai", content: data.reply }]);

    if (data.completed) {
      setStatus("FINALIZING");

      await fetch("/api/interview/end", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          candidate_id: user?.id,
          job_interview_id: Number(jobInterviewId),
        }),
      });

      await cleanup();

      router.push(`/interviews/${jobInterviewId}/feedback`);
      return;
    }

    speak(data.reply, () => {
      setStatus("IDLE");
      setTimeout(() => startListening(), 600);
    });
  };

  const cleanup = async () => {
    clearInterval(interviewTimerRef.current!);
    clearInterval(answerTimerRef.current!);

    interviewTimerRef.current = null;
    answerTimerRef.current = null;

    recognitionRef.current?.abort();
    recognitionRef.current = null;

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }
  };

  const startInterviewFromBackend = async () => {
    if (!interviewTimerRef.current) {
      interviewTimerRef.current = setInterval(() => {
        setInterviewSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interviewTimerRef.current!);
            endInterview();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    setStatus("AI_THINKING");

    // Get auth token
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;

    const res = await fetch("/api/interview/start-or-resume", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        job_interview_id: Number(jobInterviewId),
        candidate_id: user?.id,
        job_application_id: jobApplicationId,
      }),
    });

    const data = await res.json();

    if (data.resumed && data.messages?.length) {
      setMessages(data.messages);

      const last = data.messages[data.messages.length - 1];
      if (last.role === "ai") {
        setStatus("AI_SPEAKING");
        speak(last.content, () => startListening());
      } else {
        setStatus("IDLE");
        startListening();
      }
      return;
    }

    // fresh interview
    setMessages([{ role: "ai", content: data.question }]);
    setStatus("AI_SPEAKING");

    speak(data.question, () => startListening());
  };

  const endingRef = useRef(false);

  const endInterview = async () => {
    if (endingRef.current) return;

    if (
      !confirm(
        "Are you sure you want to end the interview early? This cannot be undone.",
      )
    ) {
      return;
    }

    endingRef.current = true;

    setStatus("FINALIZING");

    // Get auth token
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;

    await fetch("/api/interview/end", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        candidate_id: user?.id,
        job_interview_id: Number(jobInterviewId),
      }),
    });

    await cleanup();

    setStatus("COMPLETED");

    router.push(`/interviews/${jobInterviewId}/feedback`);
  };

  useEffect(() => {
    if (!jobInterviewId) return;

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
        job_posting (
          title
        )
      `,
        )
        .eq("id", jobInterviewId)
        .single();

      if (error) {
        console.error("Failed to load interview meta", error);
        return;
      }

      setInterviewMeta({
        jobTitle: data.job_posting?.[0]?.title || "",
        interviewTitle: data.title,
        interviewType: data.interview_type,
        difficulty: data.difficulty_level,
        totalQuestions: data.total_questions,
        durationMin: data.time_limit_min,
      });
    };

    loadInterviewMeta();
  }, [jobInterviewId]);

  useEffect(() => {
    const onExit = () => {
      if (
        !document.fullscreenElement &&
        status === "LISTENING" &&
        !endingRef.current
      ) {
        endInterview();
      }
    };

    document.addEventListener("fullscreenchange", onExit);
    return () => document.removeEventListener("fullscreenchange", onExit);
  }, [status]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const lastAIMessage = [...messages].reverse().find((m) => m.role === "ai");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <InterviewShell stage={stage}>
          {/* PERMISSION STAGE */}
          <StageWrapper active={stage === "permission"}>
            <PermissionStage
              error={permissionError}
              onAllow={requestPermissions}
              interviewMeta={interviewMeta}
            />
          </StageWrapper>

          {/* INSTRUCTIONS STAGE */}
          <StageWrapper active={stage === "instructions"}>
            <InstructionStage
              videoRef={videoRef}
              onStart={startInterviewFromBackend}
              interviewMeta={interviewMeta}
            />
          </StageWrapper>

          {/* INTERVIEW STAGE */}
          <StageWrapper active={stage === "interview"}>
            <LiveInterviewStage
              status={status}
              lastAIMessage={lastAIMessage}
              videoRef={videoRef}
              onEnd={endInterview}
              interviewSecondsLeft={interviewSecondsLeft}
              interviewMeta={interviewMeta}
            />
          </StageWrapper>

          {/* FINALIZING STAGE */}
          <StageWrapper active={stage === "finalizing"}>
            <FinalizingStage />
          </StageWrapper>

         </InterviewShell>
    </div>
  );
}

const PermissionStage = ({ error, onAllow, interviewMeta }) => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-lg bg-white border border-gray-100 rounded-xl shadow-sm p-6 space-y-6">
      {/* STEP INDICATOR */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="font-medium text-gray-700">Step 1 of 3</span>
        <span>Setup</span>
      </div>

      {/* TITLE */}
      <div className="flex gap-3">
        <div className="h-10 w-10 rounded-lg bg-[#39b7fb]/10 flex items-center justify-center">
          <VideoCameraIcon className="h-5 w-5 text-[#39b7fb]" />
        </div>

        {/* <div className=""> */}
          <h1 className="text-lg font-semibold text-gray-900">
            Camera & Microphone Access
          </h1>
          {/* <p className="text-sm text-gray-600">
            This helps us simulate a real interview experience.
          </p> */}
        </div>
      {/* </div> */}

      {/* TRUST / PRIVACY */}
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

      {/* INTERVIEW DETAILS */}
      {interviewMeta && (
        <div className="border border-gray-100 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <BriefcaseIcon className="h-4 w-4 text-gray-500" />
            {interviewMeta?.jobTitle ? interviewMeta.jobTitle : "Interview"}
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

      {/* ERROR */}
      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
          {error}
        </div>
      )}

      {/* CTA */}
      <div className="pt-2 space-y-2">
        <Button className="w-full" onClick={onAllow}>
          Allow Access & Continue
        </Button>

        <p className="text-xs text-gray-500 text-center">
          You’ll be asked to confirm permissions in your browser
        </p>
      </div>

      <p className="text-xs text-gray-300 text-center">Powered by TalenHire</p>
    </div>
  </div>
);


const InstructionStage = ({ videoRef, onStart, interviewMeta }) => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-5xl bg-white border border-gray-100 rounded-xl shadow-sm grid md:grid-cols-2 gap-6 p-6">
      {/* LEFT – INSTRUCTIONS */}
      <div className="space-y-6">
        {/* STEP INDICATOR */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium text-gray-700">Step 2 of 3</span>
          <span>Instructions</span>
        </div>

        {/* TITLE */}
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

        {/* RULES */}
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

        {/* WARNING */}
        <div className="flex gap-3 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mt-0.5" />
          <p className="text-sm text-yellow-800 leading-relaxed">
            To ensure fairness, leaving fullscreen or switching tabs will end
            the interview.
          </p>
        </div>

        {/* CTA */}
        <div className="pt-2 space-y-2">
          <Button
            onClick={onStart}
            leftIcon={<PlayIcon className="w-4 h-4" />}
            className="w-full"
          >
            Start Interview
          </Button>

          <p className="text-xs text-gray-500 text-center">
            Once started, the interview cannot be paused or restarted
          </p>
        </div>
      </div>

      {/* RIGHT – CAMERA PREVIEW */}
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

const LiveInterviewStage = ({
  status,
  lastAIMessage,
  videoRef,
  onEnd,
  interviewSecondsLeft,
  interviewMeta,
}) => {
  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const isListening = status === "LISTENING";
  const isAISpeaking = status === "AI_SPEAKING";

  return (
      <div className="h-full flex flex-col">

      {/* TOP BAR */}
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100">
        <div className="space-y-0.5">
          <h1 className="text-sm font-semibold text-gray-900">
            {interviewMeta?.jobTitle ||interviewMeta?.title || "AI Interview"}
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

      {/* QUESTION (PRIMARY FOCUS) */}
      {lastAIMessage && (
        <div className="px-6 pt-6">
          <div className="bg-white border border-[#39b7fb]/20 rounded-2xl px-6 py-5 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-[#39b7fb] font-medium mb-2">
              Current Question
            </p>

            <p className="text-base text-gray-900 leading-relaxed">
              {lastAIMessage.content}
            </p>
          </div>
        </div>
      )}

      {/* MAIN INTERVIEW AREA */}
      <div className="flex-1 px-6 py-6 grid md:grid-cols-[1fr_1.3fr] gap-6">

        {/* AI INTERVIEWER */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col items-center justify-center gap-4">
          <AIAvatar speaking={isAISpeaking} />

          <p className="text-sm font-medium text-gray-700">
            AI Interviewer
          </p>

          {isAISpeaking && (
            <span className="text-xs px-4 py-1.5 rounded-full bg-[#39b7fb]/10 text-[#39b7fb]">
              Speaking…
            </span>
          )}

          {status === "AI_THINKING" && (
            <span className="text-xs px-4 py-1.5 rounded-full bg-gray-100 text-gray-600">
              Thinking…
            </span>
          )}
        </div>

        {/* CANDIDATE CAMERA */}
        <div className="relative rounded-2xl overflow-hidden border border-gray-100 bg-black">

          {/* STATUS BADGE */}
          <div className="absolute top-4 left-4 z-10">
            {isListening && (
              <span className="text-xs px-4 py-1.5 rounded-full bg-green-100 text-green-700">
                Listening to you
              </span>
            )}

            {status === "IDLE" && (
              <span className="text-xs px-4 py-1.5 rounded-full bg-green-50 text-green-700">
                Your turn to answer
              </span>
            )}
          </div>

          {/* VIDEO */}
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />

          {/* FOOTER LABEL */}
          <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur px-3 py-1.5 rounded-full flex items-center gap-2 text-xs text-gray-700">
            <UserIcon className="h-3.5 w-3.5" />
            You
          </div>

          {/* SOFT GUIDANCE */}
          {isListening && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-white/80">
              Speak naturally — pauses are okay
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const LoadingDots = () => (
  <span className="inline-flex items-center gap-1 ml-1">
    <span className="w-2 h-2 bg-[#39b7fb]/20 rounded-full animate-bounce [animation-delay:-0.3s]" />
    <span className="w-2 h-2 bg-[#39b7fb]/20 rounded-full animate-bounce [animation-delay:-0.15s]" />
    <span className="w-2 h-2 bg-[#39b7fb]/20 rounded-full animate-bounce" />
  </span>
);

const FinalizingStage = () => (
  <div className="h-full flex items-center justify-center bg-gray-50">
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm px-8 py-6 text-center space-y-3 max-w-sm">
      {/* LOADER ICON */}
      <div className="flex items-center justify-center">
        <LoadingDots />
      </div>

      {/* TITLE */}
      <p className="text-sm font-semibold text-[#39b7fb]">
        Finalizing your interview
        {/* <LoadingDots /> */}
      </p>

      {/* SUBTEXT */}
      <p className="text-xs text-gray-500">
        We’re reviewing your responses and preparing your feedback
      </p>

      <p className="text-xs text-gray-400">
        This usually takes less than a minute
      </p>
    </div>
  </div>
);
