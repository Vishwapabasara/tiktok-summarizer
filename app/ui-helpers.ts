export function isLikelyTikTokUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (!host.endsWith("tiktok.com")) return false;
  if (host === "vt.tiktok.com" || host === "vm.tiktok.com") return true;
  return /\/@[\w.-]+\/video\/\d+/.test(parsed.pathname);
}

export function formatAnalyzedAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export interface ErrorPresentation {
  title: string;
  body: string;
}

export function classifyError(message: string): ErrorPresentation {
  const lower = message.toLowerCase();

  if (lower.includes("block")) {
    return { title: "TikTok blocked this fetch", body: "It usually clears in a minute. Try again." };
  }
  if (
    lower.includes("private") ||
    lower.includes("removed") ||
    lower.includes("deleted") ||
    lower.includes("unavailable") ||
    lower.includes("not found")
  ) {
    return { title: "This video is private or has been deleted", body: "There are no public comments to read." };
  }
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("gateway")) {
    return { title: "This video's comments took too long", body: "Try again — the next attempt is usually faster." };
  }
  if (lower.includes("no comments found")) {
    return { title: "No comments to analyze", body: "This video doesn't have any comments yet." };
  }
  if (lower.includes("could not extract a tiktok video id")) {
    return { title: "That link didn't resolve", body: "Double-check it's a TikTok video link and try again." };
  }
  return { title: "Something went wrong", body: message };
}

export interface LanguageDisplay {
  emoji: string;
  code: string;
}

const LANGUAGE_DISPLAY_MAP: Array<{ match: RegExp; emoji: string; code: string }> = [
  { match: /english/i, emoji: "🇬🇧", code: "EN" },
  { match: /^en$/i, emoji: "🇬🇧", code: "EN" },
  { match: /sinhala/i, emoji: "🇱🇰", code: "SI" },
  { match: /^si$/i, emoji: "🇱🇰", code: "SI" },
  { match: /tamil/i, emoji: "🇱🇰", code: "TA" },
  { match: /hindi/i, emoji: "🇮🇳", code: "HI" },
  { match: /spanish/i, emoji: "🇪🇸", code: "ES" },
  { match: /french/i, emoji: "🇫🇷", code: "FR" },
  { match: /arabic/i, emoji: "🇸🇦", code: "AR" },
  { match: /portuguese/i, emoji: "🇵🇹", code: "PT" },
  { match: /indonesian/i, emoji: "🇮🇩", code: "ID" },
  { match: /japanese/i, emoji: "🇯🇵", code: "JA" },
  { match: /korean/i, emoji: "🇰🇷", code: "KO" },
  { match: /mixed/i, emoji: "🌐", code: "MIX" },
];

export function getLanguageDisplay(lang: string): LanguageDisplay {
  const found = LANGUAGE_DISPLAY_MAP.find((entry) => entry.match.test(lang));
  if (found) return { emoji: found.emoji, code: found.code };
  const code =
    lang
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "??";
  return { emoji: "🌐", code };
}

export interface LoadingStage {
  label: string;
  index: number;
}

const LOADING_STAGES: Array<{ upTo: number; label: string }> = [
  { upTo: 3, label: "Resolving link" },
  { upTo: 45, label: "Fetching comments (this takes up to 90s)" },
  { upTo: 70, label: "Reading them in every language" },
  { upTo: Infinity, label: "Writing your summary" },
];

export const LOADING_STAGE_COUNT = LOADING_STAGES.length;

export function getLoadingStage(elapsedSeconds: number): LoadingStage {
  const index = LOADING_STAGES.findIndex((stage) => elapsedSeconds < stage.upTo);
  const resolvedIndex = index === -1 ? LOADING_STAGES.length - 1 : index;
  return { label: LOADING_STAGES[resolvedIndex].label, index: resolvedIndex };
}
