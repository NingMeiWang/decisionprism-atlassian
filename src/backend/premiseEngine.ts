import { z } from 'zod';
import type {
  ContextEvidenceNode,
  CustomDissectInput,
  DecisionVerdictDossier,
  SpecDriftFinding,
} from '../shared/schema';
import type { HydratedAtlassianContext } from './teamworkGraph';
import { detectDriftFromNodes } from './teamworkGraph';

const ClashCampSchema = z.object({
  campName: z.string().min(2),
  surfaceClaim: z.string().min(5),
  unspokenPremise: z.string().min(5),
  keyEvidence: z.string().min(4),
  staleDriftNote: z.string().optional(),
  pushbackQuote: z.string().optional(),
  sourceIds: z.array(z.string()).default(['J1']),
});

const LlmDossierPayloadSchema = z.object({
  workspaceTrack: z.enum(['Software Teams', 'Business Teams', 'Platform & Governance']).default('Software Teams'),
  verdictGate: z.object({
    status: z.enum(['CLEAR_CONDITIONAL_SHIP', 'SPLIT_DECISION_NEED_SPIKE', 'SPEC_DRIFT_HOLD_SHIP']),
    confidenceScore: z.number().min(0).max(100),
    globalBottomLine: z.string().min(10),
    holdWarning: z.string().optional(),
  }),
  perspectives: z
    .array(
      z.object({
        id: z.enum(['A', 'B', 'C']),
        roleLabel: z.string().min(2),
        realitySummary: z.string().min(5),
        biggestTrapAxisId: z.string().min(2),
        tailoredVerdict: z.string().min(8),
        actionChecklist: z.array(z.string()).min(1).max(4),
      }),
    )
    .length(3),
  clashes: z
    .array(
      z.object({
        axisId: z.string().min(2),
        clashType: z.enum([
          'METRIC_DENOMINATOR_SHIFT',
          'STALE_SPEC_DRIFT',
          'HIDDEN_OPERATIONAL_COST',
          'EDGE_CASE_OVERGENERALIZATION',
        ]),
        clashHeadline: z.string().min(5),
        mismatchFormula: z.string().min(5),
        campA: ClashCampSchema,
        campB: ClashCampSchema,
        plainTakeaway: z.string().min(8),
      }),
    )
    .min(2)
    .max(4),
  verifiedTruths: z
    .array(
      z.object({
        id: z.string(),
        statement: z.string().min(5),
        sourceIds: z.array(z.string()).default(['J1']),
      }),
    )
    .min(1),
  blindSpots: z
    .array(
      z.object({
        id: z.string(),
        missingQuestion: z.string().min(5),
        whyItMatters: z.string().min(5),
        fiveMinuteCheck: z.string().min(5),
      }),
    )
    .min(1),
});

export function extractJsonObject(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No valid JSON object found in LLM reply');
  }
  return candidate.slice(start, end + 1);
}

/**
 * Deterministic structural premise analyzer used both for zero-latency local sandbox testing
 * and as a rock-solid fallback whenever @forge/llm is unavailable.
 */
