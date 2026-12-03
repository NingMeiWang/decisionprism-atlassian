import type { DecisionVerdictDossier } from '../shared/schema';

export const ENTERPRISE_DOSSIERS: DecisionVerdictDossier[] = [
  {
    dossierId: 'proj-412-billing-split',
    title: 'Split Billing Ledger Out of the Core Monolith Before Q1 Enterprise Launch?',
    issueKeyOrPageId: 'PROJ-412',
    workspaceTrack: 'Software Teams',
    generatedAt: '2026-11-30',
    engineMode: 'curated-demo',
    teamworkGraphStatus: 'demo-graph',
    verdictGate: {
      status: 'CLEAR_CONDITIONAL_SHIP',
      confidenceScore: 84,
      globalBottomLine:
        'Keep the billing module inside the modular monolith for Q1 launch, isolate its Postgres schema and async invoice worker now, and defer a network-separated microservice until write throughput crosses 400 TPS or independent PCI scope is formally audited.',
      holdWarning:
        'Confluence RFC-089 is 114 days old and assumes a dedicated 3-engineer SRE pod that was reallocated in October.',
    },
    perspectives: [
      {
        id: 'A',
        roleLabel: 'Staff / Principal Engineer',
        realitySummary:
          'You own on-call blast radius, distributed transaction bugs, and database migration safety across 14 engineers.',
        biggestTrapAxisId: 'axis-ops-tax',
        tailoredVerdict:
          'Enforce hard schema boundaries and an outbox queue inside the existing deployment unit first; introducing distributed sagas 7 weeks before enterprise launch creates far higher outage risk than table contention.',
        actionChecklist: [
          'Verify whether `invoices` and `ledger_entries` share foreign keys with `users` (15-min schema grep).',
          'Move PDF generation and Stripe webhook retries to an isolated worker queue this sprint.',
          'Set an explicit p99 lock-wait threshold (>120ms sustained) as the objective trigger for future service extraction.',
        ],
      },
      {
        id: 'B',
        roleLabel: 'Product Manager (Revenue)',
        realitySummary:
          'You are accountable for signing 3 enterprise annual contracts in Q1 that require custom usage tiers and audit logs.',
        biggestTrapAxisId: 'axis-velocity',
        tailoredVerdict:
          'Ship custom usage metering inside the monolith with feature flags; a full microservice rewrite will burn 6–8 weeks of Q1 roadmap with zero customer-visible features.',
        actionChecklist: [
          'Confirm with Sales Engineering whether enterprise buyers actually require separate PCI network isolation in Q1 or just SOC2 immutable audit logs.',
          'Lock the 3 usage-tier billing rules in PROJ-419 before touching infrastructure.',
        ],
      },
      {
        id: 'C',
        roleLabel: 'VP Engineering / Exec Sponsor',
        realitySummary:
          'You balance headcount allocation, multi-quarter architecture debt, and audit readiness across two product squads.',
        biggestTrapAxisId: 'axis-stale-rfc',
        tailoredVerdict:
          'Approve a two-phase strangler ADR: fund a 2-week schema + outbox decoupling sprint now, and require a refreshed staffing + FinOps review before greenlighting standalone infrastructure in Q2.',
        actionChecklist: [
          'Have RFC-089 updated to reflect the post-October SRE headcount before any new Kubernetes cluster is provisioned.',
          'Tie Phase 2 extraction budget directly to signed enterprise ARR milestones.',
        ],
      },
    ],
    clashes: [
      {
        axisId: 'axis-velocity',
        clashType: 'METRIC_DENOMINATOR_SHIFT',
        clashHeadline: 'Does extracting billing speed up delivery or stall Q1?',
        mismatchFormula: '6-Month Autonomous Deploys ≠ 7-Week Q1 Ship Date',
        campA: {
          campName: 'Microservice Advocates (Platform)',
          surfaceClaim:
            'Independent billing deployments remove release-train freezes and cut hotfix lead time from 2 days to 20 minutes.',
          unspokenPremise:
            'Assumes the 8-week upfront extraction tax is already sunk and measures velocity starting in Q3, not before the Q1 enterprise deadline.',
          keyEvidence:
            'Cites 4 release rollbacks in Q3 caused by unrelated storefront migrations blocking billing patches (PROJ-388).',
          pushbackQuote:
            'Comment by @elena.k (PROJ-412): "All 4 rollbacks came from shared CI pipelines, not shared runtime memory—splitting CI takes 2 days, not 2 months."',
          sourceIds: ['J1', 'TWG1'],
        },
        campB: {
          campName: 'Modular Monolith Camp (Billing Squad)',
          surfaceClaim:
            'Keeping billing in-process lets us ship usage-based pricing and proration logic in 3 sprints with atomic SQL transactions.',
          unspokenPremise:
            'Measures only immediate feature velocity while assuming CI deploy queues will be fixed separately without letting billing tables couple further.',
          keyEvidence:
            'Bitbucket PR #184 benchmark shows 92% of billing tests run in 14 seconds against a single local Postgres instance.',
          sourceIds: ['PR1', 'J1'],
        },
        plainTakeaway:
          'Both sides are optimizing different calendars: Platform is solving Q3 deploy friction, while Billing is protecting a Q1 revenue date. Splitting CI pipelines fixes 80% of the deploy pain this week.',
      },
      {
        axisId: 'axis-stale-rfc',
        clashType: 'STALE_SPEC_DRIFT',
        clashHeadline: 'Is Confluence RFC-089 still valid after the October re-org?',
        mismatchFormula: 'Aug-2026 Staffing Spec (114d Old) ≠ Nov-2026 Reality',
        campA: {
          campName: 'RFC-089 Original Architecture Plan',
          surfaceClaim:
            'RFC-089 was formally approved in August with dedicated Kafka topics, dual-write shadow traffic, and a separate billing database.',
          unspokenPremise:
            'Relies on a 3-person Infrastructure SRE pod owning Kafka failover and schema registry operations—a pod that was dissolved in October.',
          keyEvidence:
            'Confluence RFC-089 section 4 lists Platform SRE as primary pager owner for billing CDC pipelines.',
          staleDriftNote:
            'Last edited 114 days ago (2026-08-08); predates Q4 SRE consolidation memo (CON-712).',
          sourceIds: ['C1', 'TWG2'],
        },
        campB: {
          campName: 'Current On-Call Rotation Reality',
          surfaceClaim:
            'Nobody on the 4-person Billing squad has operated Debezium/Kafka in production, and adding dual-write reconciliation doubles on-call load.',
          unspokenPremise:
            'Treats RFC approval as automatically revoked whenever ownership changes, even though leadership never formally superseded RFC-089.',
          keyEvidence:
            'Teamwork Graph links CON-712 (Oct 14) reassigning Platform SRE exclusively to multi-region auth until Q2.',
          sourceIds: ['TWG2', 'J1'],
        },
        plainTakeaway:
          'This debate is haunted by a 114-day-old zombie spec. RFC-089 must be amended to match current staffing before anyone writes Kafka boilerplate.',
      },
      {
        axisId: 'axis-ops-tax',
        clashType: 'HIDDEN_OPERATIONAL_COST',
        clashHeadline: 'Does isolation reduce outage risk or create silent ledger drift?',
        mismatchFormula: 'CPU Fault Isolation ≠ Distributed Saga Reconciliation Cost',
        campA: {
          campName: 'Fault Isolation Argument',
          surfaceClaim:
            'A memory leak in the marketing analytics endpoint should never crash invoice generation.',
          unspokenPremise:
            'Assumes separate processes automatically improve correctness, ignoring that eventual consistency bugs in financial ledgers are far costlier than brief restarts.',
          keyEvidence:
            'Postmortem INC-904 showed an OOM spike in reporting delayed 190 invoice emails by 18 minutes.',
          sourceIds: ['TWG1', 'C1'],
        },
        campB: {
          campName: 'ACID Ledger Integrity Argument',
          surfaceClaim:
            'Financial credits, refunds, and entitlements stay provably consistent only inside one ACID transaction boundary.',
          unspokenPremise:
            'Assumes process-level isolation requires splitting the database too—ignoring that running separate worker pods against the same Postgres cluster solves OOM blast radius immediately.',
          keyEvidence:
            'PR #184 already isolates billing webhook consumers into a dedicated worker entrypoint without distributed sagas.',
          sourceIds: ['PR1'],
        },
        plainTakeaway:
          'Process isolation (separate worker deployment) gives you the OOM protection without paying the distributed-database reconciliation tax.',
      },
    ],
    verifiedTruths: [
      {
        id: 't1',
        statement:
          'Peak billing write load is currently 38 TPS—less than 10% of single-primary Postgres capacity.',
        sourceIds: ['J1', 'PR1'],
      },
      {
        id: 't2',
        statement:
          'Confluence RFC-089 has not been updated in 114 days and still assigns Kafka pager ownership to a reallocated SRE pod.',
        sourceIds: ['C1', 'TWG2'],
      },
      {
        id: 't3',
        statement:
          'Separate worker pods using the existing Postgres cluster already resolve the INC-904 OOM blast-radius failure mode.',
        sourceIds: ['PR1', 'TWG1'],
      },
    ],
    blindSpots: [
      {
        id: 'b1',
        missingQuestion: 'Do Q1 enterprise contracts legally require network-isolated PCI-DSS cardholder zones?',
        whyItMatters:
          'Since Stripe Elements tokenizes cards client-side, SAQ-A compliance rarely requires a separate backend service—if Legal confirms SAQ-A, the #1 compliance argument for splitting vanishes.',
        fiveMinuteCheck: 'Ask Security/Legal in PROJ-412 whether all 3 Q1 prospects accept SAQ-A + SOC2 audit logs.',
      },
      {
        id: 'b2',
        missingQuestion: 'How many foreign keys currently join `billing.*` tables to `core.accounts`?',
        whyItMatters:
          'If there are <5 foreign keys, logical schema isolation takes 3 days; if there are 30+, extraction cost is 2x higher than estimated.',
        fiveMinuteCheck: 'Run `pg_constraint` dump on staging and attach count to PROJ-412.',
      },
    ],
    driftFindings: [
      {
        id: 'd1',
        severity: 'high',
        artifactA: 'RFC-089 (Confluence)',
        artifactB: 'CON-712 Q4 Org Plan (Teamwork Graph)',
        summary: 'RFC-089 assigns Kafka CDC pager to Platform SRE pod that was dissolved 47 days ago.',
        ageGapDays: 114,
      },
      {
        id: 'd2',
        severity: 'medium',
        artifactA: 'PROJ-412 Description',
        artifactB: 'Bitbucket PR #184',
        summary: 'Ticket description still asks for full service extraction while PR #184 already shipped isolated worker pods.',
        ageGapDays: 39,
      },
    ],
    evidenceNodes: [
      {
        sourceId: 'J1',
        kind: 'jira',
        keyOrId: 'PROJ-412',
        title: 'Epic: Extract Billing Service from Core Monolith',
        author: 'Marcus Chen (Platform Lead)',
        url: 'https://your-site.atlassian.net/browse/PROJ-412',
        updatedAt: '2026-11-28',
        ageDays: 2,
        isStaleDrift: false,
        relationLabel: 'Primary Jira Issue (29 comments)',
        excerpt: 'Debate stalled between Platform advocating full RFC-089 extraction and Billing squad pushing modular schema boundaries.',
        topPushbackQuote: 'Elena K.: "All 4 Q3 rollbacks were CI pipeline locks, not runtime coupling."',
      },
      {
        sourceId: 'C1',
        kind: 'confluence',
        keyOrId: 'RFC-089',
        title: 'RFC-089: Event-Driven Billing Microservice Architecture',
        author: 'Marcus Chen',
        url: 'https://your-site.atlassian.net/wiki/spaces/ENG/pages/89001',
        updatedAt: '2026-08-08',
        ageDays: 114,
        isStaleDrift: true,
        relationLabel: 'Linked Confluence Spec (via Teamwork Graph)',
        excerpt: 'Proposes Debezium CDC + dedicated Postgres + Kafka reconciliation operated by Platform SRE pod.',
      },
      {
        sourceId: 'PR1',
        kind: 'bitbucket',
        keyOrId: 'PR #184',
        title: 'feat(billing): isolate async invoice & webhook worker queue',
        author: 'Priya Nair (Billing Staff Eng)',
        url: 'https://bitbucket.org/acme/core/pull-requests/184',
        updatedAt: '2026-11-26',
        ageDays: 4,
        isStaleDrift: false,
        relationLabel: 'Linked PR (Teamwork Graph)',
        excerpt: 'Moves heavy PDF & webhook retries into independent worker pods; p99 checkout latency drops 31% with zero saga complexity.',
      },
      {
        sourceId: 'TWG1',
        kind: 'teamwork-graph',
        keyOrId: 'INC-904 / PROJ-388',
        title: 'Postmortem: Reporting OOM Delayed Invoice Dispatch (18m)',
        author: 'Reliability Team',
        url: 'https://your-site.atlassian.net/browse/INC-904',
        updatedAt: '2026-09-19',
        ageDays: 72,
        isStaleDrift: true,
        relationLabel: 'Related Incident (Teamwork Graph 2-hop)',
        excerpt: 'Root cause: unbounded CSV export shared container memory with synchronous webhook handler.',
      },
      {
        sourceId: 'TWG2',
        kind: 'teamwork-graph',
        keyOrId: 'CON-712',
        title: 'Q4 Engineering Staffing & SRE Focus Memo',
        author: 'Dana Ortiz (VP Eng)',
        url: 'https://your-site.atlassian.net/wiki/spaces/EXEC/pages/71204',
        updatedAt: '2026-10-14',
        ageDays: 47,
        isStaleDrift: false,
        relationLabel: 'Org Context Page (Teamwork Graph)',
        excerpt: 'Consolidates Platform SRE onto multi-region auth until Q2 2027; product squads own tier-2 service infrastructure.',
      },
    ],
  },
  {
    dossierId: 'jsm-204-rovo-triage',
    title: 'Automate Tier-1 Enterprise Support Triage with Rovo Agents or Keep Human Dispatch?',
    issueKeyOrPageId: 'JSM-204',
    workspaceTrack: 'Business Teams',
    generatedAt: '2026-11-30',
    engineMode: 'curated-demo',
    teamworkGraphStatus: 'demo-graph',
    verdictGate: {
      status: 'CLEAR_CONDITIONAL_SHIP',
      confidenceScore: 81,
      globalBottomLine:
        'Deploy Rovo Agents in Shadow + Draft-Assist mode on Tier-1 enterprise tickets first, auto-routing only deterministic license/access queues (>94% verified precision) while keeping human approval on P1 outage escalations.',
      holdWarning:
        'Support SLA Handbook (CON-318) is 96 days stale and predates the September Enterprise Tier-A 15-minute response penalty clause.',
    },
    perspectives: [
      {
        id: 'A',
        roleLabel: 'Head of Customer Support (JSM)',
        realitySummary:
          'You own CSAT, 15-minute enterprise first-response SLAs, and burnout across a 12-person global queue.',
        biggestTrapAxisId: 'axis-sla-denominator',
        tailoredVerdict:
          'Turn on Rovo auto-triage strictly for password/seat/billing-copy tickets (42% of queue volume) and use Draft-Assist for complex API issues—giving instant workload relief without risking VIP CSAT drops.',
        actionChecklist: [
          'Measure Rovo classification precision on last 200 closed JSM tickets before enabling auto-replies.',
          'Exclude accounts tagged `enterprise-vip` from autonomous closure in Phase 1.',
        ],
      },
      {
        id: 'B',
        roleLabel: 'Enterprise Account Director',
        realitySummary:
          'You defend $4.2M in annual renewals where one tone-deaf bot reply during an outage triggers executive escalation.',
        biggestTrapAxisId: 'axis-edge-anecdote',
        tailoredVerdict:
          'Demand a hard routing guardrail: any ticket mentioning outage, data loss, or contract SLA bypasses automated replies and receives a human-reviewed response enriched with Rovo context.',
        actionChecklist: [
          'Review the 3 escalation guardrail keywords and verify P1 paging bypass works end-to-end.',
          'Approve the customer-facing tone template for Draft-Assist replies.',
        ],
      },
      {
        id: 'C',
        roleLabel: 'IT / RevOps Automation Lead',
        realitySummary:
          'You must show measurable ticket deflection ROI in Q1 without exceeding Forge/Rovo governance limits.',
        biggestTrapAxisId: 'axis-kb-drift',
        tailoredVerdict:
          'Archive the 19 stale Confluence KB runbooks first—fixing KB drift boosts Rovo accuracy more than prompt tweaking and delivers verifiable 35% time-to-first-action reduction.',
        actionChecklist: [
          'Run DecisionPrism Spec Drift scan over the `SUPPORT-KB` Confluence space and archive docs >90 days untouched.',
          'Instrument `first-meaningful-action` latency alongside raw first-reply time.',
        ],
      },
    ],
    clashes: [
      {
        axisId: 'axis-sla-denominator',
        clashType: 'METRIC_DENOMINATOR_SHIFT',
        clashHeadline: 'Does AI triage genuinely improve SLA or just game first-response timestamps?',
        mismatchFormula: 'Bot Ack Time (<30s) ≠ Time-to-Actual-Resolution',
        campA: {
          campName: 'Automation Efficiency Camp (RevOps)',
          surfaceClaim:
            'Rovo triage slashes average first-response time from 28 minutes to under 45 seconds and saves 110 agent hours/month.',
          unspokenPremise:
            'Counts an automated acknowledgement + doc link as meeting SLA, even when enterprise customers immediately reply "this did not answer my question."',
          keyEvidence:
            'Sandbox pilot on 60 internal IT tickets showed 41s median response and 68% routing accuracy.',
          pushbackQuote:
            'Comment by @sara.m (Support Lead): "Internal IT password resets look nothing like multi-tenant SSO failures from Enterprise Tier-A."',
          sourceIds: ['J2', 'C2'],
        },
        campB: {
          campName: 'White-Glove CSAT Camp (Account Mgmt)',
          surfaceClaim:
            'Enterprise buyers pay premium tiers specifically to avoid scripted bots and expect a named engineer on the first touch.',
          unspokenPremise:
            'Assumes AI triage must speak directly to the customer autonomously, overlooking hidden-draft mode where Rovo pre-assembles logs & Teamwork Graph context for the human agent.',
          keyEvidence:
            'Q3 churn survey cited "generic canned macros" as top frustration for 2 departing mid-market accounts.',
          sourceIds: ['TWG3', 'J2'],
        },
        plainTakeaway:
          'Do not equate bot acknowledgements with resolution. Using Rovo as an instant internal context assembler for humans captures 70% of the speed gain with zero bot-backlash risk.',
      },
      {
        axisId: 'axis-kb-drift',
        clashType: 'STALE_SPEC_DRIFT',
        clashHeadline: 'Will Rovo hallucinate because the Confluence Support KB is outdated?',
        mismatchFormula: 'Model Capability ≠ 96-Day Stale Runbook Hygiene',
        campA: {
          campName: 'Launch Immediately Camp',
          surfaceClaim:
            'Rovo natively indexes Confluence and Jira History, so it already has everything needed to answer Tier-1 questions.',
          unspokenPremise:
            'Assumes Confluence runbooks reflect the October v4.2 SSO rollout—ignoring 19 unarchived v3.x articles still ranked top in search.',
          keyEvidence:
            'Teamwork Graph surfaced 4 active KB pages linked to JSM-204 that still instruct admins to use deprecated API keys.',
          staleDriftNote: 'Support Handbook CON-318 last modified 96 days ago (2026-08-26).',
          sourceIds: ['C2', 'TWG4'],
        },
        campB: {
          campName: 'Block Until Full KB Rewrite Camp',
          surfaceClaim:
            'We must rewrite all 180 support articles before deploying any AI agent.',
          unspokenPremise:
            'Treats all 180 articles as equally risky, whereas 80% of Tier-1 tickets hit only the top 12 articles.',
          keyEvidence:
            'JSM ticket tag analysis shows top 12 KB pages account for 79% of all Tier-1 links.',
          sourceIds: ['J2'],
        },
        plainTakeaway:
          'Auditing the top 12 high-traffic KB articles takes 1 afternoon and eliminates 80% of stale-grounding errors—no 3-month full KB rewrite required.',
      },
      {
        axisId: 'axis-edge-anecdote',
        clashType: 'EDGE_CASE_OVERGENERALIZATION',
        clashHeadline: 'Does one bad P1 bot escalation invalidate all Tier-1 automation?',
        mismatchFormula: 'Rare P1 Outage Risk ≠ 42% Routine Access/Billing Volume',
        campA: {
          campName: 'Blanket Ban on AI Replies',
          surfaceClaim:
            'If a bot misclassifies even one production outage for a Fortune 500 client, the brand damage erases a year of savings.',
          unspokenPremise:
            'Extrapolates P1 incident sensitivity to low-risk deterministic requests like invoice copies, seat additions, and role audits.',
          keyEvidence:
            'Cites competitor public social media incident from July involving an unguarded support chatbot.',
          sourceIds: ['TWG3'],
        },
        campB: {
          campName: 'Tiered Guardrail Routing',
          surfaceClaim:
            'Deterministic intent gates keep P1/outage tickets 100% human-owned while letting Rovo resolve routine admin queues.',
          unspokenPremise:
            'Requires maintaining explicit negative keyword & customer-tier exclusions so new failure modes do not slip past the classifier.',
          keyEvidence:
            '42% of JSM volume in Oct–Nov was pure seat provisioning and billing PDFs with zero incident impact.',
          sourceIds: ['J2', 'TWG4'],
        },
        plainTakeaway:
          'Separate the queue by blast radius: zero autonomous replies on P1/VIP incidents, full Rovo automation on routine admin/seat requests.',
      },
    ],
    verifiedTruths: [
      {
        id: 't1',
        statement: '42% of monthly JSM tickets are routine seat, license, or invoice-copy requests with deterministic runbooks.',
        sourceIds: ['J2'],
      },
      {
        id: 't2',
        statement: 'Support Handbook CON-318 is 96 days old and predates the September Enterprise Tier-A 15-minute SLA clause.',
        sourceIds: ['C2', 'TWG3'],
      },
    ],
    blindSpots: [
      {
        id: 'b1',
        missingQuestion: 'What is Rovo’s false-negative rate on subtly worded P1 outages (e.g., "dashboard spinning for our CFO")?',
        whyItMatters:
          'Customers rarely write the literal word "P1 outage"—evaluating silent urgency phrases prevents VIP escalation misses.',
        fiveMinuteCheck: 'Replay 30 historical P1/P2 tickets through Rovo in dry-run mode and log missed escalations.',
      },
    ],
    driftFindings: [
      {
        id: 'd1',
        severity: 'high',
        artifactA: 'CON-318 Support SLA Handbook',
        artifactB: 'Enterprise Tier-A Contract Addendum',
        summary: 'Handbook still lists 60-minute Tier-1 response target instead of the new 15-minute Tier-A SLA.',
        ageGapDays: 96,
      },
    ],
    evidenceNodes: [
      {
        sourceId: 'J2',
        kind: 'jira',
        keyOrId: 'JSM-204',
        title: 'Roll out Rovo Tier-1 Support Triage Across Enterprise Queues',
        author: 'Devon Brooks (RevOps)',
        url: 'https://your-site.atlassian.net/browse/JSM-204',
        updatedAt: '2026-11-29',
        ageDays: 1,
        isStaleDrift: false,
        relationLabel: 'Primary JSM Initiative',
        excerpt: 'Proposal to enable autonomous Rovo replies for Tier-1 tickets to reclaim 110 support hours monthly.',
        topPushbackQuote: 'Sara M.: "Internal IT tickets are not representative of Tier-A SSO escalations."',
      },
      {
        sourceId: 'C2',
        kind: 'confluence',
        keyOrId: 'CON-318',
        title: 'Global Support SLA & Triage Playbook',
        author: 'Support Operations',
        url: 'https://your-site.atlassian.net/wiki/spaces/SUP/pages/31802',
        updatedAt: '2026-08-26',
        ageDays: 96,
        isStaleDrift: true,
        relationLabel: 'Linked Runbook (Teamwork Graph)',
        excerpt: 'Defines 60m SLA targets and legacy v3.x API key troubleshooting procedures.',
      },
      {
        sourceId: 'TWG3',
        kind: 'teamwork-graph',
        keyOrId: 'REV-112',
        title: 'Q3 Enterprise Renewal & Churn Postmortem',
        author: 'Hannah Lin (Enterprise Sales)',
        url: 'https://your-site.atlassian.net/wiki/spaces/REV/pages/11209',
        updatedAt: '2026-10-20',
        ageDays: 41,
        isStaleDrift: false,
        relationLabel: 'Cross-Team Report (Teamwork Graph)',
        excerpt: 'Highlights canned macro fatigue among enterprise accounts and new 15-minute Tier-A response commitments.',
      },
      {
        sourceId: 'TWG4',
        kind: 'teamwork-graph',
        keyOrId: 'KB-AUDIT-42',
        title: 'SSO v4.2 Migration Release Notes',
        author: 'Identity Squad',
        url: 'https://your-site.atlassian.net/wiki/spaces/ENG/pages/42011',
        updatedAt: '2026-10-05',
        ageDays: 56,
        isStaleDrift: false,
        relationLabel: 'Impacted Spec (Teamwork Graph)',
        excerpt: 'Deprecates static tenant tokens in favor of OAuth rotating grants; legacy KB articles not yet archived.',
      },
    ],
  },
  {
    dossierId: 'sec-118-ai-pr-gate',
    title: 'Make Automated AI Security & Architecture Gates Blocking on Every Bitbucket PR?',
    issueKeyOrPageId: 'SEC-118',
    workspaceTrack: 'Platform & Governance',
    generatedAt: '2026-11-30',
    engineMode: 'curated-demo',
    teamworkGraphStatus: 'demo-graph',
    verdictGate: {
      status: 'SPLIT_DECISION_NEED_SPIKE',
      confidenceScore: 73,
      globalBottomLine:
        'Run the AI PR gate in strict blocking mode ONLY for high-precision deterministic rules (secrets, auth bypass, SQL/XSS sinks) and keep architectural style critiques non-blocking advisory until false-positive rate drops below 5% over a 2-week spike.',
      holdWarning:
        'False-positive rate on non-security architectural comments has never been measured on your actual Bitbucket repos.',
    },
    perspectives: [
      {
        id: 'A',
        roleLabel: 'Application Security Lead',
        realitySummary:
          'You must satisfy SOC2 Type II change-management controls across 90 engineers before the January audit.',
        biggestTrapAxisId: 'axis-fp-fatigue',
        tailoredVerdict:
          'Hard-block strictly on deterministic security checks (secret leaks, auth middleware omissions, vulnerable deps) so SOC2 auditors get 100% enforcement without triggering developer bypass culture.',
        actionChecklist: [
          'Separate security-blocking checks from style-advisory checks into two distinct Bitbucket build statuses.',
          'Define a logged break-glass override path for P0 hotfixes.',
        ],
      },
      {
        id: 'B',
        roleLabel: 'Frontend / Product Engineer',
        realitySummary:
          'You ship 4–6 small PRs daily and lose flow whenever a noisy bot blocks merges with hallucinated nitpicks.',
        biggestTrapAxisId: 'axis-hotfix-cost',
        tailoredVerdict:
          'Accept deterministic security blocking only if advisory AI comments cannot block merge buttons and include a one-click "false positive" feedback button.',
        actionChecklist: [
          'Test the AI reviewer on 10 recent merged PRs and count how many comments would have falsely blocked ship.',
        ],
      },
      {
        id: 'C',
        roleLabel: 'Engineering Manager',
        realitySummary:
          'You track DORA lead-time-for-changes and reviewer burnout across senior engineers.',
        biggestTrapAxisId: 'axis-fp-fatigue',
        tailoredVerdict:
          'Approve a 14-day advisory spike with explicit exit criteria: promote individual check categories to blocking only when precision exceeds 95% and median CI latency stays under 45 seconds.',
        actionChecklist: [
          'Publish weekly false-positive & override metrics in Confluence before flipping the blocking switch.',
        ],
      },
    ],
    clashes: [
      {
        axisId: 'axis-fp-fatigue',
        clashType: 'HIDDEN_OPERATIONAL_COST',
        clashHeadline: 'Does hard-blocking prevent bugs or train engineers to bypass security?',
        mismatchFormula: '100% Policy Coverage ≠ Alert-Fatigue Bypass Rate',
        campA: {
          campName: 'Hard-Block Everything (AppSec)',
          surfaceClaim:
            'Advisory comments get ignored 78% of the time; only a red merge block guarantees compliance.',
          unspokenPremise:
            'Assumes the AI reviewer has near-zero false positives on domain architecture, ignoring that a 20% false-block rate forces teams to demand global admin bypasses.',
          keyEvidence:
            'Q3 audit log showed 11 non-blocking SAST warnings were merged without comment.',
          sourceIds: ['J3', 'C3'],
        },
        campB: {
          campName: 'Advisory-First (Product Eng)',
          surfaceClaim:
            'AI reviewers routinely misunderstand custom internal frameworks and will freeze sprint demos.',
          unspokenPremise:
            'Lumps deterministic high-precision security checks (hardcoded tokens, missing auth guards) together with fuzzy subjective style advice.',
          keyEvidence:
            'Pilot on repo `web-checkout` flagged 6 valid React hooks as "possible infinite loops."',
          pushbackQuote:
            'Comment by @tomas.r: "Happy to hard-block leaked keys; will revolt if a bot blocks my PR over naming style."',
          sourceIds: ['J3', 'PR3'],
        },
        plainTakeaway:
          'Split the gate into two lanes: hard-block deterministic security invariants, keep subjective architectural advice non-blocking.',
      },
      {
        axisId: 'axis-hotfix-cost',
        clashType: 'STALE_SPEC_DRIFT',
        clashHeadline: 'Does the Security Policy allow P0 hotfix overrides?',
        mismatchFormula: '83-Day Static Policy PDF ≠ Live P0 Incident Recovery',
        campA: {
          campName: 'Zero-Exception Merge Policy',
          surfaceClaim:
            'CON-501 mandates every PR to `main` passes all automated checks with zero manual overrides.',
          unspokenPremise:
            'Written before AI LLM reviewers existed, assuming checks run in <10s and never suffer model timeouts.',
          keyEvidence: 'CON-501 Section 2.3 written 83 days ago for fast regex linters.',
          staleDriftNote: 'Policy CON-501 is 83 days old and does not cover LLM timeout fallback.',
          sourceIds: ['C3'],
        },
        campB: {
          campName: 'Incident Commander Requirement',
          surfaceClaim:
            'During an active production outage, a 3-minute AI gateway timeout cannot hold back a 2-line rollback.',
          unspokenPremise:
            'Assumes break-glass overrides will stay rare even without mandatory post-incident audit tickets.',
          keyEvidence: 'INC-912 rollback was delayed 11 minutes by a flaky third-party CI webhook.',
          sourceIds: ['TWG5'],
        },
        plainTakeaway:
          'Update CON-501 to include a logged, auto-ticketed break-glass bypass before enforcing any blocking AI gate.',
      },
    ],
    verifiedTruths: [
      {
        id: 't1',
        statement: 'Engineers support hard-blocking deterministic secret and auth-guard checks when kept separate from style nitpicks.',
        sourceIds: ['J3', 'PR3'],
      },
      {
        id: 't2',
        statement: 'Security policy CON-501 (83 days old) lacks any timeout or P0 break-glass specification for LLM gates.',
        sourceIds: ['C3', 'TWG5'],
      },
    ],
    blindSpots: [
      {
        id: 'b1',
        missingQuestion: 'What is the actual false-positive rate per rule category across the last 50 merged Bitbucket PRs?',
        whyItMatters:
          'Measuring precision by category lets you promote high-signal checks to blocking immediately instead of debating abstractly.',
        fiveMinuteCheck: 'Replay the gate offline on last 50 PRs and bucket precision by rule type.',
      },
    ],
    driftFindings: [
      {
        id: 'd1',
        severity: 'high',
        artifactA: 'CON-501 Change Control Policy',
        artifactB: 'SEC-118 AI Gate Proposal',
        summary: 'CON-501 assumes deterministic <10s linters and defines no fallback when an AI gate times out during P0 rollbacks.',
        ageGapDays: 83,
      },
    ],
    evidenceNodes: [
      {
        sourceId: 'J3',
        kind: 'jira',
        keyOrId: 'SEC-118',
        title: 'Enforce Blocking AI Security & Architecture Review on Bitbucket Main',
        author: 'Nadia Patel (AppSec)',
        url: 'https://your-site.atlassian.net/browse/SEC-118',
        updatedAt: '2026-11-27',
        ageDays: 3,
        isStaleDrift: false,
        relationLabel: 'Primary Security Ticket',
        excerpt: 'Proposes enabling blocking AI PR reviews across all tier-1 repositories ahead of SOC2 Type II.',
        topPushbackQuote: 'Tomas R.: "Block leaked secrets, never block subjective naming nitpicks."',
      },
      {
        sourceId: 'C3',
        kind: 'confluence',
        keyOrId: 'CON-501',
        title: 'Engineering Change Management & CI Gate Policy',
        author: 'Compliance Office',
        url: 'https://your-site.atlassian.net/wiki/spaces/SEC/pages/50101',
        updatedAt: '2026-09-08',
        ageDays: 83,
        isStaleDrift: true,
        relationLabel: 'Governance Policy (Teamwork Graph)',
        excerpt: 'Requires 100% green CI gates on main with zero documented LLM timeout bypass rules.',
      },
      {
        sourceId: 'PR3',
        kind: 'bitbucket',
        keyOrId: 'PR #409',
        title: 'pilot: shadow AI reviewer on web-checkout',
        author: 'Tomas Rivera',
        url: 'https://bitbucket.org/acme/web/pull-requests/409',
        updatedAt: '2026-11-25',
        ageDays: 5,
        isStaleDrift: false,
        relationLabel: 'Pilot PR (Teamwork Graph)',
        excerpt: 'Caught 1 missing CSRF check accurately, plus 6 false-positive React hook warnings.',
      },
      {
        sourceId: 'TWG5',
        kind: 'teamwork-graph',
        keyOrId: 'INC-912',
        title: 'Incident Review: CI Webhook Outage Delayed Hotfix Rollback',
        author: 'SRE Group',
        url: 'https://your-site.atlassian.net/browse/INC-912',
        updatedAt: '2026-10-29',
        ageDays: 32,
        isStaleDrift: false,
        relationLabel: 'Linked Incident (Teamwork Graph)',
        excerpt: 'Mandates break-glass override procedure for every blocking external check on `main`.',
      },
    ],
  },
];

export function getDefaultDemoDossier(): DecisionVerdictDossier {
  return ENTERPRISE_DOSSIERS[0];
}
