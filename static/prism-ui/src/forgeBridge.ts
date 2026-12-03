import { ENTERPRISE_DOSSIERS, getDefaultDemoDossier } from '../../../src/presets/enterpriseDossiers';
import type {
  ContextEvidenceNode,
  CustomDissectInput,
  DecisionVerdictDossier,
  PublishAdrResult,
  SpecDriftFinding,
} from '../../../src/shared/schema';
import { buildAdrMarkdown } from '../../../src/shared/exportMarkdownAdr';

export interface InitialContextResponse {
  mode: 'live-jira' | 'live-confluence' | 'global-workbench' | 'demo-fallback' | 'local-sandbox';
  dossier: DecisionVerdictDossier;
  demos: DecisionVerdictDossier[];
}

function isRunningInsideForgeIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.parent !== window;
  } catch {
    return true;
  }
}

async function tryForgeInvoke<T>(fnName: string, payload?: Record<string, unknown>): Promise<T | null> {
  if (!isRunningInsideForgeIframe()) return null;
  try {
    const bridge = await import('@forge/bridge');
    return (await bridge.invoke(fnName, payload)) as T;
  } catch {
    return null;
  }
}

/**
 * Local client-side deterministic synthesis used strictly when previewing outside Jira/Confluence.
 */
function buildLocalCustomDossier(input: CustomDissectInput): DecisionVerdictDossier {
  const key = (input.issueKey || 'CUSTOM-101').trim();
  const rfcAge = Math.max(0, Number(input.rfcAgeDays ?? 75));
  const today = new Date().toISOString().slice(0, 10);
  const rfcDate = new Date(Date.now() - rfcAge * 86_400_000).toISOString().slice(0, 10);
  const combined = `${input.title} ${input.jiraNotes} ${input.confluenceRfcNotes} ${input.prOrReviewComments || ''}`;
  const sentences = combined
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);

  const evidenceNodes: ContextEvidenceNode[] = [
    {
      sourceId: 'J1',
      kind: 'jira',
      keyOrId: key,
      title: input.title.trim(),
      author: 'Live Jira Context',
      url: '#',
      updatedAt: today,
      ageDays: 0,
      isStaleDrift: false,
      relationLabel: 'Primary Ticket Input',
      excerpt: input.jiraNotes.trim().slice(0, 240),
    },
  ];
  if (input.confluenceRfcNotes.trim()) {
    evidenceNodes.push({
      sourceId: 'C1',
      kind: 'confluence',
      keyOrId: 'RFC-LINKED',
      title: `Confluence Spec for ${key}`,
      author: 'Spec Owner',
      url: '#',
      updatedAt: rfcDate,
      ageDays: rfcAge,
      isStaleDrift: rfcAge >= 60,
      relationLabel: 'Linked RFC Context',
      excerpt: input.confluenceRfcNotes.trim().slice(0, 240),
    });
  }
  if (input.prOrReviewComments?.trim()) {
    evidenceNodes.push({
      sourceId: 'PR1',
      kind: 'bitbucket',
      keyOrId: 'PR-REVIEW',
      title: `PR / Review Thread (${key})`,
      author: 'Reviewers',
      url: '#',
      updatedAt: today,
      ageDays: 1,
      isStaleDrift: false,
      relationLabel: 'Review Pushback',
      excerpt: input.prOrReviewComments.trim().slice(0, 240),
      topPushbackQuote: input.prOrReviewComments.trim().slice(0, 140),
    });
  }

  const driftFindings: SpecDriftFinding[] =
    rfcAge >= 60 && input.confluenceRfcNotes.trim()
      ? [
          {
            id: 'drift-c1',
            severity: rfcAge >= 90 ? 'high' : 'medium',
            artifactA: 'RFC-LINKED (confluence)',
            artifactB: `${key} (jira)`,
            summary: `Linked Confluence spec is ${rfcAge} days old and may reflect outdated headcount, APIs, or SLA targets.`,
            ageGapDays: rfcAge,
          },
        ]
      : [];

  return {
    dossierId: `custom-${Date.now()}`,
    title: input.title.trim(),
    issueKeyOrPageId: key,
    workspaceTrack: 'Software Teams',
    generatedAt: today,
    engineMode: 'deterministic-local',
    teamworkGraphStatus: 'demo-graph',
    verdictGate: {
      status: driftFindings.length > 0 ? 'SPEC_DRIFT_HOLD_SHIP' : 'CLEAR_CONDITIONAL_SHIP',
      confidenceScore: driftFindings.length > 0 ? 74 : 80,
      globalBottomLine:
        driftFindings.length > 0
          ? `Reconcile the ${rfcAge}-day-old Confluence spec against current ${key} delivery constraints before making irreversible architectural commitments; isolate scope into a 1-sprint measurable spike.`
          : `Ship the smallest reversible slice of ${key} behind a feature flag and anchor both teams to a single quantitative review metric.`,
      holdWarning: driftFindings.length > 0 ? `Linked Confluence RFC is ${rfcAge} days old (>60d drift threshold).` : undefined,
    },
    perspectives: [
      {
        id: 'A',
        roleLabel: 'Staff / Technical Owner',
        realitySummary: 'You own system stability, migration blast radius, and long-term maintenance.',
        biggestTrapAxisId: 'axis-custom-2',
        tailoredVerdict: 'Require an explicit rollback trigger and bounded failure domain before expanding scope.',
        actionChecklist: [
          'Verify whether the linked RFC assumptions still hold against current production traffic.',
          'Define a hard numeric rollback metric in the Jira description.',
        ],
      },
      {
        id: 'B',
        roleLabel: 'Product / Delivery Lead',
        realitySummary: 'You protect Q1 delivery commitments and customer-visible milestones.',
        biggestTrapAxisId: 'axis-custom-1',
        tailoredVerdict: 'Decouple immediate customer value from full platform rewrites so roadmap delivery stays unblocked.',
        actionChecklist: [
          'Separate must-have release blockers from multi-quarter architectural cleanup.',
          'Time-box open review disagreements to 5 business days.',
        ],
      },
      {
        id: 'C',
        roleLabel: 'Engineering Manager / Exec',
        realitySummary: 'You align cross-team staffing, governance, and documented ADRs.',
        biggestTrapAxisId: 'axis-custom-2',
        tailoredVerdict: 'Publish a concise ADR naming one owner, explicit non-goals, and a 14-day quantitative review gate.',
        actionChecklist: [
          'Confirm post-launch on-call ownership is explicitly staffed.',
          'Post the DecisionPrism ADR summary back to the primary ticket.',
        ],
      },
    ],
    clashes: [
      {
        axisId: 'axis-custom-1',
        clashType: 'METRIC_DENOMINATOR_SHIFT',
        clashHeadline: 'Are proponents and skeptics optimizing the same calendar and metric?',
        mismatchFormula: 'Long-Term Ideal State ≠ Current-Quarter Delivery Risk',
        campA: {
          campName: 'Proposal Advocates',
          surfaceClaim: sentences[0] || `Proposes executing ${input.title} in full immediately.`,
          unspokenPremise: 'Measures payoff at 12-month steady state while treating migration drag as sunk cost.',
          keyEvidence: `Extracted from ${key} primary ticket description.`,
          sourceIds: ['J1'],
        },
        campB: {
          campName: 'Delivery & Risk Skeptics',
          surfaceClaim: sentences[1] || 'Flags hidden transition overhead, unverified edge cases, and schedule slip.',
          unspokenPremise: 'Optimizes for zero-regression sprint predictability while discounting compounding tech debt.',
          keyEvidence: `Surfaced across ${evidenceNodes.length} context artifacts.`,
          pushbackQuote: input.prOrReviewComments?.trim() ? input.prOrReviewComments.trim().slice(0, 140) : undefined,
          sourceIds: [evidenceNodes[evidenceNodes.length - 1].sourceId],
        },
        plainTakeaway: 'Separate reversible 1-sprint delivery from irreversible platform migration so both sides share one milestone.',
      },
      {
        axisId: 'axis-custom-2',
        clashType: driftFindings.length > 0 ? 'STALE_SPEC_DRIFT' : 'HIDDEN_OPERATIONAL_COST',
        clashHeadline:
          driftFindings.length > 0
            ? `Does the ${rfcAge}-day-old Confluence spec still reflect team reality?`
            : 'Who absorbs the recurring operational and maintenance burden?',
        mismatchFormula:
          driftFindings.length > 0
            ? `Stale RFC (${rfcAge}d Old) ≠ Today’s Constraints`
            : 'Build Hours ≠ Recurring On-Call & Governance Cost',
        campA: {
          campName: 'Documented Plan',
          surfaceClaim: input.confluenceRfcNotes.trim().slice(0, 180) || 'Assumes baseline architecture requires minimal ongoing ops.',
          unspokenPremise:
            driftFindings.length > 0
              ? 'Treats an older Confluence RFC as binding even after team staffing or upstream contracts shifted.'
              : 'Omits ongoing pager rotation, alert tuning, and cross-team coordination overhead.',
          keyEvidence: 'Grounded in linked Confluence specification notes.',
          staleDriftNote: driftFindings.length > 0 ? `Spec last refreshed ${rfcAge} days ago.` : undefined,
          sourceIds: [evidenceNodes[1]?.sourceId || 'J1'],
        },
        campB: {
          campName: 'Operational Realism',
          surfaceClaim: 'Demands clear ownership, updated assumptions, and safe rollback before committing engineering weeks.',
          unspokenPremise: 'Can stall safe, small-blast-radius experiments when demanding 100% upfront certainty.',
          keyEvidence: 'Cross-checked against live ticket and review thread.',
          sourceIds: ['J1'],
        },
        plainTakeaway:
          driftFindings.length > 0
            ? 'Amend the stale RFC first (15 minutes) so nobody builds against zombie assumptions.'
            : 'Assign a single operational owner and rollback metric before approving full rollout.',
      },
    ],
    verifiedTruths: [
      {
        id: 't1',
        statement: `Cross-referenced ${evidenceNodes.length} context artifact(s) for ${key}.`,
        sourceIds: evidenceNodes.map((n) => n.sourceId),
      },
      {
        id: 't2',
        statement:
          driftFindings.length > 0
            ? `Linked Confluence RFC is ${rfcAge} days old, exceeding the 60-day freshness threshold.`
            : 'All supplied context artifacts fall inside the 60-day freshness window.',
        sourceIds: [evidenceNodes[1]?.sourceId || 'J1'],
      },
    ],
    blindSpots: [
      {
        id: 'b1',
        missingQuestion: 'What measurable threshold would make both camps agree to roll back or pivot?',
        whyItMatters: 'Objective exit criteria convert opinion deadlocks into fast experiments.',
        fiveMinuteCheck: 'Agree on one numeric threshold (latency, error rate, or adoption %) in Jira comments.',
      },
    ],
    driftFindings,
    evidenceNodes,
  };
}

