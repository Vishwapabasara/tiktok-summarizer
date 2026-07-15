"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ConfirmDialog from "./components/ConfirmDialog";
import ErrorScreen from "./components/ErrorScreen";
import LoadingScreen from "./components/LoadingScreen";
import ResultsScreen, { type AnalyzeResult } from "./components/ResultsScreen";
import UrlInputScreen from "./components/UrlInputScreen";
import { classifyError, isLikelyTikTokUrl, type ErrorPresentation } from "./ui-helpers";

type PrimaryScreen = "input" | "results" | "error";

const LOADING_UI_DELAY_MS = 350;

export default function Home() {
  const [url, setUrl] = useState("");
  const [primaryScreen, setPrimaryScreen] = useState<PrimaryScreen>("input");
  const [lastResult, setLastResult] = useState<AnalyzeResult | null>(null);
  const [errorInfo, setErrorInfo] = useState<ErrorPresentation | null>(null);
  const [refreshError, setRefreshError] = useState<ErrorPresentation | null>(null);

  const [isWorking, setIsWorking] = useState(false);
  const [loadingUiVisible, setLoadingUiVisible] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [confirmingRefresh, setConfirmingRefresh] = useState(false);
  const lastAttemptRef = useRef<{ url: string; forceRefresh: boolean } | null>(null);
  const lastResultRef = useRef<AnalyzeResult | null>(null);

  const loadingUiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (loadingUiTimerRef.current) clearTimeout(loadingUiTimerRef.current);
    if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
    loadingUiTimerRef.current = null;
    tickIntervalRef.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const runAnalyze = useCallback(
    async (targetUrl: string, forceRefresh: boolean) => {
      clearTimers();
      lastAttemptRef.current = { url: targetUrl, forceRefresh };
      setIsWorking(true);
      setLoadingUiVisible(false);
      setElapsedSeconds(0);
      if (!forceRefresh) setRefreshError(null);
      startedAtRef.current = Date.now();

      loadingUiTimerRef.current = setTimeout(() => setLoadingUiVisible(true), LOADING_UI_DELAY_MS);
      tickIntervalRef.current = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 1000);

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: targetUrl, forceRefresh }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Request failed with status ${res.status}`);
        }
        clearTimers();
        setIsWorking(false);
        lastResultRef.current = data as AnalyzeResult;
        setLastResult(data as AnalyzeResult);
        setRefreshError(null);
        setPrimaryScreen("results");
      } catch (error) {
        clearTimers();
        setIsWorking(false);
        const message = error instanceof Error ? error.message : String(error);
        const classified = classifyError(message);
        if (forceRefresh && lastResultRef.current) {
          setRefreshError(classified);
        } else {
          setErrorInfo(classified);
          setPrimaryScreen("error");
        }
      }
    },
    [clearTimers]
  );

  function handleSubmit() {
    const trimmed = url.trim();
    if (!isLikelyTikTokUrl(trimmed)) return;
    runAnalyze(trimmed, false);
  }

  function handleRequestRefresh() {
    setConfirmingRefresh(true);
  }

  function handleConfirmRefresh() {
    setConfirmingRefresh(false);
    runAnalyze(url.trim(), true);
  }

  function handleRetry() {
    const attempt = lastAttemptRef.current;
    if (attempt) runAnalyze(attempt.url, attempt.forceRefresh);
  }

  function handleGoHome() {
    setPrimaryScreen("input");
    setUrl("");
    setErrorInfo(null);
    setRefreshError(null);
    setLastResult(null);
    lastResultRef.current = null;
  }

  const showLoadingScreen = isWorking && loadingUiVisible;
  const showHomeLink = primaryScreen !== "input" && !isWorking;

  return (
    <main className="page">
      {showHomeLink && (
        <button type="button" className="home-link" onClick={handleGoHome}>
          ← TikTok Comment Summarizer
        </button>
      )}

      {showLoadingScreen ? (
        <LoadingScreen elapsedSeconds={elapsedSeconds} />
      ) : primaryScreen === "results" && lastResult ? (
        <ResultsScreen
          url={url}
          result={lastResult}
          busy={isWorking}
          onRequestRefresh={handleRequestRefresh}
          refreshError={refreshError}
        />
      ) : primaryScreen === "error" && errorInfo ? (
        <ErrorScreen title={errorInfo.title} body={errorInfo.body} onRetry={handleRetry} onBack={handleGoHome} />
      ) : (
        <UrlInputScreen value={url} onChange={setUrl} onSubmit={handleSubmit} busy={isWorking} />
      )}

      <ConfirmDialog
        open={confirmingRefresh}
        title="Refresh this analysis?"
        body="Re-analyzing spends a fresh scrape. Continue?"
        confirmLabel="Refresh"
        cancelLabel="Cancel"
        onConfirm={handleConfirmRefresh}
        onCancel={() => setConfirmingRefresh(false)}
      />
    </main>
  );
}
