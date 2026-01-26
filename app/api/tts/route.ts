import { NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function POST(req: Request) {
  const { text, voice } = await req.json();

  const selectedVoice =
    voice === "female" ? "nova" : "alloy"; // safe default

    console.log("voice",voice);

  const audio = await openai.audio.speech.create({
    model: "gpt-4o-mini-tts",
    voice: selectedVoice,
    input: text,
    // format: "mp3",
  });

  const buffer = Buffer.from(await audio.arrayBuffer());

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
