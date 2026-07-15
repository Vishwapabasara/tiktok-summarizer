import type { AskingForTea } from "@/lib/summarize";

interface AskingForTeaCardProps {
  data: AskingForTea;
}

export default function AskingForTeaCard({ data }: AskingForTeaCardProps) {
  if (!data || data.count === 0) return null;

  return (
    <section className="card asking-card">
      <span className="eyebrow">Asking for tea</span>
      <p className="asking-count">
        <span className="asking-count-number">{data.count}</span> people are asking what happened
      </p>
      {data.topQuestions.length > 0 && (
        <ul className="asking-questions">
          {data.topQuestions.slice(0, 3).map((question, i) => (
            <li key={i}>&ldquo;{question}&rdquo;</li>
          ))}
        </ul>
      )}
    </section>
  );
}
