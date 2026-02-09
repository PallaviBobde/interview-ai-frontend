import { jsonError, jsonOk } from "@/lib/http";
import OpenAI from "openai";
import { getAuthenticatedUser } from "@/lib/interview-helpers";
import { rateLimit } from "@/lib/rate-limit";
import { extractText } from "unpdf";
import mammoth from "mammoth";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const limiter = rateLimit({
      key: `parse-resume:${user.id}`,
      limit: 8,
      windowMs: 60_000,
    });
    if (!limiter.ok) {
      return jsonError("Rate limit exceeded. Try again later.", 429);
    }

    const formData = await request.formData();
    const fileEntry = formData.get("resume");

    if (!(fileEntry instanceof File)) {
      return jsonError("No file uploaded", 400);
    }

    const file = fileEntry;

    const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_FILE_BYTES) {
      return jsonError("File too large (max 5MB)", 413);
    }

    const bytes = await file.arrayBuffer();

    let resumeText = "";

    try {
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        // Use Uint8Array for unpdf
        const uint8Array = new Uint8Array(bytes);
        const result = await extractText(uint8Array);

        // unpdf returns { totalPages, text: string[] } - text is an ARRAY
        if (Array.isArray(result.text)) {
          resumeText = result.text.join("\n");
        } else if (typeof result.text === "string") {
          resumeText = result.text;
        } else if (typeof result === "string") {
          resumeText = result;
        }
      } else if (
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        file.name.endsWith(".docx")
      ) {
        // Use Buffer for mammoth
        const buffer = Buffer.from(bytes);
        const result = await mammoth.extractRawText({ buffer });
        resumeText = result.value;
      } else {
        return jsonError("Please upload a PDF or DOCX file", 400);
      }
    } catch (extractError) {
      console.error("Text extraction error:", extractError);
      return jsonError("Failed to read file", 500, extractError.message);
    }

    // Ensure resumeText is a string and has content
    if (typeof resumeText !== "string") {
      console.error("Resume text is not a string, type:", typeof resumeText);
      return jsonError("Failed to extract text properly", 400);
    }

    if (!resumeText.trim()) {
      console.error("Resume text is empty");
      return jsonError("No text found in the document", 400);
    }

    const MAX_RESUME_CHARS = 20000;
    if (resumeText.length > MAX_RESUME_CHARS) {
      resumeText = resumeText.slice(0, MAX_RESUME_CHARS);
    }

    // Use OpenAI to parse the resume
    const completion = await openai.chat.completions.create(
      {
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a resume parser. Extract structured information from resumes and return valid JSON only.",
          },
          {
            role: "user",
            content: `Parse this resume and extract structured data. Return ONLY a JSON object (no markdown, no explanations).

Resume Text:
${resumeText}

Required JSON format:
{
  "first_name": "string or null",
  "last_name": "string or null",
  "about": "string or null",
  "phone_no": "string or null",
  "current_role": "string or null",
  "current_company": "string or null",
  "current_location": "string or null",
  "skills": [
    {
      "name": "string",
      "experience_years": number
    }
  ],
  "experience_years": number or null,
  "linkedin_url": "string or null",
  "github_url": "string or null",
  "portfolio_url": "string or null",
  "work_experience": [
    {
      "company_name": "string",
      "role": "string",
      "start_date": "YYYY-MM",
      "end_date": "YYYY-MM or empty string",
      "currently_working": boolean,
      "description": "string"
    }
  ],
  "projects": [
    {
      "project_name": "string",
      "project_link": "string or null",
      "description": "string"
    }
  ],
  "education": [
    {
      "degree": "string",
      "university": "string",
      "start_year": "YYYY",
      "end_year": "YYYY"
    }
  ]
}`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
        max_tokens: 2000,
      },
      {
        signal: AbortSignal.timeout(20000),
      },
    );

    const parsedData = JSON.parse(completion.choices[0].message.content);
    return jsonOk(parsedData);
  } catch (error) {
    console.error("Resume parsing error:", error);
    return jsonError("Failed to parse resume", 500, error.message);
  }
}
