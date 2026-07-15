"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { isLikelyTikTokUrl } from "../ui-helpers";

interface UrlInputScreenProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
}

export default function UrlInputScreen({ value, onChange, onSubmit, busy }: UrlInputScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [touched, setTouched] = useState(false);
  const [canPaste, setCanPaste] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setCanPaste(typeof navigator !== "undefined" && Boolean(navigator.clipboard?.readText));
  }, []);

  const trimmed = value.trim();
  const isValid = isLikelyTikTokUrl(trimmed);
  const showError = touched && trimmed.length > 0 && !isValid;

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(text);
        setTouched(true);
      }
    } catch {}
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (isValid) onSubmit();
  }

  return (
    <section className="input-screen">
      <div className="hero">
        <h1 className="hero-title">TikTok Comment Summarizer</h1>
        <p className="hero-subtitle">
          Paste a TikTok link. Get what the comments are really saying — in any language.
        </p>
      </div>

      <form className="url-form" onSubmit={handleFormSubmit} noValidate>
        <div className="url-row">
          <input
            ref={inputRef}
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="url-input"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (!touched) setTouched(true);
            }}
            placeholder="tiktok.com/@user/video/... or vt.tiktok.com/..."
            aria-invalid={showError}
            aria-describedby={showError ? "url-error" : undefined}
            disabled={busy}
          />
          {canPaste && (
            <button type="button" className="btn-paste" onClick={handlePaste} disabled={busy}>
              Paste
            </button>
          )}
        </div>

        {showError && (
          <p id="url-error" className="url-error">
            That doesn&rsquo;t look like a TikTok link.
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={busy || !isValid}>
          {busy ? "Starting…" : "Analyze"}
        </button>
      </form>

      <div className="examples">
        <span className="examples-label">What you&rsquo;ll get</span>
        <div className="example-chips">
          <span className="example-chip">EN 62% · SI 38%</span>
          <span className="example-chip">54% positive</span>
          <span className="example-chip">♥ 281 · &ldquo;they seem so happy together&rdquo;</span>
        </div>
      </div>
    </section>
  );
}
