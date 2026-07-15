"use client";

import { useState } from "react";
import type { Claim } from "@/lib/summarize";
import QuoteItem from "./QuoteItem";

interface ClaimsCardProps {
  claims: Claim[];
}

export default function ClaimsCard({ claims }: ClaimsCardProps) {
  if (claims.length === 0) return null;

  return (
    <section className="card claims-card">
      <span className="eyebrow eyebrow-amber">What commenters are claiming</span>
      <ul className="claims-list">
        {claims.map((claim, i) => (
          <ClaimItem key={i} claim={claim} />
        ))}
      </ul>
    </section>
  );
}

function ClaimItem({ claim }: { claim: Claim }) {
  const [showEvidence, setShowEvidence] = useState(false);

  return (
    <li className="claim">
      <p className="claim-text">{claim.claim}</p>
      <div className="claim-meta-row">
        <span className="claim-who">about {claim.whoItsAbout}</span>
        <div className="claim-badges">
          <span className={`badge badge-intensity-${claim.intensity}`}>{claim.intensity}</span>
          {claim.disputed && <span className="badge badge-disputed">disputed</span>}
        </div>
      </div>

      {claim.evidence.length > 0 && (
        <>
          <button
            type="button"
            className="claim-evidence-toggle"
            aria-expanded={showEvidence}
            onClick={() => setShowEvidence((v) => !v)}
          >
            {showEvidence ? "Hide evidence" : `Show evidence (${claim.evidence.length})`}
          </button>
          <div className={`claim-evidence-wrapper ${showEvidence ? "open" : ""}`}>
            <ul className="quotes claim-evidence">
              {claim.evidence.map((quote, i) => (
                <QuoteItem key={i} quote={quote} />
              ))}
            </ul>
          </div>
        </>
      )}
    </li>
  );
}
