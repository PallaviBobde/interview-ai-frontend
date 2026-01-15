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
      ${
        active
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
                  ${
                    speaking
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
  const ANSWER_DURATION = 60; // 60 sec per answer

  const [interviewSecondsLeft, setInterviewSecondsLeft] =
    useState(INTERVIEW_DURATION);

  const [answerSecondsLeft, setAnswerSecondsLeft] = useState<number | null>(
    null
  );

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
    // ⏱ start answer timer
    setAnswerSecondsLeft(ANSWER_DURATION);

    answerTimerRef.current = setInterval(() => {
      setAnswerSecondsLeft((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(answerTimerRef.current!);
          recognition.stop(); // auto stop listening
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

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
      setAnswerSecondsLeft(null);

      clearTimeout(maxAnswerTimeout);
      recognitionRef.current = null;
      setStatus("IDLE");
    };

    recognition.onend = () => {
      clearInterval(answerTimerRef.current!);
      answerTimerRef.current = null;
      setAnswerSecondsLeft(null);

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

    const res = await fetch("http://localhost:4000/api/interview/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

      await fetch("http://localhost:4000/api/interview/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

    const res = await fetch(
      "http://localhost:4000/api/interview/start-or-resume",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

    await fetch("http://localhost:4000/api/interview/end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      .select(`
        id,
        title,
        interview_type,
        difficulty_level,
        total_questions,
        time_limit_min,
        job_posting (
          title
        )
      `)
      .eq("id", jobInterviewId)
      .single();

    if (error) {
      console.error("Failed to load interview meta", error);
      return;
    }

    setInterviewMeta({
      jobTitle: data.job_posting?.title,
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

  console.log("Interview :", interviewMeta);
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
            answerSecondsLeft={answerSecondsLeft}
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
  <div className="h-full flex items-center justify-center p-8">
    <div className="max-w-md text-center space-y-4">
      <VideoCameraIcon className="w-12 h-12 mx-auto text-blue-600" />

      <h1 className="text-xl font-semibold text-gray-900">
        Camera & Microphone Access
      </h1>

      <p className="text-sm text-gray-600">
        We need access to conduct a secure AI interview.
      </p>

      <div className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-sm p-4 text-left">
        <ul className="list-disc pl-5 space-y-1">
          <li>Your interview is private</li>
          <li>Only feedback is shared</li>
          <li>No recording is published</li>
        </ul>
      </div>

      {interviewMeta && (
        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-sm p-4 text-left text-sm text-gray-600">
          <p className="font-medium text-gray-900">{interviewMeta.jobTitle}</p>

          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="px-2 py-1 bg-white border rounded-sm">
              {interviewMeta.interviewType}
            </span>
            <span className="px-2 py-1 bg-white border rounded-sm capitalize">
              {interviewMeta.difficulty}
            </span>
            <span className="px-2 py-1 bg-white border rounded-sm">
              {interviewMeta.totalQuestions} questions
            </span>
            <span className="px-2 py-1 bg-white border rounded-sm">
              {interviewMeta.durationMin} min
            </span>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button className="w-full" onClick={onAllow}>
        Allow & Continue
      </Button>
    </div>
  </div>
);

const InstructionStage = ({ videoRef, onStart, interviewMeta }) => (
  <div className="h-full items-center grid md:grid-cols-2 gap-4 p-8">
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-800">
        Interview Instructions
      </h2>

      <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2">
        <li>Quiet environment recommended</li>
        <li>One attempt only</li>
        <li>Do not leave fullscreen</li>
      </ul>

      <div className="bg-yellow-50 border border-yellow-200 rounded-sm p-4 text-sm text-yellow-800">
        Leaving this screen may end your interview.
      </div>

      {interviewMeta && (
        <div className="bg-gray-50 border border-gray-200 rounded-sm p-4 space-y-2">
          <p className="font-semibold text-gray-900">
            {interviewMeta.jobTitle}
          </p>

          <div className="text-sm text-gray-600 space-y-1">
            <p>Type: {interviewMeta.interviewType}</p>
            <p>Difficulty: {interviewMeta.difficulty}</p>
            <p>
              {interviewMeta.totalQuestions} questions ·{" "}
              {interviewMeta.durationMin} min
            </p>
          </div>
        </div>
      )}

      <Button
        onClick={onStart}
        className="mt-4"
        leftIcon={<PlayIcon className="w-4 h-4" />}
      >
        Start Interview
      </Button>
    </div>

    <div className="flex flex-col items-center">
      <p className="text-sm font-medium text-gray-700 mb-2">Camera Preview</p>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full aspect-video rounded-sm bg-black object-cover scale-x-[-1]"
      />
    </div>
  </div>
);

const LiveInterviewStage = ({
  status,
  lastAIMessage,
  videoRef,
  onEnd,
  interviewSecondsLeft,
  answerSecondsLeft,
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
        <div className="px-3 py-1 rounded-full bg-gray-100">
          Interview: {formatTime(interviewSecondsLeft)}
        </div>

        {status === "LISTENING" && answerSecondsLeft !== null && (
          <div className="px-3 py-1 rounded-full bg-green-100 text-green-700">
            Answer: {answerSecondsLeft}s
          </div>
        )}
      </div>

      {/* PANELS */}
      <div className="grid md:grid-cols-2 gap-4 flex-1">
        <div
          className={`border border-gray-200 rounded-sm p-6
              flex flex-col items-center justify-center transition
              ${
                status === "AI_SPEAKING" ? "ring-2 ring-blue-400 shadow-lg" : ""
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
              ${
                status === "LISTENING" ? "ring-2 ring-green-400 shadow-lg" : ""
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
      <p className="text-xs text-gray-500">Generating feedback summary</p>
    </div>
  </div>
);
