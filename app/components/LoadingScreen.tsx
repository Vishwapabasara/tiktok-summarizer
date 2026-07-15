import { getLoadingStage, LOADING_STAGE_COUNT } from "../ui-helpers";

interface LoadingScreenProps {
  elapsedSeconds: number;
}

export default function LoadingScreen({ elapsedSeconds }: LoadingScreenProps) {
  const stage = getLoadingStage(elapsedSeconds);

  return (
    <section className="loading-screen">
      <div className="loading-stage">
        <p className="loading-stage-label" aria-live="polite">
          {stage.label}
        </p>
        <span className="loading-timer" aria-hidden="true">
          {elapsedSeconds}s
        </span>
      </div>

      <div className="loading-progress" aria-hidden="true">
        {Array.from({ length: LOADING_STAGE_COUNT }).map((_, i) => (
          <span key={i} className={`loading-dot ${i <= stage.index ? "loading-dot-active" : ""}`} />
        ))}
      </div>

      <SkeletonResults />
    </section>
  );
}

function SkeletonResults() {
  return (
    <div className="skeleton" aria-hidden="true">
      <div className="skeleton-block skeleton-header" />
      <div className="skeleton-row">
        <div className="skeleton-block skeleton-chip" />
        <div className="skeleton-block skeleton-chip" />
      </div>
      <div className="skeleton-block skeleton-bar" />
      <div className="skeleton-block skeleton-card" />
      <div className="skeleton-block skeleton-card" />
    </div>
  );
}
