"use client";

import { JSX } from "react";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon,
  ComputerDesktopIcon,
  ExclamationTriangleIcon,
  MicrophoneIcon,
  PhoneXMarkIcon,
  PlayIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";
import { AIAvatar } from "./InterviewUI";
import Button from "@/app/components/ui/Button";

export type Stage = "permission" | "instructions" | "interview" | "finalizing";
export type TurnPhase =
  | "TRANSITION"
  | "USER_SPEAKING"
  | "USER_SILENT"
  | "AI_THINKING"
  | "AI_SPEAKING";

export type InterviewMeta = {
  jobTitle: string;
  interviewTitle: string;
  interviewType: string;
  difficulty: string;
  totalQuestions: number;
  durationMin: number;
};

export function turnPhaseLabel(phase: TurnPhase): string {
  switch (phase) {
    case "USER_SPEAKING":
      return "Listening...";
    case "USER_SILENT":
      return "Ready";
    case "AI_THINKING":
      return "Thinking...";
    case "AI_SPEAKING":
      return "Speaking...";
    default:
      return "Transitioning...";
  }
}

export function PermissionStage({
  error,
  onAllow,
  interviewMeta,
}: {
  error: string | null;
  onAllow: () => void;
  interviewMeta: InterviewMeta | null;
}): JSX.Element {
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl p-6 md:p-8 space-y-6">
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

        <div>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">
            Camera & Microphone Access
          </h1>
          <p className="text-sm text-gray-500">
            Required for the realtime AI interview
          </p>
        </div>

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
                <li>Audio is used only for interview processing</li>
                <li>No browser speech-synthesis fallback is used</li>
                <li>Interview integrity metrics are tracked server-side</li>
              </ul>
            </div>
          </div>
        </div>

        {interviewMeta && (
          <div className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
            <span className="text-sm font-semibold text-gray-900 capitalize">
              {interviewMeta.jobTitle}
            </span>
            <div className="flex flex-wrap gap-2 mt-3">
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

        <div className="space-y-3 pt-2">
          <Button
            onClick={onAllow}
            className="w-full bg-[#39b7fb] hover:bg-[#2aaae9] text-white py-3 px-4"
            leftIcon={<VideoCameraIcon className="w-4 h-4" />}
          >
            Allow Access & Continue
          </Button>
          <p className="text-xs text-gray-400 text-center">
            You&apos;ll be prompted to allow camera and microphone.
          </p>
        </div>
      </div>
    </div>
  );
}

export function InstructionStage({
  videoRef,
  onStart,
  interviewMeta,
  hasExistingAttempt,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onStart: () => void;
  interviewMeta: InterviewMeta | null;
  hasExistingAttempt: boolean;
}): JSX.Element {
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="w-full max-w-6xl bg-white border border-gray-200 rounded-2xl grid md:grid-cols-2 gap-6 p-6 md:p-8">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
              Step 2 of 3
            </span>
            <span className="text-xs text-gray-400">Setup</span>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-1">
              Interview Instructions
            </h2>
            <p className="text-sm text-gray-500">
              Realtime voice mode uses strict turn-taking and interruption handling.
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
            <p className="text-sm font-semibold text-gray-900 mb-3">
              Important guidelines
            </p>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>Use a quiet environment and stable internet</li>
              <li>Do not leave fullscreen during the interview</li>
              <li>You can interrupt AI naturally by speaking</li>
              <li>Speak clearly and wait for AI to finish audio</li>
            </ul>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              onClick={onStart}
              leftIcon={<PlayIcon className="w-4 h-4" />}
              className="w-full bg-[#39b7fb] hover:bg-[#2aaae9] text-white py-3 px-4"
            >
              {hasExistingAttempt ? "Resume Interview" : "Start Interview"}
            </Button>
            {interviewMeta && (
              <p className="text-xs text-gray-400 text-center">
                {interviewMeta.totalQuestions} questions • {interviewMeta.durationMin} minutes
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#39b7fb]/10">
              <VideoCameraIcon className="h-4 w-4 text-[#39b7fb]" />
            </div>
            <span className="text-sm font-medium text-gray-700">Camera Preview</span>
          </div>

          <div className="relative aspect-video bg-black rounded-xl overflow-hidden border-2 border-gray-200">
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
        </div>
      </div>
    </div>
  );
}

export function LiveInterviewStage({
  status,
  videoRef,
  onEnd,
  interviewSecondsLeft,
  interviewMeta,
  currentQuestion,
  notice,
}: {
  status: TurnPhase;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onEnd: () => void;
  interviewSecondsLeft: number;
  interviewMeta: InterviewMeta | null;
  currentQuestion: string | null;
  notice: string | null;
}): JSX.Element {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const timerColor =
    interviewSecondsLeft < 60
      ? "text-rose-600"
      : interviewSecondsLeft < 180
        ? "text-amber-600"
        : "text-gray-900";

  const isAiSpeaking = status === "AI_SPEAKING";
  const isAiThinking = status === "AI_THINKING";
  const isUserSpeaking = status === "USER_SPEAKING";

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="p-2 rounded-lg bg-[#39b7fb]/10">
            <SparklesIcon className="w-5 h-5 text-[#39b7fb]" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-900">
              {interviewMeta?.jobTitle || "AI Interview"}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">{turnPhaseLabel(status)}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg">
            <ClockIcon className="w-4 h-4 text-gray-500" />
            <span className={`text-sm font-mono font-medium ${timerColor}`}>
              {formatTime(interviewSecondsLeft)}
            </span>
          </div>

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

      <div className="flex-1 px-6 py-6 grid md:grid-cols-2 gap-6 items-stretch">
        <div
          className={`
            relative h-full rounded-2xl border-2 p-6
            flex flex-col items-center justify-center gap-6
            transition-all duration-300
            ${
              isAiSpeaking
                ? "border-blue-500 bg-gradient-to-br from-blue-50 to-white"
                : isUserSpeaking
                  ? "border-emerald-500 bg-gradient-to-br from-emerald-50 to-white"
                  : "border-gray-200 bg-gray-50"
            }
          `}
        >
          <AIAvatar speaking={isAiSpeaking} />
          <p className="text-sm font-medium text-gray-900">AI Interviewer</p>

          {isAiThinking && (
            <span className="text-xs px-4 py-2 rounded-full bg-gray-100 text-gray-600 flex items-center gap-2">
              <ArrowPathIcon className="w-3 h-3 animate-spin" />
              Thinking...
            </span>
          )}

          {isAiSpeaking && (
            <span className="text-xs px-4 py-2 rounded-full bg-[#39b7fb]/10 text-[#39b7fb]">
              Speaking...
            </span>
          )}

          {isUserSpeaking && (
            <span className="text-xs px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-2">
              <MicrophoneIcon className="w-3 h-3" />
              Listening...
            </span>
          )}
        </div>

        <div className="relative">
          <div className="relative h-full rounded-2xl overflow-hidden bg-black border-2 border-gray-200">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />

            <div className="absolute top-4 left-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-black/60 backdrop-blur-sm text-white rounded-lg">
                <UserIcon className="w-3 h-3" />
                You
              </span>
            </div>
          </div>
        </div>
      </div>

      {currentQuestion && (
        <div className="px-6 py-4 bg-gradient-to-r from-[#39b7fb]/5 to-transparent border-t border-gray-100">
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
              <p className="text-xs font-medium text-gray-500 mb-1">Current Question</p>
              <p className="text-sm text-gray-900 leading-relaxed">{currentQuestion}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FinalizingStage(): JSX.Element {
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="bg-white border border-gray-200 rounded-2xl px-8 py-10 text-center max-w-md">
        <div className="mx-auto w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
          <CheckCircleIcon className="w-8 h-8 text-emerald-600" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Interview Completed</h3>
        <p className="text-sm text-gray-500 mb-6">
          Finalizing your interview and saving your responses.
        </p>
        <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
          <ArrowPathIcon className="w-3 h-3 animate-spin" />
          Redirecting to dashboard...
        </div>
      </div>
    </div>
  );
}

export function AccessErrorStage({
  title,
  message,
  onBack,
}: {
  title: string;
  message: string;
  onBack: () => void;
}): JSX.Element {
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
        <Button variant="secondary" className="w-full" onClick={onBack}>
          Back to Interviews
        </Button>
      </div>
    </div>
  );
}

export function AppModal({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  cancelLabel = "Cancel",
  danger = false,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  cancelLabel?: string;
  danger?: boolean;
}): JSX.Element {
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        <p className="mt-2 text-sm text-gray-600">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button size="sm" variant={danger ? "danger" : undefined} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
