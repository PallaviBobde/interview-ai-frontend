"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  MicrophoneIcon,
  PhoneXMarkIcon,
  PlayIcon,
  ChatBubbleLeftRightIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/solid";
import { useAuth } from "../../../../../providers/AuthProvider";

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

function MicWaveform({ active }: { active: boolean }) {
  return (
    <div className="flex items-end gap-[3px] h-6">
      {[...Array(12)].map((_, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-green-500 ${
            active ? "animate-wave" : "h-2 opacity-30"
          }`}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );
}

function AIAvatar({ speaking }: { speaking: boolean }) {
  return (
    <div
      className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-xl font-semibold transition
        ${speaking ? "bg-blue-600 shadow-lg" : "bg-blue-500 opacity-80"}
      `}
    >
      AI
    </div>
  );
}

type Message = {
  role: "ai" | "candidate";
  content: string;
};

type Status =
  | "PERMISSION"
  | "WAITING"
  | "AI_SPEAKING"
  | "IDLE"
  | "LISTENING"
  | "FINALIZING"
  | "COMPLETED";

export default function InterviewAttemptPage() {
  const { jobInterviewId } = useParams<{ jobInterviewId: string }>();
  const router = useRouter();

  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>("PERMISSION");
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const { user } = useAuth();

  const searchParams = useSearchParams();
  const jobApplicationId = Number(searchParams.get("applicationId"));

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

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
      // await loadInterview();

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
    if (recognitionRef.current) return; // 🔒 lock

    const SR = getSpeechRecognition();
    if (!SR) {
      alert("Speech recognition not supported");
      return;
    }

    window.speechSynthesis.cancel();

    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setStatus("LISTENING");

    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      recognition.stop();
      recognitionRef.current = null;
      sendAnswer(transcript);
    };

    recognition.onerror = () => {
      recognitionRef.current = null;
      setStatus("IDLE");
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setStatus("IDLE");
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const sendAnswer = async (answer: string) => {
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

      router.push(`/dashboard/candidate/interviews/${jobInterviewId}/feedback`);
      return;
    }

    speak(data.reply, () => {
      setStatus("IDLE");
      setTimeout(() => startListening(), 600);
    });
  };

  const cleanup = async () => {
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
      setStatus("IDLE");
      return;
    }

    setMessages([{ role: "ai", content: data.question }]);
    setStatus("AI_SPEAKING");

    speak(data.question, () => {
      setStatus("IDLE");
      startListening();
    });
  };

  const endInterview = async () => {
    if (
      !confirm(
        "Are you sure you want to end the interview early? This cannot be undone."
      )
    )
      return;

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

    router.push(`/dashboard/candidate/interviews/${jobInterviewId}/feedback`);
  };

  if (status === "PERMISSION") {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white border rounded-lg p-8 max-w-md text-center space-y-4">
          <VideoCameraIcon className="w-12 h-12 mx-auto text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-700">
            Camera & Microphone Access
          </h1>
          <p className="text-sm text-gray-500">
            Please allow camera and microphone access to continue.
          </p>

          {permissionError && (
            <p className="text-sm text-red-600">{permissionError}</p>
          )}

          <button
            onClick={requestPermissions}
            className="w-full bg-blue-600 text-white py-3 rounded-lg"
          >
            Allow & Continue
          </button>
        </div>
      </div>
    );
  }

  if (status === "WAITING") {
    return (
      <div className="h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-5xl w-full bg-white border rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold text-gray-700">
              Interview Instructions
            </h1>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2">
              <li>Ensure you are in a quiet environment</li>
              <li>Answer clearly and confidently</li>
              <li>Do not refresh or leave fullscreen</li>
              <li>Your responses are being evaluated</li>
            </ul>

            <button
              onClick={startInterviewFromBackend}
              className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg flex items-center gap-2"
            >
              <PlayIcon className="w-5 h-5" />
              Start Interview
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-gray-700">Camera Preview</p>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full aspect-video rounded-lg bg-black object-cover scale-x-[-1]"
            />
            <p className="text-xs text-gray-500">
              Make sure your face is clearly visible
            </p>
          </div>
        </div>
      </div>
    );
  }

  const STATUS_TEXT = {
    AI_SPEAKING: "AI is asking a question…",
    LISTENING: "Listening to your answer…",
    IDLE: "You may answer now",
    WAITING: "Get ready to begin",
  };

  const lastAIMessage = [...messages].reverse().find((m) => m.role === "ai");

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="bg-white border rounded-lg px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <ChatBubbleLeftRightIcon className="w-6 h-6 text-blue-600" />
          <div>
            <h1 className="font-semibold text-gray-700">AI Interview</h1>
            <p className="text-sm text-gray-500">Live interview simulation</p>
          </div>
        </div>
        <span className="text-sm text-gray-500">
          Interview #{jobInterviewId.slice(0, 6)}
        </span>
      </div>

      <div className="bg-blue-50 border border-blue-200 text-blue-700 text-sm rounded-lg px-4 py-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
        {STATUS_TEXT[status]}
      </div>

      {/* Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border rounded-lg p-6 flex flex-col items-center space-y-4">
          <p className="font-medium text-gray-700">AI Interviewer</p>
          <AIAvatar speaking={status === "AI_SPEAKING"} />
        </div>

        <div className="bg-white border rounded-lg p-6 flex flex-col items-center space-y-4">
          <p className="font-medium text-gray-700">You</p>

          {/* Camera Feed */}
          <div className="w-full aspect-video rounded-lg overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {/* <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
  Camera On
</div> */}
          </div>
          <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
            Camera On
          </div>

          {status === "LISTENING" && (
            <div className="absolute bottom-2 right-2 bg-green-600 text-white text-xs px-2 py-1 rounded animate-pulse">
              Listening
            </div>
          )}

          {/* Mic Activity */}
          <MicWaveform active={status === "LISTENING"} />
        </div>
      </div>

      {lastAIMessage && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
          <p className="text-xs text-indigo-500 font-medium mb-1">
            Current Question
          </p>
          <p className="text-indigo-900 font-medium">{lastAIMessage.content}</p>
        </div>
      )}

      {/* Chat */}
      <div
        ref={chatRef}
        className="bg-white border rounded-lg p-4 max-h-80 overflow-y-auto space-y-4"
      >
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${
              m.role === "ai" ? "justify-start" : "justify-end"
            }`}
          >
            <div
              className={`max-w-[70%] px-4 py-2 rounded-lg text-sm ${
                m.role === "ai"
                  ? "bg-gray-100 text-gray-800"
                  : "bg-blue-600 text-white"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
      </div>

      {status === "FINALIZING" && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm rounded-lg px-4 py-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-yellow-600 animate-pulse" />
          Finalizing your interview and generating feedback…
        </div>
      )}

      {/* Controls */}
      <div className="bg-white border rounded-lg p-6 flex justify-center gap-6">
        {status !== "COMPLETED" && status !== "FINALIZING" && (
          <>
            {status === "IDLE" && (
              <button
                onClick={startListening}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg flex items-center gap-2"
              >
                <MicrophoneIcon className="w-5 h-5" />
                Answer Now
              </button>
            )}

            {status === "LISTENING" && (
              <div className="text-sm text-gray-500">
                Listening… speak clearly
              </div>
            )}

            <button
              onClick={endInterview}
              className="px-6 py-3 border border-red-200 text-red-600 rounded-lg flex items-center gap-2"
            >
              <PhoneXMarkIcon className="w-5 h-5" />
              End
            </button>
          </>
        )}
      </div>
    </div>
  );
}
