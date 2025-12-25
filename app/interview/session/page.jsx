'use client';

import { useEffect, useRef, useState } from "react";
import {
  MicrophoneIcon,
  CheckCircleIcon,
  PauseIcon,
  PlayIcon,
  HomeIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { startInterview, sendAnswer, endInterview } from "@/lib/api";

export default function InterviewPage() {
  const [stage, setStage] = useState("config");
  const [sessionId, setSessionId] = useState(null);

  const [form, setForm] = useState({
    role: "Frontend Developer",
    level: "Mid",
    tone: "Balanced",
    focusAreas: "React, JavaScript, System Design",
  });

  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [finalSummary, setFinalSummary] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);
  const synthRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveTranscript]);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    return () => {
      synthRef.current?.cancel();
    };
  }, []);

  function speak(text) {
    if (!text) return;
    
    synthRef.current.cancel();

    const voices = synthRef.current.getVoices();
    const voice = voices.find(v => v.name.includes("Google")) || voices[0];

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.rate = 0.9;
    utterance.pitch = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onpause = () => setIsPaused(true);
    utterance.onresume = () => setIsPaused(false);

    synthRef.current.speak(utterance);
  }

  function pauseSpeaking() {
    if (synthRef.current.speaking) {
      synthRef.current.pause();
      setIsPaused(true);
    }
  }

  function resumeSpeaking() {
    if (synthRef.current.paused) {
      synthRef.current.resume();
      setIsPaused(false);
    }
  }

  async function startFromConfig() {
    try {
      const permission = await navigator.permissions.query({ name: "microphone" });
      if (permission.state === "granted") {
        startInterviewFlow();
      } else {
        setStage("permission");
      }
    } catch {
      setStage("permission");
    }
  }

  async function requestMicPermission() {
    await navigator.mediaDevices.getUserMedia({ audio: true });
    startInterviewFlow();
  }

  async function startInterviewFlow() {
    const res = await startInterview({
      ...form,
      focusAreas: form.focusAreas.split(",").map(s => s.trim()),
    });

    setSessionId(res.sessionId);
    setStage("chat");
    setMessages([{ role: "ai", text: res.question }]);
    
    if (res.spokenText) {
      speak(res.spokenText);
    }
  }

  function startListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event) => {
      let transcript = "";
      let isFinal = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript = event.results[i][0].transcript;
        isFinal = event.results[i].isFinal;
        
        if (isFinal) {
          setLiveTranscript(transcript);
          recognition.stop();
          finishAnswer(transcript);
        } else {
          setLiveTranscript(transcript);
        }
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
  }

  async function finishAnswer(answer) {
    setListening(false);
    setLiveTranscript("");
    setMessages(prev => [...prev, { role: "user", text: answer }]);

    try {
      const res = await sendAnswer({ sessionId, answer });
      
      setTimeout(() => {
        setMessages(prev => [...prev, { role: "ai", text: res.spokenText }]);
        if (res.spokenText) {
          speak(res.spokenText);
        }
      }, 600);

      if (res.shouldEnd) {
        setTimeout(() => endInterviewFlow(), 1200);
      }
    } catch (error) {
      console.error("Error sending answer:", error);
    }
  }

  async function endInterviewFlow() {
    stopListening();
    synthRef.current?.cancel();
    setIsSpeaking(false);
    setIsPaused(false);

    try {
      const summary = await endInterview({ sessionId });
      setFinalSummary(summary);
      setStage("feedback");
      
      if (summary.spokenText) {
        speak(summary.spokenText);
      }
    } catch (error) {
      console.error("Error ending interview:", error);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white text-gray-900">
      {stage === "config" && (
        <ConfigScreen form={form} setForm={setForm} onNext={startFromConfig} />
      )}

      {stage === "permission" && (
        <PermissionScreen onGrant={requestMicPermission} />
      )}

      {stage === "chat" && (
        <InterviewInterface
          form={form}
          messages={messages}
          listening={listening}
          liveTranscript={liveTranscript}
          isSpeaking={isSpeaking}
          isPaused={isPaused}
          onStartListening={startListening}
          onStopListening={stopListening}
          onEndInterview={endInterviewFlow}
          onPauseSpeaking={pauseSpeaking}
          onResumeSpeaking={resumeSpeaking}
          chatEndRef={chatEndRef}
        />
      )}

      {stage === "feedback" && finalSummary && (
        <FeedbackScreen summary={finalSummary} />
      )}
    </main>
  );
}

