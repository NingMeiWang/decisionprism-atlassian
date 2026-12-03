import React, { useState } from 'react';
import type { PremiseClashAxis, StakeholderPerspective } from '../../../../src/shared/schema';
import { StepHeading } from './PrismLogo';

interface PremiseClashDeckProps {
  clashes: PremiseClashAxis[];
  activePerspective: StakeholderPerspective | null;
  onOpenEvidence: (sourceIds: string[], axisTitle: string) => void;
}

const CLASH_META: Record<string, { stamp: string; short: string }> = {
  METRIC_DENOMINATOR_SHIFT: { stamp: 'Metric Shift', short: 'Metric' },
  STALE_SPEC_DRIFT: { stamp: 'Stale Spec Drift', short: 'Spec Drift' },
  HIDDEN_OPERATIONAL_COST: { stamp: 'Hidden Ops Tax', short: 'Ops Tax' },
  EDGE_CASE_OVERGENERALIZATION: { stamp: 'Edge Extrapolation', short: 'Edge Case' },
};

const SPINE_GRID = 'grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)]';

export const PremiseClashDeck: React.FC<PremiseClashDeckProps> = ({
  clashes,
  activePerspective,
  onOpenEvidence,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const safeIdx = Math.min(activeIdx, Math.max(0, clashes.length - 1));
  const visibleAxes = showAll ? clashes : clashes.slice(safeIdx, safeIdx + 1);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIdx((idx + 1) % clashes.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIdx((idx - 1 + clashes.length) % clashes.length);
    }
  };

  return (
    <section id="step-2" className="scroll-mt-28">
      <StepHeading
        no="02"
        kicker="Premise Dissection"
        title="Surface claims vs. unspoken premises"
        aside={
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="rounded-full border border-rule bg-card px-3.5 py-1.5 text-[12px] font-medium text-ink-2 transition hover:border-ink/40 hover:text-ink cursor-pointer"
          >
            {showAll ? 'Focus 1-by-1' : `View all ${clashes.length} axes`}
          </button>
        }
      />

      {!showAll && clashes.length > 1 && (
        <div
          role="tablist"
          aria-label="Premise clash axes"
          className="mb-5 grid grid-cols-1 gap-px overflow-hidden rounded-[16px] border border-rule bg-rule sm:grid-cols-3"
        >
          {clashes.map((axis, idx) => {
            const selected = idx === safeIdx;
            const isTrap = activePerspective?.biggestTrapAxisId === axis.axisId;
            const meta = CLASH_META[axis.clashType] || { stamp: axis.clashType, short: 'Axis' };
            return (
              <button
                key={axis.axisId}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => setActiveIdx(idx)}
                className={[
                  'flex flex-col justify-between p-4 text-left transition cursor-pointer',
                  selected ? 'bg-ink text-paper' : 'bg-card text-ink hover:bg-paper-2',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={[
                      'dp-kicker',
                      selected ? 'text-paper/75' : 'text-ink-3',
                    ].join(' ')}
                  >
                    0{idx + 1} · {meta.short}
                  </span>
                  {isTrap && (
                    <span
                      className={[
                        'rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                        selected
                          ? 'bg-mark text-ink'
                          : 'bg-accent-b/15 text-accent-b',
                      ].join(' ')}
                    >
                      Your Trap
                    </span>
                  )}
                </div>
                <p
                  className={[
                    'mt-2 line-clamp-2 font-serif text-[14.5px] font-semibold leading-snug',
                    selected ? 'text-paper' : 'text-ink',
                  ].join(' ')}
                >
                  {axis.clashHeadline}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-8">
        {visibleAxes.map((axis) => {
          const realIdx = clashes.findIndex((c) => c.axisId === axis.axisId);
          const meta = CLASH_META[axis.clashType] || { stamp: axis.clashType, short: 'Clash' };
          const isTrap = activePerspective?.biggestTrapAxisId === axis.axisId;
          const axisSources = Array.from(
            new Set([...axis.campA.sourceIds, ...axis.campB.sourceIds]),
          );

          return (
            <article
              key={axis.axisId}
              className="dp-rise overflow-hidden rounded-[22px] border border-rule bg-card shadow-[var(--dp-shadow)]"
            >
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="dp-stamp text-ink">{meta.stamp}</span>
                  {isTrap && activePerspective && (
                    <span className="rounded-full bg-mark/45 px-3 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-ink">
                      #1 Watch-Out for {activePerspective.roleLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {!showAll && clashes.length > 1 && (
                    <div className="inline-flex items-center rounded-full border border-rule bg-paper/60 px-1 py-0.5 font-mono text-[11px] text-ink-2">
                      <button
                        type="button"
                        aria-label="Previous clash axis"
                        onClick={() =>
                          setActiveIdx((realIdx - 1 + clashes.length) % clashes.length)
                        }
                        className="px-2 py-0.5 hover:text-ink cursor-pointer"
                      >
                        ←
                      </button>
                      <span className="px-1.5 tabular-nums">
                        0{realIdx + 1}/0{clashes.length}
                      </span>
                      <button
                        type="button"
                        aria-label="Next clash axis"
                        onClick={() => setActiveIdx((realIdx + 1) % clashes.length)}
                        className="px-2 py-0.5 hover:text-ink cursor-pointer"
                      >
                        →
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenEvidence(axisSources, axis.clashHeadline)}
                    className="rounded-full border border-rule bg-card px-3 py-1 font-mono text-[11px] font-medium text-ink-2 transition hover:border-ink/40 hover:text-ink cursor-pointer"
                  >
                    Sources ({axisSources.length})
                  </button>
                </div>
              </div>

              <h3 className="px-6 pt-4 pb-6 font-serif text-[21px] sm:text-[25px] font-bold leading-snug tracking-tight text-ink sm:px-8">
                {axis.clashHeadline}
              </h3>

              {/* Layer 1: Surface Claims */}
              <div className={`${SPINE_GRID} border-t border-rule`}>
                <div className="p-6 sm:p-8">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent-a font-mono text-[11px] font-bold text-card">
                      A
                    </span>
                    <span className="dp-kicker text-accent-a">{axis.campA.campName}</span>
                  </div>
                  <p className="mt-4 font-serif text-[17px] font-semibold leading-relaxed text-ink">
                    “{axis.campA.surfaceClaim}”
                  </p>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                    {axis.campA.keyEvidence}
                  </p>
                </div>

                {/* Vertical solid spine with vs medallion */}
                <div className="relative hidden md:flex items-center justify-center">
                  <div className="absolute inset-y-0 w-px bg-rule" aria-hidden="true" />
                  <span className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule-2 bg-card font-num text-[15px] italic text-ink-2">
                    vs
                  </span>
                </div>

                <div className="border-t border-rule p-6 sm:p-8 md:border-t-0">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent-b font-mono text-[11px] font-bold text-card">
                      B
                    </span>
                    <span className="dp-kicker text-accent-b">{axis.campB.campName}</span>
                  </div>
                  <p className="mt-4 font-serif text-[17px] font-semibold leading-relaxed text-ink">
                    “{axis.campB.surfaceClaim}”
                  </p>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                    {axis.campB.keyEvidence}
                  </p>
                </div>
              </div>

              {/* Layer 2: X-Ray Unspoken Premise Hatch */}
              <div className="relative dp-hatch border-y border-dashed border-rule-2">
                <div className="flex justify-center -mt-3">
                  <span className="rounded-full bg-ink px-3.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-paper">
                    X-Ray · Unspoken Premises Underneath
                  </span>
                </div>

                <div className={SPINE_GRID}>
                  <div className="p-6 sm:p-8">
                    <p className="text-[14.5px] font-medium leading-[1.75] text-ink">
                      <span className="dp-mark">{axis.campA.unspokenPremise}</span>
                    </p>
                    {axis.campA.staleDriftNote && (
                      <p className="mt-3.5 text-[12.5px] leading-relaxed text-accent-b">
                        <span className="font-mono font-bold uppercase tracking-wider">Stale Spec · </span>
                        {axis.campA.staleDriftNote}
                      </p>
                    )}
                    {axis.campA.pushbackQuote && (
                      <p className="mt-3 text-[12.5px] italic leading-relaxed text-ink-2">
                        {axis.campA.pushbackQuote}
                      </p>
                    )}
                  </div>

                  {/* Vertical dashed spine with ≠ medallion */}
                  <div className="relative hidden md:flex items-center justify-center">
                    <div
                      className="absolute inset-y-0 border-l border-dashed border-rule-2"
                      aria-hidden="true"
                    />
                    <span className="relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-b font-num text-[18px] font-bold text-card shadow-sm">
                      ≠
                    </span>
                  </div>

                  <div className="border-t border-dashed border-rule-2 p-6 sm:p-8 md:border-t-0">
                    <p className="text-[14.5px] font-medium leading-[1.75] text-ink">
                      <span className="dp-mark">{axis.campB.unspokenPremise}</span>
                    </p>
                    {axis.campB.staleDriftNote && (
                      <p className="mt-3.5 text-[12.5px] leading-relaxed text-accent-b">
                        <span className="font-mono font-bold uppercase tracking-wider">Stale Spec · </span>
                        {axis.campB.staleDriftNote}
                      </p>
                    )}
                    {axis.campB.pushbackQuote && (
                      <p className="mt-3 text-[12.5px] italic leading-relaxed text-ink-2">
                        {axis.campB.pushbackQuote}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer synthesis bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-paper-2/75 px-6 py-4 sm:px-8">
                <p className="max-w-[54ch] text-[13.5px] leading-relaxed text-ink-2">
                  <strong className="font-semibold text-ink">Plain takeaway: </strong>
                  {axis.plainTakeaway}
                </p>
                <span className="rounded-md border border-rule-2 bg-card px-3 py-1 font-mono text-[11px] font-bold text-ink">
                  {axis.mismatchFormula}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
