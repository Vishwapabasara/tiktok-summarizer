"use client";

import { useEffect, useState } from "react";
import type { Sentiment } from "@/lib/summarize";

interface SentimentBarProps {
  sentiment: Sentiment;
}

export default function SentimentBar({ sentiment }: SentimentBarProps) {
  const total = sentiment.positive + sentiment.neutral + sentiment.negative || 1;
  const positivePct = (sentiment.positive / total) * 100;
  const neutralPct = (sentiment.neutral / total) * 100;
  const negativePct = (sentiment.negative / total) * 100;

  const [filled, setFilled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setFilled(true), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="sentiment">
      <h2 className="section-label">Sentiment</h2>
      <div
        className="sentiment-bar"
        role="img"
        aria-label={`${Math.round(sentiment.positive)}% positive, ${Math.round(sentiment.neutral)}% neutral, ${Math.round(sentiment.negative)}% negative`}
      >
        <span
          className="sentiment-segment sentiment-positive"
          style={{ width: filled ? `${positivePct}%` : "0%" }}
        />
        <span className="sentiment-segment sentiment-neutral" style={{ width: filled ? `${neutralPct}%` : "0%" }} />
        <span
          className="sentiment-segment sentiment-negative"
          style={{ width: filled ? `${negativePct}%` : "0%" }}
        />
      </div>
      <div className="sentiment-legend">
        <span>
          <i className="legend-dot legend-dot-positive" aria-hidden="true" />
          Positive <b>{Math.round(sentiment.positive)}%</b>
        </span>
        <span>
          <i className="legend-dot legend-dot-neutral" aria-hidden="true" />
          Neutral <b>{Math.round(sentiment.neutral)}%</b>
        </span>
        <span>
          <i className="legend-dot legend-dot-negative" aria-hidden="true" />
          Negative <b>{Math.round(sentiment.negative)}%</b>
        </span>
      </div>
    </div>
  );
}
