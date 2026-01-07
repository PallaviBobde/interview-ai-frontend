"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { interviewApi } from "../../../../../lib/api";
import {
  MicrophoneIcon,
  PhoneXMarkIcon,
  PlayIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/solid";

/* ---------------- SPEECH HELPERS ---------------- */

const getSpeechRecognition = () =>
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

const speak = (text, onEnd) => {
  if (!text || typeof window === "undefined") return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;

  utterance.onend = () => onEnd && onEnd();

  window.speechSynthesis.speak(utterance);
};

/* ---------------- UI COMPONENTS ---------------- */

function MicWaveform({ active }) {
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

function AIAvatar({ speaking }) {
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

/* ---------------- PAGE ---------------- */

export default function InterviewAttemptPage() {
  const { attemptId } = useParams();
  const router = useRouter();

  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("WAITING"); 
  // WAITING | AI_SPEAKING | IDLE | LISTENING | COMPLETED

  const recognitionRef = useRef(null);
  const chatRef = useRef(null);

  /* ---------------- AUTO SCROLL ---------------- */

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  /* ---------------- RESUME INTERVIEW ---------------- */

  useEffect(() => {
    const load = async () => {
      try {
        const res = await interviewApi.resumeAttempt(attemptId);

        if (!res?.messages?.length) {
          setMessages([
            { role: "ai", content: "Let's begin. Tell me about yourself." },
          ]);
        } else {
          setMessages(res.messages);
        }
      } catch (err) {
        alert("Unable to resume interview");
      }
    };

    load();
  }, [attemptId]);

  /* ---------------- START ---------------- */

  const startInterview = () => {
    const firstAI = messages.find((m) => m.role === "ai");
    if (!firstAI) return;

    setStatus("AI_SPEAKING");
    speak(firstAI.content, () => setStatus("IDLE"));
  };

  /* ---------------- LISTEN ---------------- */

  const startListening = () => {
    if (status !== "IDLE") return;

    const SR = getSpeechRecognition();
    if (!SR) return alert("Speech recognition not supported in this browser");

    window.speechSynthesis.cancel();

    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setStatus("LISTENING");

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      recognition.stop();
      sendAnswer(transcript);
    };

    recognition.onerror = () => setStatus("IDLE");
    recognition.onend = () => setStatus("IDLE");

    recognitionRef.current = recognition;
    recognition.start();
  };

  /* ---------------- SEND ANSWER ---------------- */

  const sendAnswer = async (answer) => {
    setMessages((m) => [...m, { role: "candidate", content: answer }]);
    setStatus("AI_SPEAKING");

    const res = await interviewApi.sendMessage({
      interview_attempt_id: attemptId,
      message: answer,
    });

    if (!res?.reply) {
      setStatus("IDLE");
      return;
    }

    setMessages((m) => [...m, { role: "ai", content: res.reply }]);

    if (res.reply.toLowerCase().includes("concludes the interview")) {
      setStatus("COMPLETED");
      return;
    }

    speak(res.reply, () => setStatus("IDLE"));
  };

  /* ---------------- END ---------------- */

  const endInterview = async () => {
    if (!confirm("End interview?")) return;

    recognitionRef.current?.abort();
    setStatus("COMPLETED");

    await interviewApi.endAttempt(attemptId);
    router.push(`/dashboard/candidate/interviews/${attemptId}/feedback`);
  };

  /* ---------------- RENDER ---------------- */

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-lg px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <ChatBubbleLeftRightIcon className="w-6 h-6 text-blue-600" />
          <div>
            <h1 className="font-semibold text-gray-900">AI Interview</h1>
            <p className="text-sm text-gray-500">Live interview simulation</p>
          </div>
        </div>
        <span className="text-sm text-gray-500">
          Attempt #{attemptId?.slice(0, 6)}
        </span>
      </div>

      {/* Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* AI */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col items-center justify-center space-y-4">
          <p className="font-medium text-gray-700">AI Interviewer</p>
          <AIAvatar speaking={status === "AI_SPEAKING"} />
          <p
            className={`text-sm ${
              status === "AI_SPEAKING" ? "text-blue-600" : "text-gray-400"
            }`}
          >
            {status === "AI_SPEAKING" ? "Speaking…" : "Idle"}
          </p>
        </div>

        {/* Candidate */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col items-center justify-center space-y-4">
          <p className="font-medium text-gray-700">You</p>
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center ${
              status === "LISTENING"
                ? "bg-green-100 text-green-600"
                : "bg-gray-100 text-gray-400"
            }`}
          >
            <MicrophoneIcon className="w-10 h-10" />
          </div>
          <MicWaveform active={status === "LISTENING"} />
          <p
            className={`text-sm ${
              status === "LISTENING" ? "text-green-600" : "text-gray-400"
            }`}
          >
            {status === "LISTENING" ? "Listening…" : "Muted"}
          </p>
        </div>
      </div>

      {/* Chat */}
      <div
        ref={chatRef}
        className="bg-white border border-gray-200 rounded-lg p-4 max-h-80 overflow-y-auto space-y-4"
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

      {/* Controls */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 flex justify-center gap-6">
        {status === "WAITING" ? (
          <button
            onClick={startInterview}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <PlayIcon className="w-5 h-5" />
            Start Interview
          </button>
        ) : status !== "COMPLETED" ? (
          <>
            <button
              onClick={startListening}
              disabled={status !== "IDLE"}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
              <MicrophoneIcon className="w-5 h-5" />
              Speak
            </button>

            <button
              onClick={endInterview}
              className="px-6 py-3 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 flex items-center gap-2"
            >
              <PhoneXMarkIcon className="w-5 h-5" />
              End
            </button>
          </>
        ) : (
          <button
            onClick={endInterview}
            className="px-6 py-3 bg-green-600 text-white rounded-lg"
          >
            View Feedback
          </button>
        )}
      </div>
    </div>
  );
}
