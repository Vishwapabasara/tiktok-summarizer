"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Summary } from "@/lib/summarize";

interface AnalyzeResult {
  summary: Summary;
  commentCount: number;
  analyzedAt: string;
  cached: boolean;
}

type Stage = "idle" | "fetching" | "analyzing" | "error";

const FETCH_TO_ANALYZE_MS = 35000;

function formatAnalyzedAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const phaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (phaseTimer.current) clearTimeout(phaseTimer.current);
    };
  }, []);

  async function runAnalyze(forceRefresh: boolean) {
    setErrorMessage(null);
    setStage("fetching");

    phaseTimer.current = setTimeout(() => setStage("analyzing"), FETCH_TO_ANALYZE_MS);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, forceRefresh }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }
      setResult(data);
      setStage("idle");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : String(error));
      setStage("error");
    } finally {
      if (phaseTimer.current) clearTimeout(phaseTimer.current);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setResult(null);
    runAnalyze(false);
  }

  const isLoading = stage === "fetching" || stage === "analyzing";

  return (
    <main className="page">
      <h1>TikTok Comment Summarizer</h1>
      <p className="subtitle">Paste a TikTok video link to summarize its comments across languages.</p>

      <form className="url-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.tiktok.com/@user/video/123... or vt.tiktok.com/..."
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !url.trim()}>
          {isLoading ? "Working…" : "Analyze"}
        </button>
      </form>

      {isLoading && (
        <p className="status">{stage === "fetching" ? "Fetching comments… (30–90s)" : "Analyzing…"}</p>
      )}

      {stage === "error" && errorMessage && <p className="error">{errorMessage}</p>}

      {result && <Results result={result} onRefresh={() => runAnalyze(true)} isLoading={isLoading} />}
    </main>
  );
}

function Results({
  result,
  onRefresh,
  isLoading,
}: {
  result: AnalyzeResult;
  onRefresh: () => void;
  isLoading: boolean;
}) {
  const { summary, commentCount, analyzedAt } = result;

  return (
    <section className="results">
      <div className="chips">
        {summary.languages.map((lang) => (
          <span key={lang.lang} className="chip">
            {lang.lang} · {Math.round(lang.sharePct)}%
          </span>
        ))}
      </div>

      <div>
        <SentimentBar sentiment={summary.sentiment} />
      </div>

      <p className="tag-a-friend">
        {summary.tagAFriendCount} comments were just tagging a friend (excluded from analysis)
      </p>

      <div className="themes">
        {summary.themes.map((theme) => (
          <article key={theme.name} className="theme-card">
            <h2>{theme.name}</h2>
            <p className="theme-summary">{theme.summary}</p>
            <ul className="quotes">
              {theme.quotes.map((quote, i) => (
                <li key={i} className="quote">
                  <p className="quote-translated">&ldquo;{quote.translated}&rdquo;</p>
                  <p className="quote-original">{quote.original}</p>
                  <div className="quote-meta">
                    <span className="lang-tag">{quote.lang}</span>
                    <span>{quote.likes} likes</span>
                  </div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {summary.notable.length > 0 && (
        <div className="notable">
          <h2>Notable</h2>
          <ul>
            {summary.notable.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      <footer className="footer">
        <span>
          Based on {commentCount} comments · analyzed {formatAnalyzedAgo(analyzedAt)}
        </span>
        <button onClick={onRefresh} disabled={isLoading}>
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </footer>
    </section>
  );
}

function SentimentBar({ sentiment }: { sentiment: Summary["sentiment"] }) {
  const total = sentiment.positive + sentiment.neutral + sentiment.negative || 1;
  const positivePct = (sentiment.positive / total) * 100;
  const neutralPct = (sentiment.neutral / total) * 100;
  const negativePct = (sentiment.negative / total) * 100;

  return (
    <div className="sentiment">
      <div className="sentiment-bar">
        <div className="sentiment-segment positive" style={{ width: `${positivePct}%` }} />
        <div className="sentiment-segment neutral" style={{ width: `${neutralPct}%` }} />
        <div className="sentiment-segment negative" style={{ width: `${negativePct}%` }} />
      </div>
      <div className="sentiment-labels">
        <span>Positive {Math.round(sentiment.positive)}%</span>
        <span>Neutral {Math.round(sentiment.neutral)}%</span>
        <span>Negative {Math.round(sentiment.negative)}%</span>
      </div>
    </div>
  );
}
