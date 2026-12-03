import React from 'react';
import type { DecisionVerdictDossier, StakeholderPerspective } from '../../../../src/shared/schema';
import { StepHeading } from './PrismLogo';

interface FinalVerdictLedgerProps {
  dossier: DecisionVerdictDossier;
  activePerspective: StakeholderPerspective | null;
  publishing: boolean;
  publishMessage: string | null;
  onPublishAdr: () => void;
  onExportHtml: () => void;
  onOpenEvidence: (sourceIds: string[], title: string) => void;
}

const STATUS_STAMP: Record<string, string> = {
  CLEAR_CONDITIONAL_SHIP: 'Conditional Ship',
  SPLIT_DECISION_NEED_SPIKE: 'Run 1-Sprint Spike',
  SPEC_DRIFT_HOLD_SHIP: 'Reconcile Drift First',
};

export const FinalVerdictLedger: React.FC<FinalVerdictLedgerProps> = ({
  dossier,
  activePerspective,
  publishing,
  publishMessage,
  onPublishAdr,
  onExportHtml,
  onOpenEvidence,
}) => {
  const verdictLine = activePerspective
    ? activePerspective.tailoredVerdict
    : dossier.verdictGate.globalBottomLine;
  const filledTicks = Math.round(dossier.verdictGate.confidenceScore / 10);

  return (
    <section id="step-3" className="scroll-mt-28">
      <StepHeading
        no="03"
        kicker="Final Verdict & Fact Ledger"
        title="The bottom line—and what is still unverified"
        aside={<span>Tailored to your selected role · Exportable as ADR</span>}
      />

      {/* Single Page-Wide Figure-Ground Inverted Climax Card */}
      <article className="relative overflow-hidden rounded-[26px] bg-verdict text-verdict-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.55)]">
        <div className="dp-spectrum h-[3px] w-full" />

        {/* Subtle geometric prism wireframe watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -right-6 -top-6 h-52 w-52 opacity-[0.08]"
          fill="none"
        >
          <polygon points="100,22 174,162 26,162" stroke="currentColor" strokeWidth="2" />
          <line x1="12" y1="108" x2="66" y2="108" stroke="currentColor" strokeWidth="2" />
          <line x1="128" y1="90" x2="192" y2="66" stroke="currentColor" strokeWidth="2" />
          <line x1="138" y1="112" x2="192" y2="112" stroke="currentColor" strokeWidth="2" />
          <line x1="148" y1="134" x2="192" y2="156" stroke="currentColor" strokeWidth="2" />
        </svg>

        <div className="relative px-6 py-8 sm:px-11 sm:py-11">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="dp-kicker text-verdict-ink/70">Final Verdict</span>
              <span className="rounded-full border border-verdict-ink/25 px-3 py-0.5 font-mono text-[11px] font-medium text-verdict-ink/90">
                {activePerspective
                  ? `Lens ${activePerspective.id} · ${activePerspective.roleLabel}`
                  : 'Global Cross-Team Baseline'}
              </span>
            </div>
            <span className="dp-stamp dp-stamp-in text-verdict-accent">
              {STATUS_STAMP[dossier.verdictGate.status] || dossier.verdictGate.status}
            </span>
          </div>

          <p
            key={verdictLine}
            className="dp-rise mt-6 max-w-[34ch] font-serif text-[23px] sm:text-[30px] font-bold leading-[1.34] tracking-tight text-verdict-ink"
          >
            {verdictLine}
          </p>

          {activePerspective && activePerspective.actionChecklist.length > 0 && (
            <div className="mt-6 border-t border-verdict-ink/15 pt-5">
              <div className="dp-kicker text-verdict-ink/65">
                Next 5-Minute Verification Moves for {activePerspective.roleLabel}
              </div>
              <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-verdict-ink/90">
                {activePerspective.actionChecklist.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-[11px] text-verdict-accent mt-0.5">
                      0{i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Footer metadata + score meter + actions */}
          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-verdict-ink/15 pt-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="space-y-3 text-[13px] leading-relaxed text-verdict-ink/80">
              {activePerspective && (
                <p>
                  <strong className="text-verdict-ink">Global synthesis: </strong>
                  {dossier.verdictGate.globalBottomLine}
                </p>
              )}
              {dossier.verdictGate.holdWarning && (
                <p className="text-verdict-accent">
                  <strong className="font-mono text-[11px] uppercase tracking-wider">
                    Drift Alert ·{' '}
                  </strong>
                  {dossier.verdictGate.holdWarning}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={onPublishAdr}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-verdict-ink px-4 text-[12.5px] font-semibold text-verdict transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {publishing ? 'Publishing ADR…' : `Publish ADR to ${dossier.issueKeyOrPageId}`}
                </button>
                <button
                  type="button"
                  onClick={onExportHtml}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-verdict-ink/30 px-4 text-[12.5px] font-medium text-verdict-ink transition hover:border-verdict-ink cursor-pointer"
                >
                  Export Offline HTML Brief
                </button>
              </div>
              {publishMessage && (
                <p className="font-mono text-[11.5px] text-verdict-accent" role="status">
                  ✓ {publishMessage}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start md:items-end">
              <div className="flex items-baseline gap-1.5">
                <span className="font-num text-[44px] leading-none tabular-nums text-verdict-ink">
                  {dossier.verdictGate.confidenceScore}
                </span>
                <span className="font-mono text-[12px] text-verdict-ink/60">/100</span>
              </div>
              <div className="mt-2 flex gap-1" aria-label={`Confidence ${dossier.verdictGate.confidenceScore} out of 100`}>
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={[
                      'h-1.5 w-3 rounded-[1px]',
                      idx < filledTicks ? 'bg-verdict-accent' : 'bg-verdict-ink/20',
                    ].join(' ')}
                  />
                ))}
              </div>
              <span className="mt-1.5 dp-kicker text-verdict-ink/60">Evidence Confidence</span>
            </div>
          </div>
        </div>
      </article>

      {/* Split Fact Ledger: Strictly separating Verified Truths vs. Unverified Blind Spots */}
      <div className="mt-8 grid grid-cols-1 overflow-hidden rounded-[22px] border border-rule bg-card shadow-[var(--dp-shadow)] md:grid-cols-2">
        <div className="border-t-[3px] border-t-truth p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="dp-kicker text-truth">Verified Ground Truth</span>
            <span className="font-mono text-[11px] text-ink-3">
              {dossier.verifiedTruths.length} confirmed
            </span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-3">
            Already backed by linked tickets, PR diffs, or metrics—stop re-debating these.
          </p>

          <div className="mt-5 divide-y divide-rule">
            {dossier.verifiedTruths.map((truth, idx) => (
              <div key={truth.id} className="flex items-start gap-3.5 py-4 first:pt-0 last:pb-0">
                <span className="font-num text-[18px] italic text-truth tabular-nums">
                  0{idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-relaxed text-ink">{truth.statement}</p>
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(truth.sourceIds, truth.statement)}
                    className="mt-1.5 font-mono text-[11px] text-ink-3 underline decoration-rule-2 underline-offset-4 hover:text-ink cursor-pointer"
                  >
                    Cited: {truth.sourceIds.join(', ')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t-[3px] border-t-doubt border-l-0 md:border-l border-rule p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="dp-kicker text-doubt">Unverified Blind Spots</span>
            <span className="font-mono text-[11px] text-ink-3">
              {dossier.blindSpots.length} open
            </span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-3">
            Nobody has proven these yet—discount anyone stating them with 100% certainty.
          </p>

          <div className="mt-5 divide-y divide-rule">
            {dossier.blindSpots.map((spot) => (
              <div key={spot.id} className="py-4 first:pt-0 last:pb-0">
                <p className="text-[14.5px] font-semibold leading-snug text-ink">
                  {spot.missingQuestion}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                  {spot.whyItMatters}
                </p>
                <p className="mt-2 font-mono text-[11.5px] font-medium text-doubt">
                  ↳ 5-min check: {spot.fiveMinuteCheck}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Teamwork Graph Spec Drift Audit (gap-px architectural grid) */}
      {dossier.driftFindings.length > 0 && (
        <details className="mt-6 overflow-hidden rounded-[18px] border border-rule bg-card/80">
          <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 text-[13.5px] font-semibold text-ink hover:bg-paper-2/60">
            <span className="flex items-center gap-2.5">
              <span className="dp-kicker text-accent-b">Spec Drift Audit</span>
              <span>
                {dossier.driftFindings.length} stale cross-product link(s) detected via Teamwork Graph
              </span>
            </span>
            <span className="font-mono text-[11px] text-ink-3">Expand ↓</span>
          </summary>
          <div className="grid grid-cols-1 gap-px border-t border-rule bg-rule md:grid-cols-2">
            {dossier.driftFindings.map((finding) => (
              <div key={finding.id} className="bg-card p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent-b">
                    {finding.severity} · {finding.ageGapDays}d gap
                  </span>
                  <span className="font-mono text-[11px] text-ink-3">
                    {finding.artifactA} ↔ {finding.artifactB}
                  </span>
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{finding.summary}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
};
