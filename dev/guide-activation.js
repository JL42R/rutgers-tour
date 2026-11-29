import { readFileSync } from 'node:fs';
import { requireDisabledProductionConfig } from './guide-production-secrets.js';
import { prepareGuideProductionRoute, requireGuideProductionRouteState } from './guide-production-route.js';

export const ACTIVATION_LIMITS = Object.freeze({ GUIDE_DAILY_BUDGET_MICRO_USD: '1000000',
  GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000', GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '20' });
export const ACTIVATION_CODE_SHA256 = 'ed3c5731e5937d0c583187d47739073987ea592d3d6d2980426bdd16049293fd';
export const DISABLED_PRODUCTION_VERSION = 'e1127eff-aba0-4428-8cb5-17883a0c4176';

// Local preparation only. Budgets, model, entry, migrations and secrets stay fixed.
export function prepareGuideActivation(baseline) {
  requireDisabledProductionConfig(baseline);
  if (Object.keys(baseline).sort().join(',') !== 'account_id,compatibility_date,durable_objects,main,migrations,name,observability,preview_urls,vars,workers_dev' ||
      baseline.compatibility_date !== '2026-11-24' || JSON.stringify(baseline.observability) !== '{"enabled":false}') {
    throw new Error('Unexpected production profile fields.');
  }
  const expected = { ...ACTIVATION_LIMITS, GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17',
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    GUIDE_ANSWER_MODE: 'grounded', GUIDE_RELEASE_KNOWLEDGE_VERSION: 'core-production-2026-11-28-v1' };
  if (Object.entries(expected).some(([key, value]) => baseline.vars[key] !== value) ||
      Object.keys(baseline.vars).some(key => !(key in expected) &&
        !['GUIDE_ENABLED', 'GUIDE_ENABLE_WEB_SEARCH', 'GUIDE_PUBLIC_MODE'].includes(key))) {
    throw new Error('Activation requires the reviewed model, release, rates and unchanged limits.');
  }
  const off = prepareGuideProductionRoute(baseline);
  const live = structuredClone(off);
  live.vars.GUIDE_ENABLED = '1'; live.vars.GUIDE_ENABLE_WEB_SEARCH = '1';
  return { off, live };
}

export function requireGuideActivationState(state, baseline, enabled = false) {
  const { off, live } = prepareGuideActivation(baseline);
  if (state.deployedCodeSha256 !== ACTIVATION_CODE_SHA256) throw new Error('Deployed Worker code differs from the reviewed release.');
  // Rollback changes the active deployment, not the newest uploaded version.
  // Permit that mismatch only for the exact reviewed disabled rollback version.
  const reviewedRollback = enabled === false && state.activeVersions?.length === 1 &&
    state.activeVersions[0].version_id === DISABLED_PRODUCTION_VERSION;
  // Reuse all deployed release, host, namespace, secret and current-version checks.
  requireGuideProductionRouteState({ ...state, ...(reviewedRollback ? { latestVersion: DISABLED_PRODUCTION_VERSION } : {}),
    vars: { ...state.vars, GUIDE_ENABLED: '0', GUIDE_ENABLE_WEB_SEARCH: '0' } });
  const expected = enabled ? live.vars : off.vars;
  if (Object.keys(state.vars).length !== Object.keys(expected).length ||
      Object.entries(expected).some(([key, value]) => state.vars[key] !== value)) {
    throw new Error('Production flags, limits or release differ from the selected profile.');
  }
}

export function setHostedGuideActivation(source, enabled) {
  const pattern = /chatEnabled: true, enabled: (?:false|true),/g;
  if (typeof enabled !== 'boolean' || [...source.matchAll(pattern)].length !== 1) throw new Error('Unexpected frontend switch.');
  return source.replace(pattern, `chatEnabled: true, enabled: ${enabled},`);
}

export function readGuideBaseline() { return JSON.parse(readFileSync('worker/wrangler.jsonc', 'utf8')); }
