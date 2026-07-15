"use client";

import { useState } from "react";
import type { Quote } from "@/lib/summarize";

interface QuoteItemProps {
  quote: Quote;
}

function isEnglishQuote(quote: Quote): boolean {
  const lang = quote.lang.toLowerCase();
  if (lang.includes("english") || lang === "en") return true;
  return quote.original.trim() === quote.translated.trim();
}

export default function QuoteItem({ quote }: QuoteItemProps) {
  const [expanded, setExpanded] = useState(false);
  const skipOriginal = isEnglishQuote(quote);
  const isLong = quote.translated.length > 130 || quote.original.length > 130;

  return (
    <li className="quote">
      <p className={`quote-translated ${!expanded && isLong ? "quote-clamped" : ""}`}>
        &ldquo;{quote.translated}&rdquo;
      </p>
      {!skipOriginal && (
        <p className={`quote-original ${!expanded && isLong ? "quote-clamped" : ""}`}>{quote.original}</p>
      )}
      {isLong && (
        <button type="button" className="quote-expand" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
      <div className="quote-meta">
        <span className="quote-lang">{quote.lang}</span>
        <span className="quote-likes">
          <span aria-hidden="true">♥</span> {quote.likes}
        </span>
      </div>
    </li>
  );
}