/* ================= COMPONENTS ================= */

function PermissionScreen({ onGrant }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8 text-center">
        <div className="h-20 w-20 mx-auto mb-6 rounded-full bg-blue-100 flex items-center justify-center">
          <MicrophoneIcon className="h-10 w-10 text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold mb-4">Microphone Permission</h2>
        <p className="text-gray-600 mb-8">
          We need microphone access to conduct the voice interview.
          Please allow microphone permission when prompted.
        </p>
        <button
          onClick={onGrant}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
        >
          Allow & Start Interview
        </button>
        <p className="text-sm text-gray-500 mt-4">
          Your voice data is processed in real-time and not stored
        </p>
      </div>
    </div>
  );
}

function ConfigScreen({ form, setForm, onNext }) {
  const roles = ["Frontend Developer", "Backend Developer", "Full-Stack Developer", "DevOps Engineer", "Mobile Developer"];
  const levels = ["Junior", "Mid", "Senior", "Lead"];
  const tones = ["Friendly", "Balanced", "Strict", "Technical"];

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="max-w-xl w-full bg-white rounded-2xl p-4">
        <div className="text-center mb-4 border-b border-b-gray-100 pb-4">
          <MicrophoneIcon className="h-12 w-12 p-2 rounded-full mx-auto  bg-blue-500 text-white" />
          <h1 className="text-2xl font-bold text-gray-900">Start your Interview</h1>
          <p className="text-gray-600 text-sm">Configure your practice interview</p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role:</label>
            <div className="flex flex-wrap gap-2">
              {roles.map(role => (
                <button
                  key={role}
                  onClick={() => setForm({...form, role})}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                    form.role === role 
                      ? "border-blue-500 bg-blue-50 text-blue-700" 
                      : "border-gray-300 text-gray-700 hover:border-gray-400"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Experience Level:</label>
            <div className="flex gap-2">
              {levels.map(level => (
                <button
                  key={level}
                  onClick={() => setForm({...form, level})}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-medium transition ${
                    form.level === level 
                      ? "border-blue-500 bg-blue-50 text-blue-700" 
                      : "border-gray-300 text-gray-700 hover:border-gray-400"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Interviewer Tone:</label>
            <div className="flex gap-2">
              {tones.map(tone => (
                <button
                  key={tone}
                  onClick={() => setForm({...form, tone})}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-medium transition ${
                    form.tone === tone 
                      ? "border-blue-500 bg-blue-50 text-blue-700" 
                      : "border-gray-300 text-gray-700 hover:border-gray-400"
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Focus Areas:</label>
            <textarea
              value={form.focusAreas}
              onChange={(e) => setForm({...form, focusAreas: e.target.value})}
              className="w-full h-24 px-4 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none resize-none"
              placeholder="React, JavaScript, System Design, Algorithms..."
            />
            <p className="text-xs text-gray-500">Separate topics with commas</p>
          </div>

          <button
            onClick={onNext}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Start Interview
          </button>
        </div>
      </div>
    </div>
  );
}

function InterviewInterface({
  form,
  messages,
  listening,
  liveTranscript,
  isSpeaking,
  isPaused,
  onStartListening,
  onStopListening,
  onEndInterview,
  onPauseSpeaking,
  onResumeSpeaking,
  chatEndRef
}) {
  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">{form.role} Interview</h1>
            <p className="text-sm text-gray-600">Level: {form.level} • Tone: {form.tone}</p>
          </div>
          <button
            onClick={onEndInterview}
            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition text-sm font-medium"
          >
            End Interview
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Left: Speaker Boxes */}
        <div className="w-1/2 p-6 border-r border-gray-200">
          {/* Interviewer Box */}
          <div className={`mb-6 rounded-xl border-2 p-6 transition-all duration-300 ${
            isSpeaking 
              ? "border-blue-500 bg-blue-50 shadow-lg" 
              : "border-gray-200 bg-white"
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className={`h-3 w-3 rounded-full ${isSpeaking ? "bg-blue-500 animate-pulse" : "bg-gray-300"}`} />
                  <h3 className="font-semibold text-gray-900">Interviewer</h3>
                </div>
                <p className="text-sm text-gray-600">AI Interviewer • {form.tone} Mode</p>
              </div>
              
              {isSpeaking && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={isPaused ? onResumeSpeaking : onPauseSpeaking}
                    className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50"
                  >
                    {isPaused ? (
                      <PlayIcon className="h-5 w-5 text-gray-700" />
                    ) : (
                      <PauseIcon className="h-5 w-5 text-gray-700" />
                    )}
                  </button>
                </div>
              )}
            </div>
            
            {/* Sound Waves Animation */}
            {isSpeaking && (
              <div className="flex items-center justify-center gap-1 mb-4">
                {[1, 2, 3, 2, 1].map((height, i) => (
                  <div
                    key={i}
                    className={`w-1 bg-blue-500 rounded-full animate-pulse`}
                    style={{
                      height: `${height * 6}px`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: '0.8s'
                    }}
                  />
                ))}
              </div>
            )}
            
            <p className={`text-gray-700 ${isSpeaking ? "font-medium" : ""}`}>
              {isSpeaking ? "Speaking..." : "Ready for your response"}
            </p>
          </div>

          {/* Candidate Box */}
          <div className={`rounded-xl border-2 p-6 transition-all duration-300 ${
            listening 
              ? "border-green-500 bg-green-50 shadow-lg" 
              : "border-gray-200 bg-white"
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className={`h-3 w-3 rounded-full ${listening ? "bg-green-500 animate-pulse" : "bg-gray-300"}`} />
                  <h3 className="font-semibold text-gray-900">You</h3>
                </div>
                <p className="text-sm text-gray-600">Candidate</p>
              </div>
              
              {listening && (
                <div className="text-sm text-green-600 font-medium">
                  Recording...
                </div>
              )}
            </div>
            
            {/* Mic Waves Animation */}
            {listening && (
              <div className="flex items-center justify-center gap-1 mb-4">
                {[1, 2, 3, 4, 3, 2, 1].map((height, i) => (
                  <div
                    key={i}
                    className={`w-1 bg-green-500 rounded-full animate-pulse`}
                    style={{
                      height: `${height * 8}px`,
                      animationDelay: `${i * 0.07}s`,
                      animationDuration: '0.6s'
                    }}
                  />
                ))}
              </div>
            )}
            
            <p className={`text-gray-700 ${listening ? "font-medium" : ""}`}>
              {listening 
                ? (liveTranscript || "Listening... Speak clearly")
                : "Click the mic to answer"
              }
            </p>
          </div>
        </div>

        {/* Right: Chat Transcript */}
        <div className="w-1/2 p-6 bg-gray-50 overflow-y-auto">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Conversation</h3>
          
          <div className="space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl ${
                  message.role === "ai" 
                    ? "bg-blue-100 border border-blue-200" 
                    : "bg-white border border-gray-200 ml-auto max-w-[85%]"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`h-2 w-2 rounded-full ${message.role === "ai" ? "bg-blue-500" : "bg-green-500"}`} />
                  <span className="text-sm font-medium text-gray-700">
                    {message.role === "ai" ? "Interviewer" : "You"}
                  </span>
                </div>
                <p className="text-gray-800">{message.text}</p>
              </div>
            ))}
            
            {listening && liveTranscript && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl ml-auto max-w-[85%]">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm font-medium text-green-700">
                    Speaking...
                  </span>
                </div>
                <p className="text-gray-800 italic">{liveTranscript}</p>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border-t border-gray-200 px-6 py-6">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-center gap-6">
            {/* Timer/Status */}
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">00:00</div>
              <div className="text-sm text-gray-600">Duration</div>
            </div>
            
            {/* Main Mic Button */}
            <button
              onClick={listening ? onStopListening : onStartListening}
              className={`h-16 w-16 rounded-full flex items-center justify-center transition-all ${
                listening 
                  ? "bg-red-500 hover:bg-red-600 animate-pulse" 
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              <MicrophoneIcon className="h-7 w-7 text-white" />
            </button>
            
            {/* Status Indicator */}
            <div className="text-center">
              <div className={`text-lg font-medium ${
                listening ? "text-green-600" : "text-gray-700"
              }`}>
                {listening ? "Recording" : "Ready"}
              </div>
              <div className="text-sm text-gray-600">
                {listening ? "Click to stop" : "Click to speak"}
              </div>
            </div>
          </div>
          
          <div className="text-center mt-4">
            <p className="text-sm text-gray-500">
              Speak clearly. Your response will be analyzed after you stop speaking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// import { 
//   CheckCircleIcon,
//   HomeIcon,
//   ArrowPathIcon,
//   TrophyIcon,
//   ExclamationTriangleIcon,
//   LightBulbIcon,
//   ChartBarIcon,
//   ChatBubbleLeftRightIcon
// } from '@heroicons/react/24/outline';

// import { 
//   CheckCircleIcon,
//   HomeIcon,
//   ArrowPathIcon,
//   ChartBarIcon
// } from '@heroicons/react/24/outline';

function FeedbackScreen({ summary }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <div className="max-w-xl w-full bg-white rounded-2xl p-4">
        <div className="text-center mb-8 border-b border-gray-100 pb-6">
          <div className="h-12 w-12 p-2 rounded-full bg-emerald-500 mx-auto flex items-center justify-center">
            <CheckCircleIcon className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mt-4">Interview Complete</h1>
          <p className="text-gray-600">Here&apos;s your detailed feedback</p>
        </div>

        {/* Score */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-4 bg-gray-50 px-6 py-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2">
              {/* <ChartBarIcon className="h-6 w-6 text-blue-600" /> */}
              <div className="text-left">
                <div className="text-sm text-gray-600">Overall Score</div>
                <div className="text-4xl font-bold text-gray-900">{summary.score}<span className="text-lg text-gray-500">/10</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback Sections */}
        <div className="space-y-6 mb-8">
          <div className="border border-gray-200 rounded-lg">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-medium text-gray-900">Strengths</h3>
            </div>
            <div className="p-4">
              <ul className="space-y-3">
                {summary.strengths.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2"></div>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-medium text-gray-900">Areas to Improve</h3>
            </div>
            <div className="p-4">
              <ul className="space-y-3">
                {summary.weaknesses.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-amber-500 mt-2"></div>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-medium text-gray-900">Recommendations</h3>
            </div>
            <div className="p-4">
              <ul className="space-y-3">
                {summary.improvementTips.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-2"></div>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => window.location.href = '/'}
            className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition flex items-center justify-center gap-2"
          >
            <HomeIcon className="h-5 w-5" />
            Back to Home
          </button>
          <button
            onClick={() => window.location.reload()}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
          >
            <ArrowPathIcon className="h-5 w-5" />
            Practice Again
          </button>
        </div>
      </div>
    </div>
  );
}
// function FeedbackSection({ title, items, iconColor, bgColor, borderColor }) {
//   return (
//     <div className={`${bgColor} border ${borderColor} rounded-xl p-6`}>
//       <h3 className={`font-semibold text-lg mb-4 ${iconColor}`}>{title}</h3>
//       <ul className="space-y-3">
//         {items.map((item, index) => (
//           <li key={index} className="flex items-start gap-3">
//             <div className={`h-2 w-2 mt-2 rounded-full ${iconColor.replace('text-', 'bg-')}`} />
//             <span className="text-gray-700">{item}</span>
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// }