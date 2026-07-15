import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-flash-latest";
const MAX_503_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 1000;

export interface RawComment {
  text: string;
  likes: number;
  time: string;
  mentionOnly: boolean;
}

export interface Quote {
  original: string;
  translated: string;
  lang: string;
  likes: number;
}

export interface Theme {
  name: string;
  summary: string;
  quotes: Quote[];
}

export interface LanguageShare {
  lang: string;
  sharePct: number;
}

export interface Sentiment {
  positive: number;
  neutral: number;
  negative: number;
}

export interface Summary {
  languages: LanguageShare[];
  sentiment: Sentiment;
  themes: Theme[];
  tagAFriendCount: number;
  notable: string[];
}

function isRetryableUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number; message?: string };
  if (err.status === 503) return true;
  return typeof err.message === "string" && (err.message.includes("503") || err.message.includes("UNAVAILABLE"));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildPrompt(commentsForPrompt: RawComment[], tagAFriendCount: number): string {
  const commentLines = commentsForPrompt
    .map((c) => `- (${c.likes} likes) ${c.text.replace(/\n+/g, " ")}`)
    .join("\n");

  return `You are analyzing comments on a TikTok video. The comments below are multilingual (this set may contain English, Sinhala, and other languages).

Comments (like count first, then text):
${commentLines}

Additional context: there are ${tagAFriendCount} comments that were excluded from the list above because they only tag/mention another user (e.g. "@username") and contain no real opinion. Use this count only for the "tagAFriendCount" field; do not invent quotes for them.

Analyze ALL comments above and respond with STRICT JSON only (no markdown fences, no commentary) matching exactly this shape:

{
  "languages": [{ "lang": "string (language code or name)", "sharePct": number }],
  "sentiment": { "positive": number, "neutral": number, "negative": number },
  "themes": [
    {
      "name": "string",
      "summary": "string (in English)",
      "quotes": [
        { "original": "string (original text)", "translated": "string (English translation)", "lang": "string", "likes": number }
      ]
    }
  ],
  "tagAFriendCount": number,
  "notable": ["string"]
}

Rules:
- Summarize across ALL languages in English, even though quotes should preserve the original text.
- Every quote must include both the original text and an English translation, plus its language code and like count.
- Weight themes by total like counts of the comments supporting them, so heavily-liked comments should shape the themes and their ordering more than lightly-liked ones.
- Put unusual patterns (e.g. controversy, repeated questions directed at the creator) into the "notable" array as short English strings.
- "tagAFriendCount" must equal ${tagAFriendCount}.
- Sentiment values should be percentages that sum to approximately 100.
- Respond with raw JSON only: no markdown code fences, no leading/trailing text.`;
}

function stripMarkdownFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

async function callGeminiWithBackoff(ai: GoogleGenAI, prompt: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_503_ATTEMPTS; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
      });
      const text = response.text;
      if (!text) throw new Error("Empty response from Gemini");
      return text;
    } catch (error) {
      lastError = error;
      if (!isRetryableUnavailable(error) || attempt === MAX_503_ATTEMPTS) {
        throw error;
      }
      const backoffMs = BASE_BACKOFF_MS * 2 ** (attempt - 1);
      await sleep(backoffMs);
    }
  }
  throw lastError;
}

async function getStructuredSummary(ai: GoogleGenAI, prompt: string): Promise<Summary> {
  let rawText = await callGeminiWithBackoff(ai, prompt);
  try {
    return JSON.parse(stripMarkdownFences(rawText)) as Summary;
  } catch {
    rawText = await callGeminiWithBackoff(ai, prompt);
    try {
      return JSON.parse(stripMarkdownFences(rawText)) as Summary;
    } catch (secondError) {
      const message = secondError instanceof Error ? secondError.message : String(secondError);
      throw new Error(`Failed to parse Gemini response as JSON after retry: ${message}\nRaw response:\n${rawText}`);
    }
  }
}

export async function summarizeComments(comments: RawComment[]): Promise<Summary> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const realComments = comments.filter((c) => !c.mentionOnly);
  const mentionOnlyCount = comments.length - realComments.length;

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(realComments, mentionOnlyCount);
  return getStructuredSummary(ai, prompt);
}
