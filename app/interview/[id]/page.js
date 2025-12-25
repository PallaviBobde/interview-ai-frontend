'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export default function Interview({ params }) {
  const [answer, setAnswer] = useState('');
  const [messages, setMessages] = useState([]);

  async function send() {
    const res = await api(`/interviews/${params.id}/message`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    });

    setMessages([...messages, answer, res.question]);
    setAnswer('');
  }

  return (
    <div className="p-6">
      <h1 className="font-bold">AI Interview</h1>

      <div className="border p-4 h-64 overflow-y-auto mt-4">
        {messages.map((m, i) => (
          <p key={i}>{m}</p>
        ))}
      </div>

      <input
        className="border p-2 w-full mt-4"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />

      <button onClick={send} className="mt-2 border px-4 py-2">
        Send
      </button>
    </div>
  );
}
