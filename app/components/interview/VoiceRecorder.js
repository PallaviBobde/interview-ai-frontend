'use client';

export default function VoiceRecorder({ onTranscript }) {
  function startListening() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech Recognition not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onTranscript(transcript);
    };

    recognition.start();
  }

  return (
    <button
      onClick={startListening}
      className="bg-green-600 text-white px-4 py-3 rounded-full"
    >
      🎤 Answer
    </button>
  );
}
