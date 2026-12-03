import type { DecisionVerdictDossier } from './schema';

export function escapeHtml(raw: string): string {
  return String(raw)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeHref(url: string): string {
  const trimmed = String(url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return escapeHtml(trimmed);
  return '#';
}

const CLASH_TYPE_LABEL: Record<string, string> = {
  METRIC_DENOMINATOR_SHIFT: 'Metric Shift',
  STALE_SPEC_DRIFT: 'Stale Spec Drift',
  HIDDEN_OPERATIONAL_COST: 'Hidden Ops Cost',
  EDGE_CASE_OVERGENERALIZATION: 'Edge-Case Extrapolation',
};

/**
 * Generates a self-contained, zero-CDN archival HTML decision brief
 * matching the Warm Archival Paper design system.
 */
export function buildStandaloneBriefHtml(
  dossier: DecisionVerdictDossier,
  selectedPerspectiveIdx: number | null = 0,
): string {
  const activePerspective =
    selectedPerspectiveIdx !== null && dossier.perspectives[selectedPerspectiveIdx]
      ? dossier.perspectives[selectedPerspectiveIdx]
      : null;

  const verdictText = activePerspective
    ? activePerspective.tailoredVerdict
    : dossier.verdictGate.globalBottomLine;

  const verdictBadge = activePerspective
    ? `Perspective ${activePerspective.id} · ${activePerspective.roleLabel}`
    : 'Global Cross-Team Synthesis';

  const clashCards = dossier.clashes
    .map((axis, idx) => {
      const label = CLASH_TYPE_LABEL[axis.clashType] || axis.clashType;
      const isTrap = activePerspective?.biggestTrapAxisId === axis.axisId;
      return `
      <article class="card">
        <div class="card-head">
          <div>
            <span class="stamp">${escapeHtml(label)}</span>
            ${isTrap ? '<span class="trap-pill">Highest risk for your role</span>' : ''}
          </div>
          <span class="mono-muted">Axis 0${idx + 1} / 0${dossier.clashes.length}</span>
        </div>
        <h3 class="axis-title">${escapeHtml(axis.clashHeadline)}</h3>
        <div class="spine-grid">
          <div class="col">
            <div class="camp-kicker pro">Camp A · ${escapeHtml(axis.campA.campName)}</div>
            <p class="claim">“${escapeHtml(axis.campA.surfaceClaim)}”</p>
            <p class="evidence">${escapeHtml(axis.campA.keyEvidence)}</p>
          </div>
          <div class="axis-sep"><span class="medallion">vs</span></div>
          <div class="col">
            <div class="camp-kicker con">Camp B · ${escapeHtml(axis.campB.campName)}</div>
            <p class="claim">“${escapeHtml(axis.campB.surfaceClaim)}”</p>
            <p class="evidence">${escapeHtml(axis.campB.keyEvidence)}</p>
          </div>
        </div>
        <div class="hatch spine-grid">
          <div class="col">
            <div class="mono-muted">UNSPOKEN PREMISE</div>
            <p class="premise"><span class="mark">${escapeHtml(axis.campA.unspokenPremise)}</span></p>
            ${axis.campA.staleDriftNote ? `<p class="note">⏳ ${escapeHtml(axis.campA.staleDriftNote)}</p>` : ''}
            ${axis.campA.pushbackQuote ? `<p class="note">💬 ${escapeHtml(axis.campA.pushbackQuote)}</p>` : ''}
          </div>
          <div class="axis-sep"><span class="medallion mismatch">≠</span></div>
          <div class="col">
            <div class="mono-muted">UNSPOKEN PREMISE</div>
            <p class="premise"><span class="mark">${escapeHtml(axis.campB.unspokenPremise)}</span></p>
            ${axis.campB.staleDriftNote ? `<p class="note">⏳ ${escapeHtml(axis.campB.staleDriftNote)}</p>` : ''}
            ${axis.campB.pushbackQuote ? `<p class="note">💬 ${escapeHtml(axis.campB.pushbackQuote)}</p>` : ''}
          </div>
        </div>
        <div class="card-foot">
          <span>${escapeHtml(axis.plainTakeaway)}</span>
          <span class="formula">${escapeHtml(axis.mismatchFormula)}</span>
        </div>
      </article>`;
    })
    .join('\n');

  const truthsHtml = dossier.verifiedTruths
    .map(
      (t, i) => `
      <div class="ledger-item">
        <span class="mono-muted">0${i + 1}</span>
        <div>
          <p>${escapeHtml(t.statement)}</p>
          <div class="mono-muted">Evidence: ${escapeHtml(t.sourceIds.join(', '))}</div>
        </div>
      </div>`,
    )
    .join('\n');

  const blindSpotsHtml = dossier.blindSpots
    .map(
      (b) => `
      <div class="ledger-item">
        <div>
          <p class="strong">${escapeHtml(b.missingQuestion)}</p>
          <p class="muted">${escapeHtml(b.whyItMatters)}</p>
          <p class="check">↳ Verify in 5 min: ${escapeHtml(b.fiveMinuteCheck)}</p>
        </div>
      </div>`,
    )
    .join('\n');

  const sourcesHtml = dossier.evidenceNodes
    .map(
      (s) => `
      <div class="src-row">
        <div>
          <strong>[${escapeHtml(s.sourceId)}] ${escapeHtml(s.keyOrId)}</strong> — ${escapeHtml(s.title)}
          ${s.isStaleDrift ? `<span class="drift-tag">Stale ${s.ageDays}d</span>` : ''}
          <div class="muted">${escapeHtml(s.relationLabel)} · ${escapeHtml(s.author)} · ${escapeHtml(s.updatedAt)}</div>
        </div>
        <a href="${safeHref(s.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
      </div>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DecisionPrism ADR Brief — ${escapeHtml(dossier.title)}</title>
  <style>
    :root {
      --paper: #f2eee5; --paper-2: #ebe6da; --card: #faf8f3;
      --ink: #1b1915; --ink-2: #4b463d; --ink-3: #8a8375;
      --rule: #ddd6c7; --rule-2: #c9c0ad;
      --pro: #1f4c8f; --con: #ad3a22; --mark: #f0c93f;
      --truth: #2c6a49; --doubt: #a1650b;
      --verdict: #1a1814; --verdict-ink: #f4efe4;
      --serif: Georgia, "Times New Roman", serif;
      --num: "Palatino Linotype", Palatino, Georgia, serif;
      --mono: "JetBrains Mono", Consolas, Menlo, monospace;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--paper); color: var(--ink); font-family: var(--sans); line-height: 1.65; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 40px 24px 72px; }
    .kicker, .mono-muted { font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-3); }
    h1 { font-family: var(--serif); font-size: 34px; line-height: 1.22; margin: 12px 0 0; }
    .stats { display: flex; flex-wrap: wrap; gap: 24px; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 14px 0; margin: 24px 0 36px; font-size: 13px; color: var(--ink-2); }
    .stats strong { font-family: var(--num); font-size: 20px; color: var(--ink); margin-right: 6px; }
    .sec-head { display: flex; align-items: baseline; gap: 14px; border-bottom: 1px solid var(--rule); padding-bottom: 12px; margin: 44px 0 22px; }
    .sec-no { font-family: var(--num); font-style: italic; font-size: 42px; line-height: 0.85; }
    .sec-head h2 { font-family: var(--serif); font-size: 23px; margin: 0; }
    .card { background: var(--card); border: 1px solid var(--rule); border-radius: 18px; overflow: hidden; margin-bottom: 22px; }
    .card-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 22px 0; }
    .stamp { display: inline-block; border: 1.5px solid var(--ink); outline: 1px solid var(--ink); outline-offset: 2px; border-radius: 3px; padding: 2px 8px; font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; transform: rotate(-2deg); }
    .trap-pill { margin-left: 10px; background: rgba(240,201,63,0.45); padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 600; }
    .axis-title { font-family: var(--serif); font-size: 20px; margin: 14px 22px 18px; }
    .spine-grid { display: grid; grid-template-columns: 1fr 54px 1fr; }
    .col { padding: 18px 22px; }
    .axis-sep { display: flex; align-items: center; justify-content: center; border-left: 1px solid var(--rule); border-right: 1px solid var(--rule); }
    .medallion { font-family: var(--num); font-style: italic; font-size: 15px; width: 32px; height: 32px; border-radius: 999px; border: 1px solid var(--rule-2); background: var(--card); display: inline-flex; align-items: center; justify-content: center; }
    .medallion.mismatch { background: var(--con); color: var(--card); border-color: var(--con); font-style: normal; font-weight: 700; }
    .camp-kicker { font-family: var(--mono); font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; }
    .camp-kicker.pro { color: var(--pro); }
    .camp-kicker.con { color: var(--con); }
    .claim { font-family: var(--serif); font-size: 16px; margin: 0 0 8px; }
    .evidence, .muted { font-size: 13.5px; color: var(--ink-2); margin: 0; }
    .hatch { border-top: 1px dashed var(--rule-2); border-bottom: 1px dashed var(--rule-2); background: repeating-linear-gradient(-45deg, rgba(27,25,21,0.04) 0 1px, transparent 1px 9px), var(--paper-2); }
    .premise { font-size: 14px; font-weight: 600; margin: 6px 0 0; }
    .mark { background: linear-gradient(180deg, transparent 58%, rgba(240,201,63,0.62) 58%, rgba(240,201,63,0.62) 92%, transparent 92%); }
    .note { font-size: 12.5px; color: var(--ink-2); margin: 8px 0 0; }
    .card-foot { display: flex; justify-content: space-between; gap: 16px; padding: 14px 22px; background: var(--paper-2); font-size: 13px; color: var(--ink-2); align-items: center; }
    .formula { font-family: var(--mono); font-size: 11.5px; font-weight: 700; color: var(--ink); white-space: nowrap; }
    .verdict { background: var(--verdict); color: var(--verdict-ink); border-radius: 22px; overflow: hidden; margin: 24px 0; }
    .spectrum { height: 3px; background: linear-gradient(90deg, #2f5bd3, #1f9e8a, #e2b33c, #c2352b); }
    .verdict-body { padding: 32px 34px; }
    .verdict-main { font-family: var(--serif); font-size: 25px; line-height: 1.38; margin: 16px 0 24px; }
    .verdict-meta { display: flex; justify-content: space-between; gap: 24px; border-top: 1px solid rgba(244,239,228,0.18); padding-top: 18px; font-size: 13px; }
    .score { font-family: var(--num); font-size: 38px; line-height: 1; }
    .ledger { display: grid; grid-template-columns: 1fr 1fr; background: var(--card); border: 1px solid var(--rule); border-radius: 20px; overflow: hidden; }
    .ledger-col { padding: 22px; }
    .ledger-col + .ledger-col { border-left: 1px solid var(--rule); }
    .bar-truth { border-top: 3px solid var(--truth); }
    .bar-doubt { border-top: 3px solid var(--doubt); }
    .ledger-item { display: flex; gap: 12px; padding: 12px 0; border-top: 1px solid var(--rule); }
    .ledger-item:first-of-type { border-top: none; }
    .strong { font-weight: 700; margin: 0 0 4px; }
    .check { font-size: 12.5px; color: var(--doubt); margin: 6px 0 0; font-weight: 600; }
    .src-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--rule); font-size: 13px; }
    .drift-tag { display: inline-block; margin-left: 8px; padding: 1px 7px; border-radius: 999px; background: rgba(173,58,34,0.14); color: var(--con); font-family: var(--mono); font-size: 10.5px; }
    a { color: var(--pro); text-decoration: none; font-weight: 600; }
    @media (max-width: 720px) { .spine-grid, .ledger { grid-template-columns: 1fr; } .axis-sep { display: none; } .ledger-col + .ledger-col { border-left: none; border-top: 1px solid var(--rule); } }
    @media print { body { background: #fff; } .wrap { padding: 0; } }
  </style>
</head>
<body>
  <main class="wrap">
    <div class="kicker">DecisionPrism for Atlassian · ${escapeHtml(dossier.issueKeyOrPageId)} · ${escapeHtml(dossier.workspaceTrack)}</div>
    <h1>${escapeHtml(dossier.title)}</h1>
    <div class="stats">
      <span><strong>${dossier.evidenceNodes.length}</strong>Teamwork Graph Artifacts</span>
      <span><strong>${dossier.clashes.length}</strong>Premise Clashes</span>
      <span><strong>${dossier.driftFindings.length}</strong>Spec Drift Flags</span>
      <span><strong>${dossier.verdictGate.confidenceScore}/100</strong>Evidence Confidence</span>
      <span class="mono-muted">Generated ${escapeHtml(dossier.generatedAt)}</span>
    </div>

    <div class="sec-head"><span class="sec-no">01</span><h2>Unspoken Premise Dissection</h2></div>
    ${clashCards}

    <div class="sec-head"><span class="sec-no">02</span><h2>Final Verdict &amp; Fact Ledger</h2></div>
    <section class="verdict">
      <div class="spectrum"></div>
      <div class="verdict-body">
        <div class="kicker" style="color:rgba(244,239,228,0.75)">${escapeHtml(verdictBadge)}</div>
        <p class="verdict-main">${escapeHtml(verdictText)}</p>
        <div class="verdict-meta">
          <div>
            <strong>Global Baseline:</strong> ${escapeHtml(dossier.verdictGate.globalBottomLine)}
            ${activePerspective ? `<br/><br/><strong>Next 5-Min Checks:</strong> ${activePerspective.actionChecklist.map(escapeHtml).join(' · ')}` : ''}
          </div>
          <div style="text-align:right;white-space:nowrap">
            <div class="score">${dossier.verdictGate.confidenceScore}</div>
            <div class="kicker" style="color:rgba(244,239,228,0.65)">CONFIDENCE</div>
          </div>
        </div>
      </div>
    </section>

    <section class="ledger">
      <div class="ledger-col bar-truth">
        <div class="kicker" style="color:var(--truth);margin-bottom:8px">Verified Ground Truth</div>
        ${truthsHtml}
      </div>
      <div class="ledger-col bar-doubt">
        <div class="kicker" style="color:var(--doubt);margin-bottom:8px">Unverified Blind Spots</div>
        ${blindSpotsHtml}
      </div>
    </section>

    <div class="sec-head"><span class="sec-no">03</span><h2>Linked Atlassian Context Graph</h2></div>
    <div>${sourcesHtml}</div>
  </main>
</body>
</html>`;
}
