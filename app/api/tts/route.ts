import { jsonError } from "@/lib/http";
import { parseBody } from "@/lib/validation";
import { z } from "zod";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { getAuthenticatedUser } from "@/lib/interview-helpers";
import { rateLimit } from "@/lib/rate-limit";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const limiter = rateLimit({
      key: `tts:${user.id}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!limiter.ok) {
      return jsonError("Rate limit exceeded. Try again later.", 429);
    }

    const body = await parseBody(
      req,
      z
        .object({
          text: z.string(),
          voice: z.string().optional(),
        })
        .passthrough(),
    );

    if (body.success === false) {
      return jsonError(
        "Invalid request",
        400,
        JSON.stringify(body.error.flatten()),
      );
    }

    const { text, voice } = body.data;
    if (!text || typeof text !== "string") {
      return jsonError("Text is required", 400);
    }

    if (text.length > 1000) {
      return jsonError("Text too long (max 1000 chars)", 400);
    }

    // Calmer default male voice.
    const selectedVoice = voice === "female" ? "nova" : "onyx";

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
  } catch (err: any) {
    console.error("TTS error:", err);
    return jsonError("Internal server error", 500, err.message);
  }
}
