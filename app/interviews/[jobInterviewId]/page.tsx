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

type Stage = "permission" | "instructions" | "interview" | "finalizing";

type InterviewMeta = {
  jobTitle: string;
  interviewTitle: string;
  interviewType: string;
  difficulty: string;
  totalQuestions: number;
  durationMin: number;
};

const StageWrapper = ({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={`absolute inset-0 transition-all duration-500 ease-out
      ${active
        ? "opacity-100 translate-x-0 scale-100"
        : "opacity-0 translate-x-6 scale-[0.98] pointer-events-none"
      }
    `}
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
                  text-white text-xl font-semibold transition-all
                  ${speaking
          ? "bg-blue-600 shadow-lg scale-105"
          : "bg-blue-500 opacity-90"
        }`}
    >
      AI
    </div>
  );
}

const SpeakingIndicator = ({
  active,
  label,
  color = "blue",
}: {
  active: boolean;
  label: string;
  color?: "blue" | "green";
}) => {
  if (!active) return null;

  const colors =
    color === "blue"
      ? "bg-blue-100 text-blue-700"
      : "bg-green-100 text-green-700";

  return (
    <div
      className={`mt-4 inline-flex items-center gap-2
              px-3 py-1.5 rounded-full
              text-xs font-medium ${colors}`}
    >
      <span className="w-2 h-2 rounded-full animate-pulse bg-current" />
      {label}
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
    null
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
        "Camera and microphone access are required to start the interview."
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
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    const res = await fetch("/api/interview/message", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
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
          "Authorization": `Bearer ${token}`,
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
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    const res = await fetch(
      "/api/interview/start-or-resume",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          job_interview_id: Number(jobInterviewId),
          candidate_id: user?.id,
          job_application_id: jobApplicationId,
        }),
      }
    );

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
        "Are you sure you want to end the interview early? This cannot be undone."
      )
    ) {
      return;
    }

    endingRef.current = true;

    setStatus("FINALIZING");

    // Get auth token
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    await fetch("/api/interview/end", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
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
      `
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="relative w-full h-screen bg-white overflow-hidden">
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
      </div>
    </div>
  );
}

