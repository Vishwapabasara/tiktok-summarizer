import { ApifyClient } from "apify-client";
import type { RawComment } from "./summarize";

const ACTOR_ID = "clockworks/tiktok-comments-scraper";
const MAX_REPLIES_PER_COMMENT = 5;
const MIN_REPLIES_TO_FETCH = 2;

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
  cid?: string;
  text?: string;
  diggCount?: number;
  createTimeISO?: string;
  repliesToId?: string | null;
  replyCommentTotal?: number | null;
}

export interface GetCommentsResult {
  total: number;
  analyzed: number;
  comments: RawComment[];
}

export async function getComments(videoUrl: string, limit = 2000): Promise<GetCommentsResult> {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("APIFY_TOKEN is not set");
  }

  const client = new ApifyClient({ token });

  const run = await client.actor(ACTOR_ID).call({
    postURLs: [videoUrl],
    commentsPerPost: limit,
    maxRepliesPerComment: MAX_REPLIES_PER_COMMENT,
  });

  const { items } = await client.dataset(run.defaultDatasetId).listItems();
  const rawItems = items as ApifyCommentItem[];

  const topLevelByCid = new Map<string, ApifyCommentItem>();
  for (const item of rawItems) {
    if (item.cid && !item.repliesToId) {
      topLevelByCid.set(item.cid, item);
    }
  }

  const comments: RawComment[] = [];
  let fallbackIdCounter = 0;

  for (const item of rawItems) {
    const text = item.text?.trim();
    if (!text) continue;

    const isReply = Boolean(item.repliesToId);
    if (isReply) {
      const parent = item.repliesToId ? topLevelByCid.get(item.repliesToId) : undefined;
      const parentReplyTotal = parent?.replyCommentTotal ?? 0;
      if (!parent || parentReplyTotal < MIN_REPLIES_TO_FETCH) continue;
    }

    comments.push({
      id: item.cid ?? `fallback-${fallbackIdCounter++}`,
      text,
      likes: item.diggCount ?? 0,
      time: item.createTimeISO ?? new Date().toISOString(),
      mentionOnly: isMentionOnly(text),
      isReply,
      parentId: isReply ? item.repliesToId ?? null : null,
    });
  }

  return {
    total: comments.length,
    analyzed: comments.length,
    comments,
  };
}
