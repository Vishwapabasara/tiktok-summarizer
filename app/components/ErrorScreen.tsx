interface ErrorScreenProps {
  title: string;
  body: string;
  onRetry: () => void;
  onBack: () => void;
}

export default function ErrorScreen({ title, body, onRetry, onBack }: ErrorScreenProps) {
  return (
    <section className="error-screen" role="alert">
      <h2 className="error-title">{title}</h2>
      <p className="error-body">{body}</p>
      <button type="button" className="btn-primary" onClick={onRetry}>
        Try again
      </button>
      <button type="button" className="error-back" onClick={onBack}>
        ← Try a different link
      </button>
    </section>
  );
}
