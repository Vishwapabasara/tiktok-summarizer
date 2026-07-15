import type { Side } from "@/lib/summarize";
import QuoteItem from "./QuoteItem";

interface SidesCardProps {
  sides: Side[];
}

function getSideSegmentClass(index: number, total: number): string {
  if (total <= 1 || index === 0) return "sides-split-cyan";
  if (index === total - 1) return "sides-split-pink";
  return "sides-split-neutral";
}

export default function SidesCard({ sides }: SidesCardProps) {
  if (sides.length === 0) return null;

  return (
    <section className="card sides-card">
      <span className="eyebrow">Taking sides</span>
      <div className="sides-split-bar">
        {sides.map((side, i) => (
          <span
            key={side.position}
            className={`sides-split-segment ${getSideSegmentClass(i, sides.length)}`}
            style={{ width: `${side.sharePct}%` }}
          />
        ))}
      </div>
      <div className="sides-columns">
        {sides.map((side) => (
          <div key={side.position} className="side-column">
            <p className="side-position">{side.position}</p>
            <p className="side-share">{Math.round(side.sharePct)}%</p>
            {side.sampleQuotes.length > 0 && (
              <ul className="quotes">
                <QuoteItem quote={side.sampleQuotes[0]} />
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