const PermissionStage = ({ error, onAllow, interviewMeta }) => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-lg bg-white border border-gray-200 rounded-md shadow-sm p-6 space-y-5">

      {/* STEP INDICATOR */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="font-medium text-gray-700">Step 1 of 3</span>
        <span>Setup</span>
      </div>

      {/* TITLE */}
      <div className="space-y-1">
        <h1 className="text-lg font-semibold text-gray-900">
          Camera & Microphone Access
        </h1>
        <p className="text-sm text-gray-600">
          We need your permission to conduct a secure AI-powered interview.
        </p>
      </div>

      {/* TRUST / PRIVACY */}
      <div className="bg-gray-50 border border-gray-200 rounded-md p-4 text-sm text-gray-600 space-y-2">
        <p className="font-medium text-gray-800">Your privacy matters</p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>No video or audio is stored</li>
          <li>Only interview responses are evaluated</li>
          <li>Your data is never shared publicly</li>
        </ul>
      </div>

      {/* INTERVIEW DETAILS */}
      {interviewMeta && (
        <div className="border border-gray-200 rounded-md p-4 space-y-2">
          <p className="text-sm font-semibold text-gray-900">
            {interviewMeta.jobTitle}
          </p>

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
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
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
    </div>
  </div>
);

const InstructionStage = ({ videoRef, onStart, interviewMeta }) => (
  <div className="h-full flex items-center justify-center p-6 bg-gray-50">
    <div className="w-full max-w-5xl bg-white border border-gray-200 rounded-md shadow-sm grid md:grid-cols-2 gap-6 p-6">

      {/* LEFT – INSTRUCTIONS */}
      <div className="space-y-5">
        {/* STEP INDICATOR */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium text-gray-700">Step 2 of 3</span>
          <span>Instructions</span>
        </div>

        {/* TITLE */}
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-gray-900">
            Interview Instructions
          </h2>
          <p className="text-sm text-gray-600">
            Please read carefully before starting your interview.
          </p>
        </div>

        {/* RULES */}
        <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-2 text-sm text-gray-600">
          <p className="font-medium text-gray-800">Important guidelines</p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>Ensure a quiet, well-lit environment</li>
            <li>You have only one attempt</li>
            <li>Do not leave fullscreen during the interview</li>
            <li>Speak clearly and answer within the given time</li>
          </ul>
        </div>

        {/* WARNING */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 text-sm text-yellow-800">
          Leaving fullscreen or refreshing the page may immediately end your interview.
        </div>

        {/* INTERVIEW DETAILS */}
        {interviewMeta && (
          <div className="border border-gray-200 rounded-md p-4 space-y-2">
            <p className="text-sm font-semibold text-gray-900">
              {interviewMeta.jobTitle}
            </p>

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
      <div className="flex flex-col items-center justify-center">
        <p className="text-sm font-medium text-gray-700 mb-2">
          Camera Preview
        </p>

        <div className="w-full aspect-video bg-black rounded-md overflow-hidden border border-gray-200">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
        </div>

        <p className="mt-2 text-xs text-gray-500 text-center">
          Make sure your face is clearly visible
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
  return (
    <div className="h-full flex flex-col p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-gray-200 pb-3">
        <div>
          <h1 className="font-semibold text-gray-900">
            {interviewMeta?.jobTitle || "AI Interview"}
          </h1>

          <p className="text-xs text-gray-500">
            {interviewMeta?.interviewType} · {interviewMeta?.difficulty} ·{" "}
            {interviewMeta?.totalQuestions} questions ·{" "}
            {interviewMeta?.durationMin} min
          </p>
        </div>

        <Button
          onClick={onEnd}
          variant="danger"
          leftIcon={<PhoneXMarkIcon className="w-4 h-4" />}
        >
          End
        </Button>
      </div>

      <div className="flex items-center gap-4 text-xs text-gray-600">
        <div className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs">
          Interview time left · {formatTime(interviewSecondsLeft)}
        </div>
      </div>

      {/* PANELS */}
      <div className="grid md:grid-cols-2 gap-4 flex-1">
        <div
          className={`border border-gray-200 rounded-sm p-6
              flex flex-col items-center justify-center transition
              ${status === "AI_SPEAKING" ? "ring-2 ring-blue-400 shadow-lg" : ""
            }`}
        >
          <AIAvatar speaking={status === "AI_SPEAKING"} />

          <SpeakingIndicator
            active={status === "AI_SPEAKING"}
            label="AI is speaking"
            color="blue"
          />

          {status === "AI_THINKING" && (
            <SpeakingIndicator active label="AI is thinking" color="blue" />
          )}
        </div>

        <div
          className={`border border-gray-200 rounded-sm p-6 transition
              ${status === "LISTENING" ? "ring-2 ring-green-400 shadow-lg" : ""
            }`}
        >
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <SpeakingIndicator
            active={status === "IDLE"}
            label="Your turn to answer"
            color="green"
          />

          <SpeakingIndicator
            active={status === "LISTENING"}
            label="Listening to you"
            color="green"
          />
        </div>
      </div>

      {/* QUESTION */}
      {lastAIMessage && (
        <div
          className="animate-fade-in-up
                bg-indigo-50 border border-indigo-100
                rounded-sm p-5"
        >
          <p className="text-xs uppercase text-indigo-500 mb-1">
            Current Question
          </p>
          <p className="text-indigo-900 font-medium">{lastAIMessage.content}</p>
        </div>
      )}
    </div>
  );
};

const FinalizingStage = () => (
  <div className="h-full flex items-center justify-center">
    <div className="text-center space-y-2">
      <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse mx-auto" />
      <p className="text-sm font-medium text-gray-700">
        Finalizing your interview…
      </p>

      <p className="text-xs text-gray-500">
        This usually takes less than a minute
      </p>

      <p className="text-xs text-gray-500">Generating feedback summary</p>
    </div>
  </div>
);
