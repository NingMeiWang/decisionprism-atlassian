import api, { route } from '@forge/api';
import type { ContextEvidenceNode, SpecDriftFinding } from '../shared/schema';

export interface HydratedAtlassianContext {
  primaryTitle: string;
  issueKeyOrPageId: string;
  primaryBody: string;
  comments: Array<{ author: string; body: string; updatedAt: string }>;
  evidenceNodes: ContextEvidenceNode[];
  driftFindings: SpecDriftFinding[];
  teamworkGraphStatus: 'connected' | 'rest-fallback' | 'demo-graph';
}

const MS_PER_DAY = 86_400_000;

export function computeAgeDays(isoDate: string | undefined, nowMs: number = Date.now()): number {
  if (!isoDate) return 0;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, Math.floor((nowMs - parsed) / MS_PER_DAY));
}

export function formatIsoDay(isoDate: string | undefined): string {
  if (!isoDate) return new Date().toISOString().slice(0, 10);
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return new Date().toISOString().slice(0, 10);
  return new Date(parsed).toISOString().slice(0, 10);
}

/**
 * Extracts plain text from Atlassian Document Format (ADF) nodes safely.
 */
export function adfToPlainText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToPlainText).filter(Boolean).join(' ');
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (typeof obj.text === 'string') return obj.text;
    if (Array.isArray(obj.content)) {
      return obj.content.map(adfToPlainText).filter(Boolean).join('\n');
    }
  }
  return '';
}

