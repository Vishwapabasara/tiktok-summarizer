import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-flash-latest";
const MAX_503_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 1000;

export interface RawComment {
  id: string;
  text: string;
  likes: number;
  time: string;
  mentionOnly: boolean;
  isReply: boolean;
  parentId: string | null;
}

export interface Quote {
  original: string;
  translated: string;
  lang: string;
  likes: number;
}

export interface Claim {
  claim: string;
  whoItsAbout: string;
  evidence: Quote[];
  intensity: "whisper" | "widespread";
  disputed: boolean;
}

export interface AskingForTea {
  count: number;
  topQuestions: string[];
}

export interface Side {
  position: string;
  sharePct: number;
  sampleQuotes: Quote[];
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
  claims: Claim[];
  askingForTea: AskingForTea;
  sides: Side[];
  themes: Theme[];
  languages: LanguageShare[];
  sentiment: Sentiment;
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

function truncateForTag(text: string, max = 60): string {
  const clean = text.replace(/\n+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

function buildPrompt(comments: RawComment[]): string {
  const byId = new Map(comments.map((c) => [c.id, c] as const));

  const commentLines = comments
    .map((c) => {
      const tags: string[] = [];
      if (c.mentionOnly) tags.push("tag-only");
      if (c.isReply) {
        const parent = c.parentId ? byId.get(c.parentId) : undefined;
        tags.push(parent ? `reply to: "${truncateForTag(parent.text)}"` : "reply");
      }
      const tagStr = tags.length ? ` [${tags.join("; ")}]` : "";
      return `- (${c.likes} likes)${tagStr} ${c.text.replace(/\n+/g, " ")}`;
    })
    .join("\n");

  return `You are analyzing every comment (and reply) on a TikTok video. The comments are multilingual (this set may contain English, Sinhala, and other languages).

Comments (like count first, any tags in brackets, then text):
${commentLines}

NO comment is too small to matter. Short comments like "so.." or "what happen?" are real signals, not noise — never discard a comment just because it's short. Aggregate short or vague comments into "askingForTea" (people begging for context or gossip) or "sides" (if they're taking a position) rather than ignoring them. Comments tagged [tag-only] are still comments — count them toward tagAFriendCount, but don't invent opinions for them that they don't contain.

Analyze ALL comments above and respond with STRICT JSON only (no markdown fences, no commentary) matching exactly this shape:

{
  "claims": [
    {
      "claim": "string — phrase as what commenters allege, e.g. 'Commenters claim she ended a pregnancy', never as verified fact",
      "whoItsAbout": "string",
      "evidence": [{ "original": "string", "translated": "string", "lang": "string", "likes": number }],
      "intensity": "whisper" or "widespread",
      "disputed": boolean
    }
  ],
  "askingForTea": {
    "count": number,
    "topQuestions": ["string"]
  },
  "sides": [
    {
      "position": "string",
      "sharePct": number,
      "sampleQuotes": [{ "original": "string", "translated": "string", "lang": "string", "likes": number }]
    }
  ],
  "themes": [
    {
      "name": "string",
      "summary": "string (in English)",
      "quotes": [{ "original": "string", "translated": "string", "lang": "string", "likes": number }]
    }
  ],
  "languages": [{ "lang": "string (language code or name)", "sharePct": number }],
  "sentiment": { "positive": number, "neutral": number, "negative": number },
  "tagAFriendCount": number,
  "notable": ["string"]
}

Rules:
- "claims" are rumors, allegations, or scandal-adjacent speculation commenters are making about the people involved (e.g. cheating, breakups, pregnancy, a forced marriage). Every claim's "claim" text must read as an allegation commenters are making, never as established fact. Set "disputed": true whenever other commenters push back on or contradict the claim. Set "intensity" to "widespread" when many, or heavily-liked, comments repeat it, and "whisper" when only one or two low-liked comments mention it. Return an empty array if there are no such claims.
- "askingForTea" aggregates every comment that is just asking what happened, begging for context, or asking for "the tea" — including one-word or very short ones. Set "count" to the true number of such comments, and "topQuestions" to a few representative ones (English, paraphrased if needed). If there are none, return { "count": 0, "topQuestions": [] }.
- "sides" appears only when commenters clearly split into two or more camps or positions on an issue. Each side's "sharePct" is that camp's rough share among commenters who took a position (not all commenters). Return an empty array if commenters aren't really split.
- Summarize across ALL languages in English, even though every quote must preserve the original text.
- Every quote object everywhere (evidence, sampleQuotes, themes.quotes) must include original, translated, lang, and likes.
- Weight themes, claims, and sides by the total like counts of the comments supporting them — heavily-liked comments should shape the analysis and its ordering far more than lightly-liked ones.
- Put unusual patterns (e.g. controversy, repeated questions directed at the creator) into "notable" as short English strings.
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

export function isSummary(value: unknown): value is Summary {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;

  const askingForTea = v.askingForTea as Record<string, unknown> | null | undefined;
  const sentiment = v.sentiment as Record<string, unknown> | null | undefined;

  return (
    Array.isArray(v.claims) &&
    Array.isArray(v.sides) &&
    Array.isArray(v.themes) &&
    Array.isArray(v.languages) &&
    Array.isArray(v.notable) &&
    typeof v.tagAFriendCount === "number" &&
    typeof askingForTea === "object" &&
    askingForTea !== null &&
    typeof askingForTea.count === "number" &&
    Array.isArray(askingForTea.topQuestions) &&
    typeof sentiment === "object" &&
    sentiment !== null &&
    typeof sentiment.positive === "number" &&
    typeof sentiment.neutral === "number" &&
    typeof sentiment.negative === "number"
  );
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

function tryParseSummary(rawText: string): Summary | null {
  try {
    const parsed: unknown = JSON.parse(stripMarkdownFences(rawText));
    return isSummary(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function getStructuredSummary(ai: GoogleGenAI, prompt: string): Promise<Summary> {
  let rawText = await callGeminiWithBackoff(ai, prompt);
  const parsed = tryParseSummary(rawText);
  if (parsed) return parsed;

  rawText = await callGeminiWithBackoff(ai, prompt);
  const retryParsed = tryParseSummary(rawText);
  if (retryParsed) return retryParsed;

  throw new Error(`Gemini response did not match the expected Summary shape after retry.\nRaw response:\n${rawText}`);
}

export async function summarizeComments(comments: RawComment[]): Promise<Summary> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildPrompt(comments);
  return getStructuredSummary(ai, prompt);
}
