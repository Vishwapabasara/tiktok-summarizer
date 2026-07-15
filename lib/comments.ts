import { ApifyClient } from "apify-client";
import type { RawComment } from "./summarize";

const ACTOR_ID = "clockworks/tiktok-comments-scraper";

const MENTION_RE = /@[\w.]+/g;
// ‍ = zero-width joiner, ️ = variation selector-16 (emoji presentation)
const EMOJI_RE = /[\p{Extended_Pictographic}\p{Regional_Indicator}‍️]/gu;

/**
 * A comment is "mention only" if, once every @handle and emoji is stripped
 * out, nothing meaningful is left (e.g. "@Dana [flag emojis] [laugh emoji]" or "@Ama_Tirusha").
 */
export function isMentionOnly(text: string): boolean {
  if (!/@[\w.]+/.test(text)) return false;
  const stripped = text.replace(MENTION_RE, "").replace(EMOJI_RE, "").trim();
  return stripped.length === 0;
}

interface ApifyCommentItem {
  text?: string;
  diggCount?: number;
  createTimeISO?: string;
}

export async function getComments(videoUrl: string, limit = 2000): Promise<RawComment[]> {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("APIFY_TOKEN is not set");
  }

  const client = new ApifyClient({ token });

  const run = await client.actor(ACTOR_ID).call({
    postURLs: [videoUrl],
    commentsPerPost: limit,
    maxRepliesPerComment: 0,
  });

  const { items } = await client.dataset(run.defaultDatasetId).listItems();

  const comments: RawComment[] = [];
  for (const item of items as ApifyCommentItem[]) {
    const text = item.text?.trim();
    if (!text) continue;
    comments.push({
      text,
      likes: item.diggCount ?? 0,
      time: item.createTimeISO ?? new Date().toISOString(),
      mentionOnly: isMentionOnly(text),
    });
  }

  return comments;
}
