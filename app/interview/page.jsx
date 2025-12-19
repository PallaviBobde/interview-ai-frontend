'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MicrophoneIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';
import { startInterview, sendAnswer, endInterview } from '@/lib/api';

export default function InterviewChatPage() {
  const [stage, setStage] = useState('permission');
  const [sessionId, setSessionId] = useState(null);
  const [listening, setListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [messages, setMessages] = useState([]);

  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);

  /* ================= AUTO SCROLL ================= */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTranscript]);

  /* ================= SPEAK ================= */
  function speak(text) {
    if (!text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  /* ================= PERMISSION ================= */
  async function requestMicPermission() {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      startInterviewFlow();
    } catch {
      alert('Microphone permission required');
    }
  }

  /* ================= START ================= */
  async function startInterviewFlow() {
    const config = JSON.parse(
      sessionStorage.getItem('interview_config') || '{}'
    );

    const res = await startInterview({
      ...config,
      focusAreas: config.focusAreas
        ? config.focusAreas.split(',').map((s) => s.trim())
        : [],
    });

    setSessionId(res.sessionId);
    setStage('chat');

    addAIMessage(res.question);
    speak(res.spokenText);
  }

  /* ================= CHAT HELPERS ================= */
  function addAIMessage(text) {
    setMessages((prev) => [
      ...prev,
      { role: 'ai', text },
    ]);
  }

  function addUserMessage(text) {
    setMessages((prev) => [
      ...prev,
      { role: 'user', text },
    ]);
  }

  /* ================= LISTEN ================= */
  function startListening() {
    const SR =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        event.results[i].isFinal
          ? (finalText += t)
          : (interim += t);
      }

      setLiveTranscript(finalText || interim);

      if (finalText) {
        recognition.stop();
        finishAnswer(finalText);
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  }

  /* ================= SEND ANSWER ================= */
  async function finishAnswer(answer) {
    setListening(false);
    setLiveTranscript('');
    addUserMessage(answer);

    const res = await sendAnswer({ sessionId, answer });

    if (res.evaluation) {
      addAIMessage(`💡 ${res.evaluation}`);
    }

    addAIMessage(res.nextQuestion);
    speak(res.spokenText);

    if (res.shouldEnd) finishInterview();
  }

  /* ================= END ================= */
  async function finishInterview() {
    const summary = await endInterview({ sessionId });

    addAIMessage(`✅ Interview completed. Score: ${summary.score}/10`);
    addAIMessage(`🟢 Strengths:\n- ${summary.strengths.join('\n- ')}`);
    addAIMessage(`🔴 Improve:\n- ${summary.weaknesses.join('\n- ')}`);
    addAIMessage(`📌 Tips:\n- ${summary.improvementTips.join('\n- ')}`);

    speak(summary.spokenText);
  }

  /* ================= UI ================= */
  return (
    <main className="h-screen bg-slate-950 flex flex-col">

      {/* PERMISSION */}
      {stage === 'permission' && (
        <div className="m-auto text-center space-y-4">
          <MicrophoneIcon className="h-12 w-12 mx-auto text-indigo-400" />
          <p className="text-slate-300">
            Enable microphone to start interview
          </p>
          <button
            onClick={requestMicPermission}
            className="bg-indigo-600 px-6 py-3 rounded-xl text-white"
          >
            Start Interview
          </button>
        </div>
      )}

      {/* CHAT */}
      {stage === 'chat' && (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm
                  ${
                    m.role === 'ai'
                      ? 'bg-slate-800 text-white self-start'
                      : 'bg-indigo-600 text-white self-end ml-auto'
                  }`}
              >
                {m.role === 'ai' && (
                  <div className="flex items-center gap-1 mb-1 text-xs text-slate-400">
                    <SpeakerWaveIcon className="h-3 w-3" />
                    Interviewer
                  </div>
                )}
                {m.text}
              </div>
            ))}

            {/* LIVE TRANSCRIPT */}
            {listening && (
              <div className="max-w-[80%] ml-auto bg-indigo-500/30 text-white rounded-2xl px-4 py-3 text-sm italic">
                {liveTranscript || 'Listening…'}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* MIC BAR */}
          <div className="border-t border-slate-800 p-4 flex justify-center">
            <button
              onClick={startListening}
              disabled={listening}
              className={`h-16 w-16 rounded-full flex items-center justify-center
                ${listening ? 'bg-red-500 animate-pulse' : 'bg-indigo-600'}
              `}
            >
              <MicrophoneIcon className="h-7 w-7 text-white" />
            </button>
          </div>
        </>
      )}
    </main>
  );
}
