export type VerdictStatus =
  | 'CLEAR_CONDITIONAL_SHIP'
  | 'SPLIT_DECISION_NEED_SPIKE'
  | 'SPEC_DRIFT_HOLD_SHIP';

export type PremiseClashType =
  | 'METRIC_DENOMINATOR_SHIFT'
  | 'STALE_SPEC_DRIFT'
  | 'HIDDEN_OPERATIONAL_COST'
  | 'EDGE_CASE_OVERGENERALIZATION';

export type ContextSourceKind = 'jira' | 'confluence' | 'bitbucket' | 'teamwork-graph';

export interface ContextEvidenceNode {
  sourceId: string;           // e.g. "J1", "C1", "PR1", "TWG1"
  kind: ContextSourceKind;
  keyOrId: string;            // e.g. "PROJ-412", "RFC-089", "PR #184"
  title: string;
  author: string;
  url: string;
  updatedAt: string;          // YYYY-MM-DD
  ageDays: number;
  isStaleDrift: boolean;
  relationLabel: string;      // e.g. "Primary Ticket", "Linked RFC via TWG", "Blocking Dependency"
  excerpt: string;
  topPushbackQuote?: string;
}

export interface StakeholderPerspective {
  id: 'A' | 'B' | 'C';
  roleLabel: string;          // e.g. "Staff / Principal Engineer"
  realitySummary: string;
  biggestTrapAxisId: string;
  tailoredVerdict: string;
  actionChecklist: string[];
}

export interface PremiseClashAxis {
  axisId: string;
  clashType: PremiseClashType;
  clashHeadline: string;
  mismatchFormula: string;    // e.g. "Q4 Launch Velocity ≠ 3-Year On-Call Tax"
  campA: {
    campName: string;
    surfaceClaim: string;
    unspokenPremise: string;
    keyEvidence: string;
    staleDriftNote?: string;
    pushbackQuote?: string;
    sourceIds: string[];
  };
  campB: {
    campName: string;
    surfaceClaim: string;
    unspokenPremise: string;
    keyEvidence: string;
    staleDriftNote?: string;
    pushbackQuote?: string;
    sourceIds: string[];
  };
  plainTakeaway: string;
}

export interface SpecDriftFinding {
  id: string;
  severity: 'high' | 'medium';
  artifactA: string;
  artifactB: string;
  summary: string;
  ageGapDays: number;
}

export interface DecisionVerdictDossier {
  dossierId: string;
  title: string;
  issueKeyOrPageId: string;
  workspaceTrack: 'Software Teams' | 'Business Teams' | 'Platform & Governance';
  generatedAt: string;
  engineMode: 'forge-llm-claude' | 'deterministic-local' | 'curated-demo';
  teamworkGraphStatus: 'connected' | 'rest-fallback' | 'demo-graph';
  verdictGate: {
    status: VerdictStatus;
    confidenceScore: number;  // 0..100
    globalBottomLine: string;
    holdWarning?: string;
  };
  perspectives: StakeholderPerspective[];
  clashes: PremiseClashAxis[];
  verifiedTruths: Array<{
    id: string;
    statement: string;
    sourceIds: string[];
  }>;
  blindSpots: Array<{
    id: string;
    missingQuestion: string;
    whyItMatters: string;
    fiveMinuteCheck: string;
  }>;
  driftFindings: SpecDriftFinding[];
  evidenceNodes: ContextEvidenceNode[];
}

export interface CustomDissectInput {
  title: string;
  issueKey?: string;
  jiraNotes: string;
  confluenceRfcNotes: string;
  prOrReviewComments?: string;
  rfcAgeDays?: number;
}

export interface PublishAdrResult {
  ok: boolean;
  mode: 'jira-comment' | 'local-preview';
  targetKey: string;
  message: string;
  markdownBody: string;
}