export function stripHtmlTags(html: string): string {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectDriftFromNodes(
  nodes: ContextEvidenceNode[],
  staleThresholdDays: number = 60,
): SpecDriftFinding[] {
  const findings: SpecDriftFinding[] = [];
  if (nodes.length === 0) return findings;

  const freshest = nodes.reduce((best, cur) => (cur.ageDays < best.ageDays ? cur : best), nodes[0]);
  for (const node of nodes) {
    const gap = Math.max(0, node.ageDays - freshest.ageDays);
    if (node.ageDays >= staleThresholdDays) {
      findings.push({
        id: `drift-${node.sourceId}`,
        severity: node.ageDays >= 90 ? 'high' : 'medium',
        artifactA: `${node.keyOrId} (${node.kind})`,
        artifactB: `${freshest.keyOrId} (${freshest.kind})`,
        summary: `${node.keyOrId} ("${node.title}") was last updated ${node.ageDays} days ago—${gap} days behind ${freshest.keyOrId}. Claims grounded in it may reflect obsolete architecture or staffing.`,
        ageGapDays: gap || node.ageDays,
      });
    }
  }
  return findings;
}

interface TwgNeighborRaw {
  id?: string;
  key?: string;
  title?: string;
  summary?: string;
  webUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  __typename?: string;
}

/**
 * Queries Atlassian Teamwork Graph API as the active user to enrich Jira/Confluence context.
 * Gracefully degrades to REST-only context if Teamwork Graph preview scopes are still syncing.
 */
export async function queryTeamworkGraphNodes(
  ariOrKey: string,
  staleThresholdDays: number = 60,
): Promise<{ nodes: ContextEvidenceNode[]; connected: boolean }> {
  const apiAny = api.asUser() as unknown as {
    requestTeamworkGraph?: (query: string, variables?: Record<string, unknown>) => Promise<{
      data?: Record<string, unknown>;
      errors?: Array<{ message?: string }>;
    }>;
  };

  if (typeof apiAny.requestTeamworkGraph !== 'function') {
    return { nodes: [], connected: false };
  }

  const graphqlQuery = `
    query DecisionPrismContext($ari: ID!) {
      jiraWorkItem(id: $ari) {
        id
        key
        summary
        webUrl
        createdAt
        status { name }
        assignee { displayName }
      }
      confluencePage(id: $ari) {
        id
        title
        webUrl
        createdAt
        author { displayName }
      }
    }
  `;

  try {
    const res = await apiAny.requestTeamworkGraph(graphqlQuery, { ari: ariOrKey });
    if (!res?.data) {
      return { nodes: [], connected: false };
    }
    const found: ContextEvidenceNode[] = [];
    const jiraItem = res.data.jiraWorkItem as (TwgNeighborRaw & { assignee?: { displayName?: string } }) | undefined;
    const confPage = res.data.confluencePage as (TwgNeighborRaw & { author?: { displayName?: string } }) | undefined;

    if (jiraItem?.key) {
      const ageDays = computeAgeDays(jiraItem.updatedAt || jiraItem.createdAt);
      found.push({
        sourceId: `TWG-J1`,
        kind: 'teamwork-graph',
        keyOrId: jiraItem.key,
        title: jiraItem.summary || jiraItem.key,
        author: jiraItem.assignee?.displayName || 'Atlassian User',
        url: jiraItem.webUrl || '#',
        updatedAt: formatIsoDay(jiraItem.updatedAt || jiraItem.createdAt),
        ageDays,
        isStaleDrift: ageDays >= staleThresholdDays,
        relationLabel: 'Hydrated via Teamwork Graph API',
        excerpt: jiraItem.summary || 'Jira work item indexed in Teamwork Graph.',
      });
    }
    if (confPage?.title) {
      const ageDays = computeAgeDays(confPage.updatedAt || confPage.createdAt);
      found.push({
        sourceId: `TWG-C1`,
        kind: 'teamwork-graph',
        keyOrId: confPage.id || 'CONFLUENCE',
        title: confPage.title,
        author: confPage.author?.displayName || 'Confluence Author',
        url: confPage.webUrl || '#',
        updatedAt: formatIsoDay(confPage.updatedAt || confPage.createdAt),
        ageDays,
        isStaleDrift: ageDays >= staleThresholdDays,
        relationLabel: 'Linked Confluence Spec via Teamwork Graph',
        excerpt: confPage.title,
      });
    }
    return { nodes: found, connected: found.length > 0 || !res.errors?.length };
  } catch {
    return { nodes: [], connected: false };
  }
}

/**
 * Hydrates live context for a Jira issue (plus linked issues, remote Confluence links, and Teamwork Graph).
 */
export async function hydrateJiraContext(
  issueKey: string,
  cloudId?: string,
  staleThresholdDays: number = 60,
): Promise<HydratedAtlassianContext> {
  const issueRes = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=summary,description,comment,updated,created,reporter,issuelinks,status`,
    );

  if (!issueRes.ok) {
    throw new Error(`Failed to fetch Jira issue ${issueKey} (HTTP ${issueRes.status})`);
  }

  const issueJson = (await issueRes.json()) as {
    id: string;
    key: string;
    self?: string;
    fields: {
      summary?: string;
      description?: unknown;
      updated?: string;
      created?: string;
      reporter?: { displayName?: string };
      comment?: { comments?: Array<{ author?: { displayName?: string }; body?: unknown; updated?: string }> };
      issuelinks?: Array<{
        type?: { name?: string };
        inwardIssue?: { key: string; fields?: { summary?: string; status?: { name?: string } } };
        outwardIssue?: { key: string; fields?: { summary?: string; status?: { name?: string } } };
      }>;
    };
  };

  const f = issueJson.fields || {};
  const title = f.summary || issueKey;
  const description = adfToPlainText(f.description).slice(0, 3000);
  const rawComments = f.comment?.comments || [];
  const comments = rawComments.slice(-12).map((c) => ({
    author: c.author?.displayName || 'Teammate',
    body: adfToPlainText(c.body).slice(0, 600),
    updatedAt: formatIsoDay(c.updated),
  }));

  const primaryAge = computeAgeDays(f.updated || f.created);
  const siteBase = issueJson.self ? new URL(issueJson.self).origin : '';
  const evidenceNodes: ContextEvidenceNode[] = [
    {
      sourceId: 'J1',
      kind: 'jira',
      keyOrId: issueJson.key || issueKey,
      title,
      author: f.reporter?.displayName || 'Jira Reporter',
      url: siteBase ? `${siteBase}/browse/${issueJson.key || issueKey}` : '#',
      updatedAt: formatIsoDay(f.updated || f.created),
      ageDays: primaryAge,
      isStaleDrift: primaryAge >= staleThresholdDays,
      relationLabel: `Primary Jira Issue (${comments.length} comments)`,
      excerpt: description.slice(0, 260) || title,
      topPushbackQuote: comments.length > 0 ? `${comments[comments.length - 1].author}: "${comments[comments.length - 1].body.slice(0, 140)}"` : undefined,
    },
  ];

  // Linked Jira issues
  const links = f.issuelinks || [];
  links.slice(0, 5).forEach((lnk, idx) => {
    const linked = lnk.outwardIssue || lnk.inwardIssue;
    if (!linked?.key) return;
    evidenceNodes.push({
      sourceId: `J${idx + 2}`,
      kind: 'jira',
      keyOrId: linked.key,
      title: linked.fields?.summary || linked.key,
      author: 'Linked Issue',
      url: siteBase ? `${siteBase}/browse/${linked.key}` : '#',
      updatedAt: formatIsoDay(f.updated),
      ageDays: primaryAge,
      isStaleDrift: false,
      relationLabel: `Linked via "${lnk.type?.name || 'Relates'}"`,
      excerpt: linked.fields?.summary || 'Linked Jira work item.',
    });
  });

  // Remote links (Confluence RFCs / Bitbucket PRs)
  try {
    const remRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`);
    if (remRes.ok) {
      const remList = (await remRes.json()) as Array<{
        object?: { url?: string; title?: string; summary?: string };
        application?: { type?: string };
      }>;
      remList.slice(0, 5).forEach((r, idx) => {
        const url = r.object?.url || '#';
        const isConf = url.includes('/wiki/') || r.application?.type?.includes('confluence');
        const isBb = url.includes('bitbucket') || url.includes('/pull-requests/');
        evidenceNodes.push({
          sourceId: isConf ? `C${idx + 1}` : isBb ? `PR${idx + 1}` : `L${idx + 1}`,
          kind: isConf ? 'confluence' : isBb ? 'bitbucket' : 'teamwork-graph',
          keyOrId: isConf ? `RFC-${idx + 1}` : isBb ? `PR-${idx + 1}` : `LINK-${idx + 1}`,
          title: r.object?.title || url,
          author: isConf ? 'Confluence Page' : isBb ? 'Bitbucket PR' : 'External Link',
          url,
          updatedAt: formatIsoDay(f.updated),
          ageDays: primaryAge,
          isStaleDrift: false,
          relationLabel: isConf ? 'Linked Confluence Spec' : isBb ? 'Linked Pull Request' : 'Linked Resource',
          excerpt: r.object?.summary || r.object?.title || url,
        });
      });
    }
  } catch {
    // Non-fatal: proceed with primary issue + Teamwork Graph
  }

  // Enrich with Atlassian Teamwork Graph API
  const ari = cloudId && issueJson.id ? `ari:cloud:jira:${cloudId}:issue/${issueJson.id}` : issueKey;
  const twg = await queryTeamworkGraphNodes(ari, staleThresholdDays);
  for (const n of twg.nodes) {
    if (!evidenceNodes.some((existing) => existing.keyOrId === n.keyOrId)) {
      evidenceNodes.push(n);
    }
  }

  return {
    primaryTitle: title,
    issueKeyOrPageId: issueJson.key || issueKey,
    primaryBody: description,
    comments,
    evidenceNodes,
    driftFindings: detectDriftFromNodes(evidenceNodes, staleThresholdDays),
    teamworkGraphStatus: twg.connected ? 'connected' : 'rest-fallback',
  };
}

