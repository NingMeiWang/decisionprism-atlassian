import api, { route } from '@forge/api';
import { ENTERPRISE_DOSSIERS, getDefaultDemoDossier } from '../presets/enterpriseDossiers';
import type { DecisionVerdictDossier, PublishAdrResult } from '../shared/schema';
import { buildAdrMarkdown } from '../shared/exportMarkdownAdr';
import { synthesizeDecisionDossier } from './premiseEngine';
import { hydrateConfluenceContext, hydrateJiraContext } from './teamworkGraph';

export interface RovoActionPayload {
  issueKey?: string;
  pageId?: string;
  focusRole?: string;
  staleThresholdDays?: number;
  roleLabel?: string;
  verdictSummary?: string;
  blindSpots?: string;
  context?: {
    cloudId?: string;
    jira?: { issueKey?: string };
    confluence?: { contentId?: string };
  };
}

function findDemoByKey(keyOrId?: string): DecisionVerdictDossier | undefined {
  if (!keyOrId) return undefined;
  const upper = keyOrId.trim().toUpperCase();
  return ENTERPRISE_DOSSIERS.find((d) => d.issueKeyOrPageId.toUpperCase() === upper);
}

/**
 * Forge Action & MCP Tool: `dissect-decision`
 * Used by BOTH @DecisionPrism Rovo Agent and Atlassian MCP (`rovo:mcp`).
 */
export async function dissectDecisionAction(payload: RovoActionPayload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  const pageId = payload.pageId || payload.context?.confluence?.contentId;
  const cloudId = payload.context?.cloudId;

  let dossier: DecisionVerdictDossier;
  try {
    if (issueKey) {
      const ctx = await hydrateJiraContext(issueKey, cloudId);
      dossier = await synthesizeDecisionDossier(ctx);
    } else if (pageId) {
      const ctx = await hydrateConfluenceContext(pageId, cloudId);
      dossier = await synthesizeDecisionDossier(ctx);
    } else {
      dossier = getDefaultDemoDossier();
    }
  } catch {
    dossier = findDemoByKey(issueKey || pageId) || getDefaultDemoDossier();
  }

  const matchedPerspective = payload.focusRole
    ? dossier.perspectives.find((p) =>
        p.roleLabel.toLowerCase().includes(payload.focusRole!.toLowerCase()),
      )
    : dossier.perspectives[0];

  return {
    tool: 'dissect-decision',
    issueKeyOrPageId: dossier.issueKeyOrPageId,
    title: dossier.title,
    engineMode: dossier.engineMode,
    teamworkGraphStatus: dossier.teamworkGraphStatus,
    verdictStatus: dossier.verdictGate.status,
    confidenceScore: dossier.verdictGate.confidenceScore,
    recommendedPerspective: matchedPerspective?.roleLabel || 'Global Synthesis',
    bottomLineVerdict: matchedPerspective?.tailoredVerdict || dossier.verdictGate.globalBottomLine,
    premiseClashes: dossier.clashes.map((c) => ({
      headline: c.clashHeadline,
      type: c.clashType,
      mismatchFormula: c.mismatchFormula,
      campAPremise: c.campA.unspokenPremise,
      campBPremise: c.campB.unspokenPremise,
      takeaway: c.plainTakeaway,
    })),
    verifiedTruths: dossier.verifiedTruths.map((t) => t.statement),
    blindSpots: dossier.blindSpots.map((b) => ({
      question: b.missingQuestion,
      fiveMinuteCheck: b.fiveMinuteCheck,
    })),
    staleSpecWarnings: dossier.driftFindings,
    adrMarkdown: buildAdrMarkdown(dossier, matchedPerspective ? dossier.perspectives.indexOf(matchedPerspective) : 0),
  };
}

/**
 * Forge Action & MCP Tool: `scan-spec-drift`
 * Traces linked Teamwork Graph & Jira/Confluence artifacts to flag >N-day stale specs.
 */
