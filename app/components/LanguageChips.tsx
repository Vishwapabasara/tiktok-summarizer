import type { LanguageShare } from "@/lib/summarize";
import { getLanguageDisplay } from "../ui-helpers";

interface LanguageChipsProps {
  languages: LanguageShare[];
}

export default function LanguageChips({ languages }: LanguageChipsProps) {
  if (languages.length === 0) return null;

  return (
    <div className="language-chips">
      {languages.map((lang) => {
        const display = getLanguageDisplay(lang.lang);
        return (
          <span key={lang.lang} className="language-chip">
            <span aria-hidden="true">{display.emoji}</span>
            <span className="language-chip-code">{display.code}</span>
            <span className="language-chip-pct">{Math.round(lang.sharePct)}%</span>
          </span>
        );
      })}
    </div>
  );
}
