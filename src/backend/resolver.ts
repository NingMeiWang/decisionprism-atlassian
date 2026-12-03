import Resolver from '@forge/resolver';
import { ENTERPRISE_DOSSIERS, getDefaultDemoDossier } from '../presets/enterpriseDossiers';
import type { CustomDissectInput, DecisionVerdictDossier } from '../shared/schema';
import { buildAdrMarkdown } from '../shared/exportMarkdownAdr';
import { customInputToContext, synthesizeDecisionDossier } from './premiseEngine';
import { postAdrCommentToJira } from './rovoActions';
import { hydrateConfluenceContext, hydrateJiraContext } from './teamworkGraph';

const resolver = new Resolver();

resolver.define('listDemoDossiers', async () => {
  return ENTERPRISE_DOSSIERS;
});

resolver.define('getContextDossier', async (req) => {
  const ctx = (req.context || {}) as {
    cloudId?: string;
    extension?: {
      issue?: { key?: string };
      content?: { id?: string };
    };
  };

  const issueKey = ctx.extension?.issue?.key;
  const pageId = ctx.extension?.content?.id;
  const cloudId = ctx.cloudId;

  if (issueKey) {
    try {
      const hydrated = await hydrateJiraContext(issueKey, cloudId);
      const dossier = await synthesizeDecisionDossier(hydrated);
      return { mode: 'live-jira', dossier, demos: ENTERPRISE_DOSSIERS };
    } catch {
      return { mode: 'demo-fallback', dossier: getDefaultDemoDossier(), demos: ENTERPRISE_DOSSIERS };
    }
  }

  if (pageId) {
    try {
      const hydrated = await hydrateConfluenceContext(pageId, cloudId);
      const dossier = await synthesizeDecisionDossier(hydrated);
      return { mode: 'live-confluence', dossier, demos: ENTERPRISE_DOSSIERS };
    } catch {
      return { mode: 'demo-fallback', dossier: getDefaultDemoDossier(), demos: ENTERPRISE_DOSSIERS };
    }
  }

  return { mode: 'global-workbench', dossier: getDefaultDemoDossier(), demos: ENTERPRISE_DOSSIERS };
});

resolver.define('dissectCustomInput', async (req) => {
  const input = (req.payload || {}) as CustomDissectInput;
  const hydrated = customInputToContext(input);
  const dossier: DecisionVerdictDossier = await synthesizeDecisionDossier(hydrated);
  return { dossier };
});

resolver.define('publishAdrToJira', async (req) => {
  const payload = (req.payload || {}) as {
    issueKey?: string;
    dossier?: DecisionVerdictDossier;
    selectedPerspectiveIdx?: number | null;
  };
  const targetKey =
    payload.issueKey ||
    ((req.context as { extension?: { issue?: { key?: string } } })?.extension?.issue?.key) ||
    payload.dossier?.issueKeyOrPageId ||
    'PROJ-412';

  const dossier = payload.dossier || getDefaultDemoDossier();
  const markdown = buildAdrMarkdown(dossier, payload.selectedPerspectiveIdx ?? 0);
  return postAdrCommentToJira(targetKey, markdown);
});

export const resolverHandler = resolver.getDefinitions();