export function buildDeterministicDossier(ctx: HydratedAtlassianContext): DecisionVerdictDossier {
  const fullText = [
    ctx.primaryTitle,
    ctx.primaryBody,
    ...ctx.comments.map((c) => `${c.author}: ${c.body}`),
  ]
    .join('\n')
    .trim();

  const lower = fullText.toLowerCase();
  const hasCostTalk = /\b(cost|budget|price|latency|sla|on-call|maintenance|ops|migration|effort|weeks|sprints)\b/.test(
    lower,
  );
  const hasSecurityTalk = /\b(security|compliance|soc2|pci|auth|audit|risk|outage|rollback|incident)\b/.test(lower);
  const staleNodes = ctx.evidenceNodes.filter((n) => n.isStaleDrift);
  const firstSrc = ctx.evidenceNodes[0]?.sourceId || 'J1';
  const secondSrc = ctx.evidenceNodes[1]?.sourceId || firstSrc;

  const sentences = fullText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24);

  const proSentence =
    sentences.find((s) => /\b(should|propose|speed|faster|benefit|improve|automate|scale|clean)\b/i.test(s)) ||
    sentences[0] ||
    `Proponents argue "${ctx.primaryTitle}" unlocks long-term scalability and cleaner ownership.`;
  const conSentence =
    sentences.find((s) => /\b(however|but|risk|cost|delay|block|stale|concern|overhead|break|instead)\b/i.test(s)) ||
    sentences[1] ||
    'Skeptics warn that upfront migration overhead and unverified assumptions could slip near-term commitments.';

  const topPushback = ctx.comments.length
    ? `${ctx.comments[ctx.comments.length - 1].author}: "${ctx.comments[ctx.comments.length - 1].body.slice(0, 150)}"`
    : undefined;

  const clashes: DecisionVerdictDossier['clashes'] = [
    {
      axisId: 'axis-horizon',
      clashType: 'METRIC_DENOMINATOR_SHIFT',
      clashHeadline: 'Are both sides optimizing the same delivery horizon and success metric?',
      mismatchFormula: 'Long-Term Ideal Architecture ≠ Current-Quarter Delivery Risk',
      campA: {
        campName: 'Change / Proposal Advocates',
        surfaceClaim: proSentence.slice(0, 180),
        unspokenPremise:
          'Evaluates success over a 12-month steady state while treating near-term transition friction as acceptable overhead.',
        keyEvidence: `Grounded in ${firstSrc} (${ctx.issueKeyOrPageId}) proposal rationale.`,
        sourceIds: [firstSrc],
      },
      campB: {
        campName: 'Pragmatic Delivery Skeptics',
        surfaceClaim: conSentence.slice(0, 180),
        unspokenPremise:
          'Optimizes for immediate sprint predictability and zero regression risk, discounting compounding maintenance drag if deferred.',
        keyEvidence: `Reflected in review pushback across ${ctx.evidenceNodes.length} linked Atlassian artifacts.`,
        pushbackQuote: topPushback,
        sourceIds: [secondSrc],
      },
      plainTakeaway:
        'Separate irreversible architectural commitments from reversible 1-sprint experiments so both timelines stop talking past each other.',
    },
    {
      axisId: 'axis-ops-drift',
      clashType: staleNodes.length > 0 ? 'STALE_SPEC_DRIFT' : 'HIDDEN_OPERATIONAL_COST',
      clashHeadline:
        staleNodes.length > 0
          ? `Are arguments anchored to stale specifications (${staleNodes[0].ageDays}d old)?`
          : 'Who pays the recurring operational and maintenance tax after launch?',
      mismatchFormula:
        staleNodes.length > 0
          ? `Stale Spec (${staleNodes[0].ageDays}d Old) ≠ Current Team Constraints`
          : 'Day-1 Build Effort ≠ Year-1 On-Call & Governance Tax',
      campA: {
        campName: 'Spec-Anchored Plan',
        surfaceClaim:
          staleNodes.length > 0
            ? `Relies on ${staleNodes[0].keyOrId} ("${staleNodes[0].title}") as settled baseline truth.`
            : 'Focuses on initial implementation effort inside the current sprint scope.',
        unspokenPremise:
          staleNodes.length > 0
            ? 'Assumes staffing, traffic volume, and upstream APIs have not drifted since the document was last edited.'
            : 'Assumes downstream monitoring, rollback drills, and cross-team handoffs add negligible recurring load.',
        keyEvidence: staleNodes.length > 0 ? staleNodes[0].excerpt : `Context spans ${ctx.evidenceNodes.length} linked nodes.`,
        staleDriftNote:
          staleNodes.length > 0
            ? `${staleNodes[0].keyOrId} has not been updated in ${staleNodes[0].ageDays} days.`
            : undefined,
        sourceIds: [staleNodes[0]?.sourceId || secondSrc],
      },
      campB: {
        campName: 'Operational Reality Check',
        surfaceClaim: hasSecurityTalk
          ? 'Compliance, auditability, and incident rollback guarantees must be proven before flipping the switch.'
          : 'Ongoing ownership, pager responsibility, and edge-case failure recovery remain unassigned.',
        unspokenPremise:
          'Treats worst-case operational failure as a blocker for small, low-blast-radius phased pilots.',
        keyEvidence: hasCostTalk
          ? 'Discussion explicitly flags hidden cost, latency, or maintenance tradeoffs.'
          : 'No explicit rollback owner or SLO metric is attached to the primary ticket.',
        sourceIds: [firstSrc],
      },
      plainTakeaway:
        staleNodes.length > 0
          ? `Refresh ${staleNodes[0].keyOrId} against current team constraints before committing engineering weeks.`
          : 'Name a single post-launch owner and define one measurable rollback trigger before approval.',
    },
  ];

  const status: DecisionVerdictDossier['verdictGate']['status'] =
    staleNodes.length > 0
      ? 'SPEC_DRIFT_HOLD_SHIP'
      : hasSecurityTalk
        ? 'SPLIT_DECISION_NEED_SPIKE'
        : 'CLEAR_CONDITIONAL_SHIP';

  const confidenceScore = Math.min(88, Math.max(58, 64 + ctx.evidenceNodes.length * 5 - staleNodes.length * 4));

  return {
    dossierId: `live-${ctx.issueKeyOrPageId.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: ctx.primaryTitle,
    issueKeyOrPageId: ctx.issueKeyOrPageId,
    workspaceTrack: hasSecurityTalk ? 'Platform & Governance' : 'Software Teams',
    generatedAt: new Date().toISOString().slice(0, 10),
    engineMode: 'deterministic-local',
    teamworkGraphStatus: ctx.teamworkGraphStatus,
    verdictGate: {
      status,
      confidenceScore,
      globalBottomLine:
        staleNodes.length > 0
          ? `Pause irreversible commitment until stale spec ${staleNodes[0].keyOrId} (${staleNodes[0].ageDays}d old) is reconciled with current constraints; execute a bounded 1-sprint spike to settle the primary metric conflict.`
          : `Proceed with a phased, reversible rollout: lock the shared success metric in ${ctx.issueKeyOrPageId}, cap blast radius behind a feature flag, and review quantitative outcomes after 14 days.`,
      holdWarning:
        staleNodes.length > 0
          ? `${staleNodes.length} linked artifact(s) exceed the 60-day spec freshness threshold.`
          : undefined,
    },
    perspectives: [
      {
        id: 'A',
        roleLabel: 'Staff / Technical Owner',
        realitySummary: 'Accountable for reliability, technical debt, and clean rollback paths.',
        biggestTrapAxisId: 'axis-ops-drift',
        tailoredVerdict:
          'Require an explicit rollback trigger and bounded blast-radius design before approving broad rollout; isolate risky dependencies behind a reversible boundary.',
        actionChecklist: [
          'Verify whether linked Confluence specs match the current production schema and staffing.',
          'Define one objective quantitative threshold that triggers rollback or Phase 2 expansion.',
        ],
      },
      {
        id: 'B',
        roleLabel: 'Product / Delivery Lead',
        realitySummary: 'Accountable for shipping customer value on schedule without silent scope creep.',
        biggestTrapAxisId: 'axis-horizon',
        tailoredVerdict:
          'Decouple the smallest customer-visible deliverable from long-term platform refactoring so Q1 delivery is not held hostage by multi-quarter architecture debates.',
        actionChecklist: [
          'Confirm which requirements are strict customer blockers vs. internal nice-to-haves.',
          'Time-box open disagreements to a 5-day decision spike with clear exit criteria.',
        ],
      },
      {
        id: 'C',
        roleLabel: 'Engineering Manager / Sponsor',
        realitySummary: 'Accountable for cross-team alignment, headcount realism, and documented ADRs.',
        biggestTrapAxisId: 'axis-ops-drift',
        tailoredVerdict:
          'Publish a crisp one-page ADR back to the ticket naming the single decision owner, explicit non-goals, and next checkpoint date.',
        actionChecklist: [
          'Confirm post-launch on-call ownership is staffed rather than assumed.',
          'Publish the DecisionPrism ADR summary to close circular comment threads.',
        ],
      },
    ],
    clashes,
    verifiedTruths: [
      {
        id: 't1',
        statement: `Analyzed ${ctx.evidenceNodes.length} linked Atlassian context node(s) centered on ${ctx.issueKeyOrPageId}.`,
        sourceIds: ctx.evidenceNodes.map((n) => n.sourceId).slice(0, 3),
      },
      {
        id: 't2',
        statement:
          staleNodes.length > 0
            ? `Detected ${staleNodes.length} stale context artifact(s) older than 60 days (${staleNodes.map((n) => n.keyOrId).join(', ')}).`
            : 'All linked context artifacts were updated within the 60-day freshness window.',
        sourceIds: [staleNodes[0]?.sourceId || firstSrc],
      },
    ],
    blindSpots: [
      {
        id: 'b1',
        missingQuestion: 'What single quantitative threshold would cause the winning camp to reverse course?',
        whyItMatters: 'Without a falsifiable reversal criterion, teams lock into sunk-cost arguments instead of measurable milestones.',
        fiveMinuteCheck: 'Post a single numeric kill-switch metric in the Jira comment thread and get both leads to thumbs-up it.',
      },
      {
        id: 'b2',
        missingQuestion: 'Are all downstream dependent squads aware of the proposed timeline and breaking changes?',
        whyItMatters: 'Hidden cross-team dependencies are the #1 cause of late-stage release rollbacks.',
        fiveMinuteCheck: 'Check Teamwork Graph linked issues and tag each dependent team owner before final sign-off.',
      },
    ],
    driftFindings: ctx.driftFindings,
    evidenceNodes: ctx.evidenceNodes,
  };
}

/**
 * Calls Atlassian-hosted Claude via `@forge/llm` (zero external API keys, 100% Runs on Atlassian)
 * to synthesize a deep Premise-Split Decision Dossier, with Zod validation & deterministic fallback.
 */
export async function synthesizeDecisionDossier(
  ctx: HydratedAtlassianContext,
): Promise<DecisionVerdictDossier> {
  try {
    const forgeLlm = await import('@forge/llm');
    const systemPrompt = [
      'You are DecisionPrism, an executive architectural and product decision investigator inside Atlassian.',
      'Your job is to dissect Jira tickets, Confluence RFCs, and Teamwork Graph artifacts into:',
      '1) 3 sharp stakeholder perspectives (A, B, C),',
      '2) 2 to 3 adversarial premise clashes revealing surface claims vs UNSPOKEN PREMISES (with "X != Y" mismatchFormula),',
      '3) Verified ground truths vs Unverified blind spots with 5-minute verification checks.',
      'Never give generic both-sides summaries. Return STRICT valid JSON matching the requested schema only.',
    ].join('\n');

    const evidenceSummary = ctx.evidenceNodes
      .map(
        (n) =>
          `[${n.sourceId}] ${n.keyOrId} (${n.kind}, updated ${n.updatedAt}, age=${n.ageDays}d, stale=${n.isStaleDrift}): ${n.title} — ${n.excerpt}`,
      )
      .join('\n');

    const commentsSummary = ctx.comments
      .map((c) => `- ${c.author} (${c.updatedAt}): ${c.body}`)
      .join('\n');

    const userPrompt = `Analyze this Atlassian decision context and return STRICT JSON:
Title: ${ctx.primaryTitle}
Primary Key: ${ctx.issueKeyOrPageId}
Description:
${ctx.primaryBody.slice(0, 2400)}

Comments:
${commentsSummary || '(none)'}

Linked Evidence Nodes:
${evidenceSummary}

Return a single JSON object with keys: workspaceTrack, verdictGate {status, confidenceScore, globalBottomLine, holdWarning}, perspectives (array of 3 with id A/B/C, roleLabel, realitySummary, biggestTrapAxisId, tailoredVerdict, actionChecklist), clashes (2-3 items with axisId, clashType, clashHeadline, mismatchFormula, campA, campB, plainTakeaway), verifiedTruths, blindSpots.`;

    const response = await forgeLlm.chat({
      model: 'claude-sonnet-4-6',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const content = response.choices?.[0]?.message?.content;
    const rawText =
      typeof content === 'string'
        ? content
        : Array.isArray(content)
          ? content.map((p: { text?: string }) => p.text || '').join('')
          : '';

    const parsed = LlmDossierPayloadSchema.parse(JSON.parse(extractJsonObject(rawText)));

    return {
      dossierId: `forge-${ctx.issueKeyOrPageId.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: ctx.primaryTitle,
      issueKeyOrPageId: ctx.issueKeyOrPageId,
      workspaceTrack: parsed.workspaceTrack,
      generatedAt: new Date().toISOString().slice(0, 10),
      engineMode: 'forge-llm-claude',
      teamworkGraphStatus: ctx.teamworkGraphStatus,
      verdictGate: parsed.verdictGate,
      perspectives: parsed.perspectives,
      clashes: parsed.clashes,
      verifiedTruths: parsed.verifiedTruths,
      blindSpots: parsed.blindSpots,
      driftFindings: ctx.driftFindings,
      evidenceNodes: ctx.evidenceNodes,
    };
  } catch {
    return buildDeterministicDossier(ctx);
  }
}