export async function loadInitialContext(): Promise<InitialContextResponse> {
  const live = await tryForgeInvoke<InitialContextResponse>('getContextDossier');
  if (live && live.dossier) {
    return live;
  }
  return {
    mode: 'local-sandbox',
    dossier: getDefaultDemoDossier(),
    demos: ENTERPRISE_DOSSIERS,
  };
}

export async function dissectCustomContext(input: CustomDissectInput): Promise<DecisionVerdictDossier> {
  const live = await tryForgeInvoke<{ dossier: DecisionVerdictDossier }>('dissectCustomInput', { ...input });
  if (live && live.dossier) {
    return live.dossier;
  }
  return buildLocalCustomDossier(input);
}

export async function publishAdrVerdict(
  dossier: DecisionVerdictDossier,
  selectedPerspectiveIdx: number | null,
): Promise<PublishAdrResult> {
  const live = await tryForgeInvoke<PublishAdrResult>('publishAdrToJira', {
    issueKey: dossier.issueKeyOrPageId,
    dossier,
    selectedPerspectiveIdx,
  });
  if (live) {
    return live;
  }
  const markdownBody = buildAdrMarkdown(dossier, selectedPerspectiveIdx);
  return {
    ok: true,
    mode: 'local-preview',
    targetKey: dossier.issueKeyOrPageId,
    message: `ADR Markdown prepared for ${dossier.issueKeyOrPageId} (copied / ready to post in live Jira).`,
    markdownBody,
  };
}
