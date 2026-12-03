import React from 'react';
import type { StakeholderPerspective } from '../../../../src/shared/schema';
import { StepHeading } from './PrismLogo';

interface PerspectiveSwitcherProps {
  perspectives: StakeholderPerspective[];
  selectedIdx: number | null;
  onSelect: (idx: number | null) => void;
}

export const PerspectiveSwitcher: React.FC<PerspectiveSwitcherProps> = ({
  perspectives,
  selectedIdx,
  onSelect,
}) => {
  return (
    <section id="step-1" className="scroll-mt-28">
      <StepHeading
        no="01"
        kicker="Role Context"
        title="Pick your real seat at the table"
        aside={
          <div className="flex items-center gap-3">
            <span>Re-weights trap warnings in Step 02 &amp; verdict in Step 03</span>
            {selectedIdx !== null && (
              <button
                type="button"
                onClick={() => onSelect(null)}
                className="rounded-full border border-rule bg-card px-3 py-1 text-[11.5px] font-medium text-ink-2 transition hover:border-ink/40 hover:text-ink"
              >
                Global view
              </button>
            )}
          </div>
        }
      />

      <div
        role="radiogroup"
        aria-label="Stakeholder decision perspectives"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {perspectives.map((p, idx) => {
          const active = selectedIdx === idx;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(active ? null : idx)}
              className={[
                'group flex flex-col justify-between rounded-[20px] border p-6 text-left transition duration-200 cursor-pointer',
                active
                  ? 'border-ink bg-ink text-paper shadow-[var(--dp-shadow)] md:-translate-y-1'
                  : 'border-rule bg-card text-ink hover:border-rule-2',
              ].join(' ')}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span
                    className={[
                      'font-num text-[42px] italic leading-[0.82]',
                      active ? 'text-paper' : 'text-ink',
                    ].join(' ')}
                  >
                    {p.id}
                  </span>
                  <span
                    className={[
                      'inline-flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-mono transition',
                      active
                        ? 'border-paper/40 bg-paper text-ink'
                        : 'border-rule-2 text-transparent group-hover:border-ink/40',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                </div>

                <h3
                  className={[
                    'mt-4 font-serif text-[18px] font-bold leading-snug',
                    active ? 'text-paper' : 'text-ink',
                  ].join(' ')}
                >
                  {p.roleLabel}
                </h3>
                <p
                  className={[
                    'mt-2.5 text-[13.5px] leading-relaxed',
                    active ? 'text-paper/80' : 'text-ink-2',
                  ].join(' ')}
                >
                  {p.realitySummary}
                </p>
              </div>

              <div
                className={[
                  'mt-5 border-t pt-3 dp-kicker',
                  active
                    ? 'border-paper/20 text-paper/75'
                    : 'border-rule text-ink-3',
                ].join(' ')}
              >
                {active ? 'Active lens · Tailoring verdict' : 'Click to adopt perspective'}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
