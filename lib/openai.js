import OpenAI from "openai";

// OpenAI client instance for AI interview functionality
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export default openai;
