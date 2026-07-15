import type { Theme } from "@/lib/summarize";
import QuoteItem from "./QuoteItem";

interface ThemeCardProps {
  theme: Theme;
  index: number;
}

export default function ThemeCard({ theme, index }: ThemeCardProps) {
  return (
    <article className="theme-card" style={{ animationDelay: `${index * 80}ms` }}>
      <h3 className="theme-name">{theme.name}</h3>
      <p className="theme-summary">{theme.summary}</p>
      <ul className="quotes">
        {theme.quotes.map((quote, i) => (
          <QuoteItem key={i} quote={quote} />
        ))}
      </ul>
    </article>
  );
}