/**
 * Hydrates live context for a Confluence page + Teamwork Graph neighbors.
 */
export async function hydrateConfluenceContext(
  pageId: string,
  cloudId?: string,
  staleThresholdDays: number = 60,
): Promise<HydratedAtlassianContext> {
  const pageRes = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`);

  if (!pageRes.ok) {
    throw new Error(`Failed to fetch Confluence page ${pageId} (HTTP ${pageRes.status})`);
  }

  const pageJson = (await pageRes.json()) as {
    id: string;
    title?: string;
    createdAt?: string;
    version?: { createdAt?: string; authorId?: string };
    body?: { storage?: { value?: string } };
    _links?: { webui?: string; base?: string };
  };

  const title = pageJson.title || `Page ${pageId}`;
  const bodyText = stripHtmlTags(pageJson.body?.storage?.value || '').slice(0, 3500);
  const updatedIso = pageJson.version?.createdAt || pageJson.createdAt;
  const ageDays = computeAgeDays(updatedIso);
  const url =
    pageJson._links?.base && pageJson._links?.webui
      ? `${pageJson._links.base}${pageJson._links.webui}`
      : '#';

  const evidenceNodes: ContextEvidenceNode[] = [
    {
      sourceId: 'C1',
      kind: 'confluence',
      keyOrId: `PAGE-${pageId}`,
      title,
      author: 'Confluence Author',
      url,
      updatedAt: formatIsoDay(updatedIso),
      ageDays,
      isStaleDrift: ageDays >= staleThresholdDays,
      relationLabel: 'Primary Confluence RFC / Spec',
      excerpt: bodyText.slice(0, 260) || title,
    },
  ];

  const ari = cloudId ? `ari:cloud:confluence:${cloudId}:page/${pageId}` : pageId;
  const twg = await queryTeamworkGraphNodes(ari, staleThresholdDays);
  for (const n of twg.nodes) {
    if (!evidenceNodes.some((existing) => existing.keyOrId === n.keyOrId)) {
      evidenceNodes.push(n);
    }
  }

  return {
    primaryTitle: title,
    issueKeyOrPageId: `PAGE-${pageId}`,
    primaryBody: bodyText,
    comments: [],
    evidenceNodes,
    driftFindings: detectDriftFromNodes(evidenceNodes, staleThresholdDays),
    teamworkGraphStatus: twg.connected ? 'connected' : 'rest-fallback',
  };
}
