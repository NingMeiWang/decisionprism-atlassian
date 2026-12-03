import React, { useEffect, useState } from 'react';
import type { ContextEvidenceNode, ContextSourceKind } from '../../../../src/shared/schema';

interface EvidenceDrawerProps {
  open: boolean;
  focusTitle: string | null;
  focusSourceIds: string[] | null;
  nodes: ContextEvidenceNode[];
  onClose: () => void;
}

const KIND_LABELS: Record<ContextSourceKind | 'all', string> = {
  all: 'All',
  jira: 'Jira',
  confluence: 'Confluence',
  bitbucket: 'Bitbucket',
  'teamwork-graph': 'TW Graph',
};

export const EvidenceDrawer: React.FC<EvidenceDrawerProps> = ({
  open,
  focusTitle,
  focusSourceIds,
  nodes,
  onClose,
}) => {
  const [kindFilter, setKindFilter] = useState<ContextSourceKind | 'all'>('all');

  useEffect(() => {
    setKindFilter('all');
  }, [focusSourceIds, open]);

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

  // Dynamic focus base: counts always match the currently focused subset
  const focusBase =
    focusSourceIds && focusSourceIds.length > 0
      ? nodes.filter((n) => focusSourceIds.includes(n.sourceId))
      : nodes;

  const visibleNodes =
    kindFilter === 'all' ? focusBase : focusBase.filter((n) => n.kind === kindFilter);

  const tabs: Array<ContextSourceKind | 'all'> = [
    'all',
    'jira',
    'confluence',
    'bitbucket',
    'teamwork-graph',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-[2px] dp-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Linked Atlassian Evidence Drawer"
      onClick={onClose}
    >
      <div
        className="dp-drawer flex h-full w-full max-w-[480px] flex-col border-l border-rule bg-paper shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-rule px-6 py-5">
          <div className="min-w-0">
            <div className="dp-kicker text-ink-3">Teamwork Graph Evidence Trail</div>
            <h3 className="mt-1.5 font-serif text-[19px] font-bold leading-snug text-ink">
              {focusTitle || 'All Linked Atlassian Context'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rule bg-card text-ink-2 hover:border-ink/40 hover:text-ink cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Focus-aware filter tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-rule bg-paper-2/60 px-6 py-3">
          {tabs.map((tab) => {
            const count =
              tab === 'all'
                ? focusBase.length
                : focusBase.filter((n) => n.kind === tab).length;
            if (tab !== 'all' && count === 0) return null;
            const active = kindFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setKindFilter(tab)}
                className={[
                  'rounded-full px-3 py-1 font-mono text-[11px] transition cursor-pointer',
                  active
                    ? 'bg-ink text-paper font-semibold'
                    : 'border border-rule bg-card text-ink-2 hover:text-ink',
                ].join(' ')}
              >
                {KIND_LABELS[tab]} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-rule px-6">
          {visibleNodes.map((node) => (
            <div key={node.sourceId} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-paper">
                    {node.sourceId}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-ink">
                    {node.keyOrId}
                  </span>
                  {node.isStaleDrift && (
                    <span className="rounded-full bg-accent-b/15 px-2 py-0.5 font-mono text-[10px] font-bold text-accent-b">
                      Stale {node.ageDays}d
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-ink-3">{node.updatedAt}</span>
              </div>

              <h4 className="mt-2 font-serif text-[15.5px] font-bold leading-snug text-ink">
                {node.title}
              </h4>
              <p className="mt-1 font-mono text-[10.5px] uppercase tracking-wider text-ink-3">
                {node.relationLabel} · {node.author}
              </p>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-2">{node.excerpt}</p>
              {node.topPushbackQuote && (
                <p className="mt-2.5 border-l-2 border-accent-b pl-3 text-[12.5px] italic text-ink-2">
                  {node.topPushbackQuote}
                </p>
              )}
              {node.url && node.url !== '#' && (
                <a
                  href={node.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block font-mono text-[11px] font-semibold text-accent-a hover:underline"
                >
                  Inspect Artifact ↗
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
