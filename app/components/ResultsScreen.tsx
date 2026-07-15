import type { Summary } from "@/lib/summarize";
import { formatAnalyzedAgo, type ErrorPresentation } from "../ui-helpers";
import AskingForTeaCard from "./AskingForTeaCard";
import ClaimsCard from "./ClaimsCard";
import LanguageChips from "./LanguageChips";
import SentimentBar from "./SentimentBar";
import SidesCard from "./SidesCard";
import ThemeCard from "./ThemeCard";

export interface AnalyzeResult {
  summary: Summary;
  commentCount: number;
  totalCount: number;
  repliesCount: number;
  analyzedAt: string;
  cached: boolean;
}

interface ResultsScreenProps {
  url: string;
  result: AnalyzeResult;
  busy: boolean;
  onRequestRefresh: () => void;
  refreshError: ErrorPresentation | null;
}

function truncateUrl(url: string, max = 42): string {
  if (url.length <= max) return url;
  return `${url.slice(0, max - 1)}…`;
}

export default function ResultsScreen({ url, result, busy, onRequestRefresh, refreshError }: ResultsScreenProps) {
  const { summary, commentCount, totalCount, repliesCount, analyzedAt, cached } = result;

  return (
    <section className="results">
      <header className="results-header">
        <p className="results-url" title={url}>
          {truncateUrl(url)}
        </p>
        <p className="results-count">
          <span className="results-count-number">{totalCount}</span>
          comments analyzed
        </p>
        {cached && <p className="cached-note">cached · analyzed {formatAnalyzedAgo(analyzedAt)}</p>}
      </header>

      <ClaimsCard claims={summary.claims} />

      <AskingForTeaCard data={summary.askingForTea} />

      <SidesCard sides={summary.sides} />

      <SentimentBar sentiment={summary.sentiment} />

      {summary.themes.length > 0 && (
        <div className="card themes-card">
          <span className="eyebrow">Themes</span>
          <div className="themes">
            {summary.themes.map((theme, i) => (
              <ThemeCard key={theme.name} theme={theme} index={i} />
            ))}
          </div>
        </div>
      )}

      <LanguageChips languages={summary.languages} />

      {summary.tagAFriendCount > 0 && (
        <p className="tag-a-friend">
          <span className="tag-a-friend-number">{summary.tagAFriendCount}</span> people tagged a friend — high share
          signal
        </p>
      )}

      {summary.notable.length > 0 && (
        <div className="notable">
          <h2 className="section-label">Notable</h2>
          <ul className="notable-list">
            {summary.notable.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {refreshError && (
        <div className="inline-error" role="alert">
          <p className="inline-error-title">{refreshError.title}</p>
          <p className="inline-error-body">{refreshError.body}</p>
        </div>
      )}

      <footer className="results-footer">
        <span className="results-footer-text">
          Fetched {totalCount} comments ({repliesCount} replies) · analyzed {commentCount} ·{" "}
          {formatAnalyzedAgo(analyzedAt)}
        </span>
        <button type="button" className="btn-secondary" onClick={onRequestRefresh} disabled={busy}>
          {busy ? "Refreshing…" : "Refresh"}
        </button>
      </footer>
    </section>
  );
}
