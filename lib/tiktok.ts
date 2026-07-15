const VIDEO_ID_RE = /tiktok\.com\/@[\w.-]+\/video\/(\d+)/;

export interface ResolvedVideo {
  videoId: string;
  resolvedUrl: string;
}

/**
 * Extracts the numeric video ID from a full TikTok URL
 * (tiktok.com/@user/video/ID), or resolves a short link
 * (vt.tiktok.com/..., vm.tiktok.com/...) by following its redirect first.
 */
export async function resolveVideoId(inputUrl: string): Promise<ResolvedVideo> {
  let url = inputUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  const directMatch = url.match(VIDEO_ID_RE);
  if (directMatch) {
    return { videoId: directMatch[1], resolvedUrl: url };
  }

  const response = await fetch(url, { method: "GET", redirect: "follow" });
  const finalUrl = response.url;
  const match = finalUrl.match(VIDEO_ID_RE);
  if (!match) {
    throw new Error(`Could not extract a TikTok video ID from URL: ${inputUrl}`);
  }
  return { videoId: match[1], resolvedUrl: finalUrl };
}
