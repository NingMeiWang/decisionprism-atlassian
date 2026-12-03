import React from 'react';

export const PrismLogo: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="40" height="40" rx="9" className="fill-ink" />
    <path
      d="M6 21H14.5L20 10L26.5 28H13.5"
      className="stroke-paper"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M23.5 18.5L34 14M25 22L34 22M26.5 25.5L34 29"
      stroke="var(--dp-verdict-accent)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const StepHeading: React.FC<{
  no: string;
  kicker: string;
  title: string;
  aside?: React.ReactNode;
}> = ({ no, kicker, title, aside }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-rule pb-5">
    <div className="flex items-end gap-4">
      <span className="font-num text-[48px] sm:text-[52px] italic leading-[0.78] text-ink select-none">
        {no}
      </span>
      <div>
        <div className="dp-kicker text-ink-3">
          Step {no} · {kicker}
        </div>
        <h2 className="mt-2 font-serif text-[22px] sm:text-[27px] font-bold leading-tight tracking-tight text-ink">
          {title}
        </h2>
      </div>
    </div>
    {aside && <div className="text-[12.5px] leading-relaxed text-ink-3">{aside}</div>}
  </div>
);