/**
 * Converts a user-supplied custom context form (Jira notes + Confluence RFC + PR comments)
 * into a hydrated context ready for synthesis.
 */
export function customInputToContext(input: CustomDissectInput): HydratedAtlassianContext {
  const key = (input.issueKey || 'CUSTOM-101').trim();
  const rfcAge = Math.max(0, Number(input.rfcAgeDays ?? 75));
  const today = new Date().toISOString().slice(0, 10);
  const rfcDate = new Date(Date.now() - rfcAge * 86_400_000).toISOString().slice(0, 10);

  const nodes: ContextEvidenceNode[] = [
    {
      sourceId: 'J1',
      kind: 'jira',
      keyOrId: key,
      title: input.title.trim(),
      author: 'Current Jira Thread',
      url: '#',
      updatedAt: today,
      ageDays: 0,
      isStaleDrift: false,
      relationLabel: 'Primary Ticket Notes',
      excerpt: input.jiraNotes.trim().slice(0, 260),
    },
  ];

  if (input.confluenceRfcNotes.trim()) {
    nodes.push({
      sourceId: 'C1',
      kind: 'confluence',
      keyOrId: 'RFC-LINKED',
      title: `Linked RFC for ${key}`,
      author: 'Confluence Spec',
      url: '#',
      updatedAt: rfcDate,
      ageDays: rfcAge,
      isStaleDrift: rfcAge >= 60,
      relationLabel: 'Linked Confluence Spec',
      excerpt: input.confluenceRfcNotes.trim().slice(0, 260),
    });
  }

  const comments: Array<{ author: string; body: string; updatedAt: string }> = [];
  if (input.prOrReviewComments?.trim()) {
    nodes.push({
      sourceId: 'PR1',
      kind: 'bitbucket',
      keyOrId: 'PR-REVIEW',
      title: `PR / Review Discussion (${key})`,
      author: 'Code Reviewers',
      url: '#',
      updatedAt: today,
      ageDays: 1,
      isStaleDrift: false,
      relationLabel: 'Review Pushback',
      excerpt: input.prOrReviewComments.trim().slice(0, 260),
      topPushbackQuote: input.prOrReviewComments.trim().slice(0, 150),
    });
    comments.push({
      author: 'Review Comment',
      body: input.prOrReviewComments.trim(),
      updatedAt: today,
    });
  }

  const driftFindings: SpecDriftFinding[] = detectDriftFromNodes(nodes, 60);

  return {
    primaryTitle: input.title.trim(),
    issueKeyOrPageId: key,
    primaryBody: `${input.jiraNotes.trim()}\n\n${input.confluenceRfcNotes.trim()}`.trim(),
    comments,
    evidenceNodes: nodes,
    driftFindings,
    teamworkGraphStatus: 'demo-graph',
  };
}
