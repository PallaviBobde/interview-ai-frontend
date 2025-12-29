export default function TranscriptViewer({ transcript }) {
  return (
    <div className="bg-white p-4 rounded shadow">
      <h3 className="font-semibold mb-3">Interview Transcript</h3>

      <div className="space-y-2 text-sm">
        {transcript?.map((msg, idx) => (
          <div key={idx}>
            <b>{msg.sender === 'ai' ? 'AI' : 'Candidate'}:</b>{' '}
            {msg.message_text}
          </div>
        ))}
      </div>
    </div>
  );
}
