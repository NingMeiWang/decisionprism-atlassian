import React, { useEffect, useState } from 'react';
import { ENTERPRISE_DOSSIERS } from '../../../src/presets/enterpriseDossiers';
import { buildStandaloneBriefHtml } from '../../../src/shared/exportBriefHtml';
import type { CustomDissectInput, DecisionVerdictDossier } from '../../../src/shared/schema';
import { ContextComposerModal } from './components/ContextComposerModal';
import { EvidenceDrawer } from './components/EvidenceDrawer';
import { FinalVerdictLedger } from './components/FinalVerdictLedger';
import { PerspectiveSwitcher } from './components/PerspectiveSwitcher';
import { PremiseClashDeck } from './components/PremiseClashDeck';
import { PrismLogo } from './components/PrismLogo';
import {
  dissectCustomContext,
  loadInitialContext,
  publishAdrVerdict,
} from './forgeBridge';

const GHOST_BTN =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-rule bg-card/75 px-3 text-[12.5px] font-medium text-ink-2 transition hover:border-ink/40 hover:text-ink cursor-pointer';
const PRIMARY_BTN =
  'inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[12.5px] font-semibold text-paper transition hover:opacity-85 cursor-pointer';

export default function App() {
  const [dossiers, setDossiers] = useState<DecisionVerdictDossier[]>(ENTERPRISE_DOSSIERS);
  const [activeDossier, setActiveDossier] = useState<DecisionVerdictDossier>(
    ENTERPRISE_DOSSIERS[0],
  );
  const [runtimeMode, setRuntimeMode] = useState<string>('local-sandbox');
  const [selectedPerspectiveIdx, setSelectedPerspectiveIdx] = useState<number | null>(0);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [dissecting, setDissecting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<'step-1' | 'step-2' | 'step-3'>('step-1');
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    sourceIds: string[] | null;
    title: string | null;
  }>({ open: false, sourceIds: null, title: null });

  // Hydrate live Atlassian Forge context when mounted inside Jira / Confluence
  useEffect(() => {
    let cancelled = false;
    loadInitialContext().then((res) => {
      if (cancelled) return;
      setRuntimeMode(res.mode);
      if (res.demos?.length) setDossiers(res.demos);
      if (res.dossier) setActiveDossier(res.dossier);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // IntersectionObserver for sticky step navigation
  useEffect(() => {
    const ids: Array<'step-1' | 'step-2' | 'step-3'> = ['step-1', 'step-2', 'step-3'];
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveStep(visible.target.id as 'step-1' | 'step-2' | 'step-3');
        }
      },
      { rootMargin: '-30% 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [activeDossier.dossierId]);

  // Body scroll lock & Escape for mobile rail drawer
  useEffect(() => {
    if (!mobileRailOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileRailOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileRailOpen]);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    setDarkMode((prev) => {
      const next = !prev;
      root.classList.toggle('dark', next);
      try {
        localStorage.setItem('dp-theme', next ? 'dark' : 'light');
      } catch {
        // ignore storage errors inside sandboxed iframes
      }
      return next;
    });
    window.setTimeout(() => root.classList.remove('theme-anim'), 450);
  };

  const selectDossier = (item: DecisionVerdictDossier) => {
    setActiveDossier(item);
    setSelectedPerspectiveIdx(0);
    setPublishMessage(null);
    setMobileRailOpen(false);
  };

  const handleCustomDissect = async (input: CustomDissectInput) => {
    setDissecting(true);
    try {
      const next = await dissectCustomContext(input);
      setDossiers((prev) => [next, ...prev]);
      setActiveDossier(next);
      setSelectedPerspectiveIdx(0);
      setPublishMessage(null);
      setComposerOpen(false);
    } finally {
      setDissecting(false);
    }
  };

  const handlePublishAdr = async () => {
    setPublishing(true);
    setPublishMessage(null);
    try {
      const res = await publishAdrVerdict(activeDossier, selectedPerspectiveIdx);
      setPublishMessage(res.message);
      if (navigator.clipboard && res.markdownBody) {
        navigator.clipboard.writeText(res.markdownBody).catch(() => {});
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleExportHtml = () => {
    const html = buildStandaloneBriefHtml(activeDossier, selectedPerspectiveIdx);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DecisionPrism-${activeDossier.issueKeyOrPageId}.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const activePerspective =
    selectedPerspectiveIdx !== null && activeDossier.perspectives[selectedPerspectiveIdx]
      ? activeDossier.perspectives[selectedPerspectiveIdx]
      : null;

  const staleCount = activeDossier.evidenceNodes.filter((n) => n.isStaleDrift).length;

  const railContent = (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <span className="dp-kicker text-ink-3">Active Dossiers</span>
          <span className="font-mono text-[10.5px] text-ink-3">
            {runtimeMode === 'local-sandbox' ? 'Preview' : 'Live Forge'}
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {dossiers.map((item) => {
            const current = item.dossierId === activeDossier.dossierId;
            return (
              <button
                key={item.dossierId}
                type="button"
                onClick={() => selectDossier(item)}
                className={[
                  'w-full rounded-[14px] border p-3.5 text-left transition cursor-pointer',
                  current
                    ? 'border-ink bg-ink text-paper shadow-sm'
                    : 'border-rule bg-card text-ink hover:border-rule-2',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={[
                      'font-mono text-[11px] font-bold',
                      current ? 'text-paper/85' : 'text-accent-a',
                    ].join(' ')}
                  >
                    {item.issueKeyOrPageId}
                  </span>
                  <span
                    className={[
                      'font-mono text-[10.5px] tabular-nums',
                      current ? 'text-paper/70' : 'text-ink-3',
                    ].join(' ')}
                  >
                    {item.verdictGate.confidenceScore}/100
                  </span>
                </div>
                <p
                  className={[
                    'mt-1.5 line-clamp-2 font-serif text-[13.5px] font-semibold leading-snug',
                    current ? 'text-paper' : 'text-ink',
                  ].join(' ')}
                >
                  {item.title}
                </p>
                <div
                  className={[
                    'mt-2 font-mono text-[10px] uppercase tracking-wider',
                    current ? 'text-paper/65' : 'text-ink-3',
                  ].join(' ')}
                >
                  {item.workspaceTrack} · {item.evidenceNodes.length} nodes
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet platform capabilities ledger */}
      <div className="mt-8 border-t border-rule pt-4 text-[12px] text-ink-2 space-y-2">
        <div className="dp-kicker text-ink-3">Forge 2026 Surface</div>
        <div className="flex items-center justify-between">
          <span>Rovo Agent</span>
          <span className="font-mono text-[11px] text-ink">@DecisionPrism</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Atlassian MCP</span>
          <span className="font-mono text-[11px] text-ink">3 tools (rovo:mcp)</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Teamwork Graph</span>
          <span className="font-mono text-[11px] text-truth">
            {activeDossier.teamworkGraphStatus}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>LLM Boundary</span>
          <span className="font-mono text-[11px] text-ink">@forge/llm · 0 egress</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dp-canvas min-h-screen flex flex-col bg-paper text-ink">
      {/* Quiet Frosted Masthead (h-14) */}
      <header className="sticky top-0 z-30 h-14 border-b border-rule bg-paper/85 backdrop-blur-md">
        <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              aria-label="Open dossier navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule bg-card text-ink-2 cursor-pointer"
            >
              ☰
            </button>
            <PrismLogo size={30} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-[16px] font-bold tracking-tight text-ink">
                  DecisionPrism
                </span>
                <span className="hidden sm:inline font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-3">
                  for Atlassian
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setDrawerState({
                  open: true,
                  sourceIds: null,
                  title: `${activeDossier.issueKeyOrPageId} · Full Teamwork Graph`,
                })
              }
              className={GHOST_BTN}
            >
              <span>Graph ({activeDossier.evidenceNodes.length})</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className={GHOST_BTN}
            >
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className={PRIMARY_BTN}
            >
              <span>Dissect Context</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Shell */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)]">
        {/* Desktop Left Rail */}
        <aside className="hidden lg:block border-r border-rule bg-paper-2/80">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
            {railContent}
          </div>
        </aside>

        {/* Mobile Left Rail Drawer */}
        {mobileRailOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden bg-ink/40 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Dossier drawer"
            onClick={() => setMobileRailOpen(false)}
          >
            <div
              className="h-full w-[296px] max-w-[85vw] overflow-y-auto border-r border-rule bg-paper-2 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {railContent}
            </div>
          </div>
        )}

        {/* Single-Column Archival Reading Flow */}
        <main className="min-w-0 px-5 py-10 sm:px-10 sm:py-14">
          <div className="mx-auto max-w-[960px]">
            {/* Magazine Cover Header */}
            <header className="dp-rise">
              <div className="flex flex-wrap items-center gap-3">
                <span className="dp-kicker text-accent-a">
                  {activeDossier.issueKeyOrPageId}
                </span>
                <span className="text-rule-2">/</span>
                <span className="dp-kicker text-ink-3">{activeDossier.workspaceTrack}</span>
                <span className="text-rule-2">/</span>
                <span className="dp-kicker text-ink-3">
                  {activeDossier.engineMode === 'forge-llm-claude'
                    ? 'Atlassian @forge/llm'
                    : 'Zero-Egress Premise Engine'}
                </span>
              </div>

              <h1 className="mt-4 max-w-[22em] font-serif text-[30px] sm:text-[40px] font-bold leading-[1.2] tracking-tight text-balance text-ink">
                {activeDossier.title}
              </h1>

              {/* Hairline Stats Ribbon (Strictly zero KPI boxes) */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-x-7 gap-y-3 border-y border-rule py-4 text-[12.5px] text-ink-2">
                <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="font-num text-[21px] leading-none tabular-nums text-ink">
                      {activeDossier.evidenceNodes.length}
                    </span>
                    <span>linked artifacts</span>
                  </span>
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="font-num text-[21px] leading-none tabular-nums text-ink">
                      {activeDossier.clashes.length}
                    </span>
                    <span>premise clashes</span>
                  </span>
                  <span className="inline-flex items-baseline gap-1.5">
                    <span
                      className={[
                        'font-num text-[21px] leading-none tabular-nums',
                        staleCount > 0 ? 'text-accent-b' : 'text-truth',
                      ].join(' ')}
                    >
                      {staleCount}
                    </span>
                    <span>stale specs (&gt;60d)</span>
                  </span>
                </div>

                <div className="flex items-center gap-4 font-mono text-[11px] text-ink-3">
                  <span>Audited {activeDossier.generatedAt}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawerState({
                        open: true,
                        sourceIds: null,
                        title: `${activeDossier.issueKeyOrPageId} · Linked Context`,
                      })
                    }
                    className="font-semibold text-accent-a hover:underline cursor-pointer"
                  >
                    Inspect Graph →
                  </button>
                </div>
              </div>
            </header>

            {/* Sticky Reading Step Nav */}
            <nav
              aria-label="Dossier steps"
              className="sticky top-14 z-20 -mx-2 my-8 flex flex-wrap items-center justify-between gap-3 bg-paper/90 px-2 py-2.5 backdrop-blur-md border-b border-rule/70"
            >
              <div className="flex items-center gap-1.5">
                {(
                  [
                    ['step-1', '01 Role'],
                    ['step-2', '02 Premises'],
                    ['step-3', '03 Verdict'],
                  ] as const
                ).map(([id, label]) => {
                  const active = activeStep === id;
                  return (
                    <a
                      key={id}
                      href={`#${id}`}
                      className={[
                        'rounded-full px-3.5 py-1 font-mono text-[11px] transition',
                        active
                          ? 'bg-ink text-paper font-semibold'
                          : 'text-ink-2 hover:bg-paper-2 hover:text-ink',
                      ].join(' ')}
                    >
                      {label}
                    </a>
                  );
                })}
              </div>

              <span className="hidden sm:inline font-mono text-[11px] text-ink-3">
                {activePerspective
                  ? `Active lens: ${activePerspective.id} · ${activePerspective.roleLabel}`
                  : 'Active lens: Global synthesis'}
              </span>
            </nav>

            {/* Three-Step Progressive Narrative */}
            <div className="space-y-20 sm:space-y-24 pb-20">
              <PerspectiveSwitcher
                perspectives={activeDossier.perspectives}
                selectedIdx={selectedPerspectiveIdx}
                onSelect={setSelectedPerspectiveIdx}
              />

              <PremiseClashDeck
                clashes={activeDossier.clashes}
                activePerspective={activePerspective}
                onOpenEvidence={(ids, title) =>
                  setDrawerState({ open: true, sourceIds: ids, title })
                }
              />

              <FinalVerdictLedger
                dossier={activeDossier}
                activePerspective={activePerspective}
                publishing={publishing}
                publishMessage={publishMessage}
                onPublishAdr={handlePublishAdr}
                onExportHtml={handleExportHtml}
                onOpenEvidence={(ids, title) =>
                  setDrawerState({ open: true, sourceIds: ids, title })
                }
              />
            </div>
          </div>
        </main>
      </div>

      <EvidenceDrawer
        open={drawerState.open}
        focusTitle={drawerState.title}
        focusSourceIds={drawerState.sourceIds}
        nodes={activeDossier.evidenceNodes}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
      />

      <ContextComposerModal
        open={composerOpen}
        submitting={dissecting}
        onClose={() => setComposerOpen(false)}
        onSubmit={handleCustomDissect}
      />
    </div>
  );
}
