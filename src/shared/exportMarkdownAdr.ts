import type { DecisionVerdictDossier } from './schema';

/**
 * Formats a concise Architecture Decision Record (ADR) summary in Markdown
 * suitable for posting directly as a Jira comment or Confluence callout.
 */
export function buildAdrMarkdown(
  dossier: DecisionVerdictDossier,
  selectedPerspectiveIdx: number | null = 0,
): string {
  const perspective =
    selectedPerspectiveIdx !== null && dossier.perspectives[selectedPerspectiveIdx]
      ? dossier.perspectives[selectedPerspectiveIdx]
      : null;

  const lines: string[] = [
    `## DecisionPrism ADR Verdict — ${dossier.title}`,
    `- **Context**: \`${dossier.issueKeyOrPageId}\` | **Status**: \`${dossier.verdictGate.status}\` | **Confidence**: \`${dossier.verdictGate.confidenceScore}/100\``,
    `- **Perspective**: ${perspective ? `${perspective.id} — ${perspective.roleLabel}` : 'Global Cross-Team Synthesis'}`,
    '',
    '### Bottom-Line Verdict',
    `> ${perspective ? perspective.tailoredVerdict : dossier.verdictGate.globalBottomLine}`,
    '',
    '### Unspoken Premise Clashes',
    ...dossier.clashes.map(
      (c, i) =>
        `${i + 1}. **${c.clashHeadline}** (\`${c.mismatchFormula}\`) — ${c.plainTakeaway}`,
    ),
    '',
    '### Verified Ground Truth',
    ...dossier.verifiedTruths.map(
      (t) => `- ${t.statement} _(${t.sourceIds.join(', ')})_`,
    ),
    '',
    '### Unverified Blind Spots (Verify Before Shipping)',
    ...dossier.blindSpots.map(
      (b) => `- **${b.missingQuestion}** — ${b.fiveMinuteCheck}`,
    ),
  ];

  if (dossier.driftFindings.length > 0) {
    lines.push('', '### Stale Spec Drift Warnings');
    for (const d of dossier.driftFindings) {
      lines.push(`- [${d.severity.toUpperCase()}] ${d.artifactA} vs ${d.artifactB} (${d.ageGapDays}d gap): ${d.summary}`);
    }
  }

  return lines.join('\n');
}