export async function scanSpecDriftAction(payload: RovoActionPayload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  const pageId = payload.pageId || payload.context?.confluence?.contentId;
  const threshold = Number(payload.staleThresholdDays ?? 60);
  const cloudId = payload.context?.cloudId;

  try {
    if (issueKey) {
      const ctx = await hydrateJiraContext(issueKey, cloudId, threshold);
      return {
        tool: 'scan-spec-drift',
        target: ctx.issueKeyOrPageId,
        teamworkGraphStatus: ctx.teamworkGraphStatus,
        staleThresholdDays: threshold,
        artifactCount: ctx.evidenceNodes.length,
        driftCount: ctx.driftFindings.length,
        findings: ctx.driftFindings,
        artifacts: ctx.evidenceNodes.map((n) => ({
          id: n.keyOrId,
          kind: n.kind,
          updatedAt: n.updatedAt,
          ageDays: n.ageDays,
          isStaleDrift: n.isStaleDrift,
        })),
      };
    }
    if (pageId) {
      const ctx = await hydrateConfluenceContext(pageId, cloudId, threshold);
      return {
        tool: 'scan-spec-drift',
        target: ctx.issueKeyOrPageId,
        teamworkGraphStatus: ctx.teamworkGraphStatus,
        staleThresholdDays: threshold,
        artifactCount: ctx.evidenceNodes.length,
        driftCount: ctx.driftFindings.length,
        findings: ctx.driftFindings,
        artifacts: ctx.evidenceNodes.map((n) => ({
          id: n.keyOrId,
          kind: n.kind,
          updatedAt: n.updatedAt,
          ageDays: n.ageDays,
          isStaleDrift: n.isStaleDrift,
        })),
      };
    }
  } catch {
    // Graceful fallback to reference dossier
  }

  const fallback = findDemoByKey(issueKey || pageId) || getDefaultDemoDossier();
  return {
    tool: 'scan-spec-drift',
    target: fallback.issueKeyOrPageId,
    teamworkGraphStatus: fallback.teamworkGraphStatus,
    staleThresholdDays: threshold,
    artifactCount: fallback.evidenceNodes.length,
    driftCount: fallback.driftFindings.length,
    findings: fallback.driftFindings,
    artifacts: fallback.evidenceNodes.map((n) => ({
      id: n.keyOrId,
      kind: n.kind,
      updatedAt: n.updatedAt,
      ageDays: n.ageDays,
      isStaleDrift: n.ageDays >= threshold,
    })),
  };
}

/**
 * Posts an Atlassian Document Format (ADF) ADR comment back to a Jira issue.
 */
export async function postAdrCommentToJira(
  issueKey: string,
  markdownSummary: string,
): Promise<PublishAdrResult> {
  const paragraphs = markdownSummary
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: line.replace(/^#+\s*/, '') }],
    }));

  try {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        body: {
          type: 'doc',
          version: 1,
          content: paragraphs,
        },
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        mode: 'local-preview',
        targetKey: issueKey,
        message: `Jira comment API returned HTTP ${res.status}; ADR Markdown generated for manual copy.`,
        markdownBody: markdownSummary,
      };
    }

    return {
      ok: true,
      mode: 'jira-comment',
      targetKey: issueKey,
      message: `Published DecisionPrism ADR verdict directly to ${issueKey}.`,
      markdownBody: markdownSummary,
    };
  } catch {
    return {
      ok: true,
      mode: 'local-preview',
      targetKey: issueKey,
      message: `Local preview mode: ADR summary prepared for ${issueKey} (ready to post once installed on Jira).`,
      markdownBody: markdownSummary,
    };
  }
}

/**
 * Forge Action & MCP Tool: `publish-adr-summary`
 */
export async function publishAdrSummaryAction(payload: RovoActionPayload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey || 'PROJ-412';
  const roleLabel = payload.roleLabel || 'Engineering & Product Alignment';
  const verdict = payload.verdictSummary || 'Proceed with phased verification spike.';
  const checks = (payload.blindSpots || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  const md = [
    `DecisionPrism ADR Verdict — ${issueKey}`,
    `Perspective: ${roleLabel}`,
    `Bottom Line: ${verdict}`,
    ...(checks.length ? ['Next Verification Checks:', ...checks.map((c) => `- ${c}`)] : []),
  ].join('\n');

  return postAdrCommentToJira(issueKey, md);
}
