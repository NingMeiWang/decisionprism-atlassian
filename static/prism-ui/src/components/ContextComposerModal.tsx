import React, { useEffect, useState } from 'react';
import type { CustomDissectInput } from '../../../../src/shared/schema';

interface ContextComposerModalProps {
  open: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: CustomDissectInput) => void;
}

export const ContextComposerModal: React.FC<ContextComposerModalProps> = ({
  open,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(
    'Adopt GraphQL Federation Across Core Product Services in Q1?',
  );
  const [issueKey, setIssueKey] = useState('ARCH-219');
  const [jiraNotes, setJiraNotes] = useState(
    'Frontend squad proposes Apollo Federation so mobile and web teams stop waiting on BFF REST endpoints. Backend leads worry schema governance and N+1 query latency will slow down Q1 checkout goals.',
  );
  const [confluenceRfcNotes, setConfluenceRfcNotes] = useState(
    'RFC-142 written 92 days ago proposes a dedicated GraphQL platform guild maintaining a centralized supergraph schema.',
  );
  const [prOrReviewComments, setPrOrReviewComments] = useState(
    '@alex.m: "Our actual bottleneck is 2 legacy BFF endpoints—we do not have a platform guild to run a federated gateway."',
  );
  const [rfcAgeDays, setRfcAgeDays] = useState(92);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !jiraNotes.trim()) return;
    onSubmit({
      title,
      issueKey,
      jiraNotes,
      confluenceRfcNotes,
      prOrReviewComments,
      rfcAgeDays,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px] dp-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Live Context Dissection Composer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[640px] max-h-[90vh] overflow-y-auto rounded-[22px] border border-rule bg-paper shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-rule px-6 py-5">
          <div>
            <div className="dp-kicker text-ink-3">Live Premise &amp; Drift Analyzer</div>
            <h3 className="mt-1 font-serif text-[21px] font-bold text-ink">
              Dissect your own Jira + Confluence thread
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analyzer modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rule bg-card text-ink-2 hover:text-ink cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <label className="block">
              <span className="dp-kicker text-ink-3">Decision Question / Ticket Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-[14px] text-ink"
              />
            </label>
            <label className="block">
              <span className="dp-kicker text-ink-3">Issue Key</span>
              <input
                type="text"
                value={issueKey}
                onChange={(e) => setIssueKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 font-mono text-[13px] text-ink"
              />
            </label>
          </div>

          <label className="block">
            <span className="dp-kicker text-ink-3">Jira Issue Description &amp; Debate Summary</span>
            <textarea
              required
              rows={3}
              value={jiraNotes}
              onChange={(e) => setJiraNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink"
            />
          </label>

          <label className="block">
            <span className="dp-kicker text-ink-3">Linked Confluence RFC / Spec Excerpt</span>
            <textarea
              rows={2}
              value={confluenceRfcNotes}
              onChange={(e) => setConfluenceRfcNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
            <label className="block">
              <span className="dp-kicker text-ink-3">Sharpest PR / Comment Pushback (Optional)</span>
              <input
                type="text"
                value={prOrReviewComments}
                onChange={(e) => setPrOrReviewComments(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-rule bg-card px-3.5 py-2.5 text-[13.5px] text-ink"
              />
            </label>
            <label className="block">
              <span className="dp-kicker text-ink-3">RFC Age: {rfcAgeDays}d</span>
              <input
                type="range"
                min={0}
                max={180}
                value={rfcAgeDays}
                onChange={(e) => setRfcAgeDays(Number(e.target.value))}
                className="mt-3 w-full accent-ink"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-rule pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-full border border-rule bg-card px-4 text-[12.5px] font-medium text-ink-2 hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-full bg-ink px-5 text-[12.5px] font-semibold text-paper transition hover:opacity-85 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Dissecting…' : 'Run Premise Dissection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
