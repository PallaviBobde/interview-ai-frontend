'use client';

import { useEffect } from 'react';

export default function AIVoicePlayer({ text }) {
  useEffect(() => {
    if (!text) return;

    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1;
    speechSynthesis.speak(utterance);
  }, [text]);

  return (
    <div className="bg-white p-6 rounded-lg shadow max-w-xl text-center">
      <p className="text-lg font-medium text-gray-700">{text}</p>
    </div>
  );
}
