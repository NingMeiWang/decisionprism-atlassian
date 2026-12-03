import { describe, expect, it, vi } from 'vitest';

// Mock @forge/api and @forge/llm before importing backend modules
vi.mock('@forge/api', () => {
  const route = (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce((acc, s, i) => acc + s + (values[i] ?? ''), '');
  return {
    default: {
      asUser: () => ({
        requestJira: vi.fn().mockRejectedValue(new Error('No live Forge runtime in unit test')),
        requestConfluence: vi.fn().mockRejectedValue(new Error('No live Forge runtime in unit test')),
      }),
    },
    route,
  };
});

import {
  buildDeterministicDossier,
  customInputToContext,
  extractJsonObject,
} from '../src/backend/premiseEngine';
import {
  dissectDecisionAction,
  publishAdrSummaryAction,
  scanSpecDriftAction,
} from '../src/backend/rovoActions';
import { adfToPlainText, computeAgeDays, detectDriftFromNodes } from '../src/backend/teamworkGraph';
import { ENTERPRISE_DOSSIERS } from '../src/presets/enterpriseDossiers';
import { buildStandaloneBriefHtml, escapeHtml, safeHref } from '../src/shared/exportBriefHtml';
import { buildAdrMarkdown } from '../src/shared/exportMarkdownAdr';

describe('DecisionPrism Premise & Drift Engine', () => {
  it('extracts JSON cleanly from fenced LLM output', () => {
    const raw = 'Here is the analysis:\n```json\n{"status":"ok","score":88}\n```\nDone.';
    expect(JSON.parse(extractJsonObject(raw))).toEqual({ status: 'ok', score: 88 });
  });

  it('converts Atlassian Document Format (ADF) trees to plain text', () => {
    const adf = {
      type: 'doc',
      version: 1,
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Migrate billing service' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Keep ACID guarantees' }] },
      ],
    };
    const text = adfToPlainText(adf);
    expect(text).toContain('Migrate billing service');
    expect(text).toContain('Keep ACID guarantees');
  });

  it('flags specs older than staleThresholdDays', () => {
    const now = Date.parse('2026-11-30T00:00:00Z');
    expect(computeAgeDays('2026-08-01T00:00:00Z', now)).toBe(121);
    const ctx = customInputToContext({
      title: 'Adopt GraphQL Federation?',
      issueKey: 'ARCH-219',
      jiraNotes: 'Frontend proposes GraphQL federation; backend flags operational cost.',
      confluenceRfcNotes: 'RFC written 110 days ago assumes dedicated platform guild.',
      rfcAgeDays: 110,
    });
    const drifts = detectDriftFromNodes(ctx.evidenceNodes, 60);
    expect(drifts.length).toBe(1);
    expect(drifts[0].severity).toBe('high');
    expect(drifts[0].ageGapDays).toBe(110);

    const dossier = buildDeterministicDossier(ctx);
    expect(dossier.verdictGate.status).toBe('SPEC_DRIFT_HOLD_SHIP');
    expect(dossier.perspectives).toHaveLength(3);
    expect(dossier.clashes.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Rovo Agent & Atlassian MCP Actions', () => {
  it('dissect-decision returns structured premise clashes and ADR markdown', async () => {
    const res = await dissectDecisionAction({
      issueKey: 'PROJ-412',
      focusRole: 'Product Manager',
    });
    expect(res.tool).toBe('dissect-decision');
    expect(res.issueKeyOrPageId).toBe('PROJ-412');
    expect(res.recommendedPerspective).toContain('Product Manager');
    expect(res.premiseClashes.length).toBeGreaterThanOrEqual(2);
    expect(res.adrMarkdown).toContain('DecisionPrism ADR Verdict');
  });

  it('scan-spec-drift identifies stale artifacts in linked context', async () => {
    const res = await scanSpecDriftAction({
      issueKey: 'JSM-204',
      staleThresholdDays: 60,
    });
    expect(res.tool).toBe('scan-spec-drift');
    expect(res.target).toBe('JSM-204');
    expect(res.driftCount).toBeGreaterThanOrEqual(1);
  });

  it('publish-adr-summary gracefully returns preview markdown outside live Jira', async () => {
    const res = await publishAdrSummaryAction({
      issueKey: 'PROJ-412',
      roleLabel: 'Staff Engineer',
      verdictSummary: 'Isolate schema and async worker before full extraction.',
      blindSpots: 'Verify PCI SAQ-A scope; Count cross-schema FKs',
    });
    expect(res.ok).toBe(true);
    expect(res.targetKey).toBe('PROJ-412');
    expect(res.markdownBody).toContain('Staff Engineer');
    expect(res.markdownBody).toContain('Verify PCI SAQ-A scope');
  });
});

describe('Zero-CDN HTML & Markdown Exporters', () => {
  it('escapes HTML injection payloads and blocks javascript: URLs', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(safeHref('javascript:alert(1)')).toBe('#');
    expect(safeHref('https://example.atlassian.net/browse/PROJ-412')).toBe(
      'https://example.atlassian.net/browse/PROJ-412',
    );
  });

  it('builds self-contained offline HTML brief with zero external font CDNs', () => {
    const html = buildStandaloneBriefHtml(ENTERPRISE_DOSSIERS[0], 0);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('PROJ-412');
    expect(html).toContain('Staff / Principal Engineer');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('cdn.jsdelivr.net');
  });

  it('formats crisp ADR Markdown with verified truths and blind spots', () => {
    const md = buildAdrMarkdown(ENTERPRISE_DOSSIERS[1], 1);
    expect(md).toContain('JSM-204');
    expect(md).toContain('Enterprise Account Director');
    expect(md).toContain('### Verified Ground Truth');
    expect(md).toContain('### Unverified Blind Spots');
  });
});
