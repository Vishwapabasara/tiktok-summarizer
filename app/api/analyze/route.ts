import { NextRequest, NextResponse } from "next/server";
import { getComments } from "@/lib/comments";
import { isSummary, summarizeComments } from "@/lib/summarize";
import { getSupabaseAdmin, type SummaryRow } from "@/lib/supabase";
import { resolveVideoId } from "@/lib/tiktok";

export const runtime = "nodejs";
export const maxDuration = 300;

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

interface AnalyzeRequestBody {
  url?: string;
  forceRefresh?: boolean;
}

export async function POST(request: NextRequest) {
  let body: AnalyzeRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawUrl = body.url?.trim();
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing 'url'" }, { status: 400 });
  }

  let videoId: string;
  let resolvedUrl: string;
  try {
    ({ videoId, resolvedUrl } = await resolveVideoId(rawUrl));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  if (!body.forceRefresh) {
    const { data, error } = await supabase.from("summaries").select("*").eq("video_id", videoId).maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (data) {
      const row = data as SummaryRow;
      const ageMs = Date.now() - new Date(row.created_at).getTime();
      if (ageMs < CACHE_TTL_MS && isSummary(row.summary)) {
        return NextResponse.json({
          summary: row.summary,
          commentCount: row.comment_count,
          totalCount: row.total_count,
          repliesCount: row.replies_count,
          analyzedAt: row.created_at,
          cached: true,
        });
      }
    }
  }

  try {
    const { total, analyzed, comments } = await getComments(resolvedUrl);
    if (comments.length === 0) {
      return NextResponse.json({ error: "No comments found for this video" }, { status: 422 });
    }

    const repliesCount = comments.filter((c) => c.isReply).length;
    const summary = await summarizeComments(comments);
    const analyzedAt = new Date().toISOString();

    const { error: upsertError } = await supabase.from("summaries").upsert({
      video_id: videoId,
      url: resolvedUrl,
      summary,
      comment_count: analyzed,
      total_count: total,
      replies_count: repliesCount,
      created_at: analyzedAt,
    });

    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    return NextResponse.json({
      summary,
      commentCount: analyzed,
      totalCount: total,
      repliesCount,
      analyzedAt,
      cached: false,
    });
  } catch (error) {
    console.error("[/api/analyze] failed:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
