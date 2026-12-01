import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export const GUIDE_CF_ACCOUNT = 'e098ee5f6ce13cd7dc6ad6630c286a82';
export const GUIDE_CF_WORKER = 'rutgers-core-guide-staging';
export const GUIDE_CF_PRODUCTION_WORKER = 'rutgers-core-guide';
export const GUIDE_CF_PRODUCTION_NAMESPACE = '160d2698e5404b4fbefc0c125ed5295f';
export const GUIDE_CF_BUDGET_NAMESPACE = '729cba6777304894bc65bb6b73f26db0';
export function latestGuideRecord(records) {
  return [...(records ?? [])].sort((a, b) =>
    Date.parse(b.created_on ?? b.metadata?.created_on ?? '') - Date.parse(a.created_on ?? a.metadata?.created_on ?? ''))[0];
}
export function activeGuideCodeHash(activeId, latestId, activeEtag, uploadedHash) {
  if (activeId === latestId) return uploadedHash;
  // The scripts/content endpoint returns the newest upload after rollback.
  // Only this previously inspected immutable verification version is trusted
  // without fetching its source again. Unknown inactive-source cases fail closed.
  if (activeId === 'c3dec7ab-f201-4abf-bd62-32caed7c3ced' &&
      activeEtag === '9e2186bbdee88c7a127213bd2738293285e26cbf34557612a97c5c898e525dec') {
    return '414400dc697a21b46da20697c6265e49831d50c0a5d06187f53e5a126e5ada83';
  }
  throw new Error('Cannot prove active source after rollback.');
}
export function runGuideWrangler(args, input) {
  try {
    return execFileSync(process.execPath, ['worker/node_modules/wrangler/bin/wrangler.js', ...args], {
      encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'], timeout: 60000,
      env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: GUIDE_CF_ACCOUNT, WRANGLER_LOG: 'error', WRANGLER_SEND_METRICS: 'false' }
    });
  } catch { throw new Error('Cloudflare command failed; private input/output withheld.'); }
}
export function createGuideCloudflareAdmin(worker = GUIDE_CF_WORKER) {
  if (![GUIDE_CF_WORKER, GUIDE_CF_PRODUCTION_WORKER].includes(worker)) throw new Error('Unsupported Guide Worker.');
  const identity = JSON.parse(runGuideWrangler(['whoami', '--json']));
  if (!identity.loggedIn || !identity.accounts?.some(a => a.id === GUIDE_CF_ACCOUNT)) throw new Error('Wrong Cloudflare account.');
  const config = worker === GUIDE_CF_PRODUCTION_WORKER ? 'worker/wrangler.jsonc' : 'worker/wrangler.staging.jsonc';
  const auth = JSON.parse(runGuideWrangler(['auth', 'token', '--json', '--config', config]));
  if (!['oauth', 'api_token'].includes(auth.type) || !auth.token) throw new Error('Unsupported Cloudflare credential.');
  const get = async path => {
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + GUIDE_CF_ACCOUNT + '/workers/' + path,
      { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + auth.token } });
    if (!response.ok) throw new Error('Cloudflare read failed; response withheld.');
    return response;
  };
  const json = async path => {
    const body = await (await get(path)).json();
    if (!body.success) throw new Error('Cloudflare read failed.');
    return body.result;
  };
  return {
    async inspect() {
      const settings = await json('scripts/' + worker + '/settings');
      const route = await json('scripts/' + worker + '/subdomain');
      const subdomain = await json('subdomain');
      const deployments = await json('scripts/' + worker + '/deployments');
      const versions = await json('scripts/' + worker + '/versions');
      const activeVersions = latestGuideRecord(deployments.deployments)?.versions;
      if (activeVersions?.length !== 1 || activeVersions[0].percentage !== 100) throw new Error('Single active version required.');
      const latestVersion = latestGuideRecord(versions.items ?? versions.versions ?? (Array.isArray(versions) ? versions : []))?.id;
      const active = await json('scripts/' + worker + '/versions/' + activeVersions[0].version_id);
      const content = await get('scripts/' + worker);
      const modules = [];
      if (content.headers.get('content-type')?.includes('multipart/form-data')) {
        for (const [name, part] of await content.formData()) if (name.endsWith('.js')) modules.push(typeof part === 'string' ? part : await part.text());
      } else modules.push(await content.text());
      const code = modules.join('\n'), literals = new Set();
      for (const text of code.match(/"(?:[^"\\]|\\.)*"/g) ?? []) { try { literals.add(JSON.parse(text)); } catch {} }
      const release = JSON.parse(readFileSync('worker/knowledge/approved.v1.json', 'utf8'));
      const bindings = active.resources?.bindings ?? settings.bindings ?? [];
      const credentialName = /SECRET|KEY|TOKEN|PASSWORD/i;
      const vars = Object.fromEntries(bindings.filter(b => b.type === 'plain_text' && b.name.startsWith('GUIDE_') &&
        !credentialName.test(b.name)).map(b => [b.name, b.text]));
      return { account: GUIDE_CF_ACCOUNT, worker, accountSubdomain: subdomain.subdomain,
        vars, hasPlaintextCredentialBinding: bindings.some(b => b.type === 'plain_text' && credentialName.test(b.name)),
        routeEnabled: route.enabled, previewsEnabled: route.previews_enabled,
        secretNames: bindings.filter(b => b.type === 'secret_text').map(b => b.name),
        durableBinding: bindings.filter(b => b.type === 'durable_object_namespace').map(b => ({ name: b.name, className: b.class_name, namespaceId: b.namespace_id })),
        activeVersions, latestVersion,
        releaseVersion: release.knowledgeVersion, deployedKnowledgeMatches: literals.has(release.knowledgeVersion) &&
          release.facts.every(f => literals.has(f.id) && literals.has(f.content)), approvedFacts: release.facts.length,
        deployedCodeSha256: activeGuideCodeHash(activeVersions[0].version_id, latestVersion,
          active.resources?.script?.etag, createHash('sha256').update(code).digest('hex')),
        hasOneShotGuard: code.includes('spring2027-one-request-v1') && code.includes('GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS'),
        hasSecondSearchGuard: code.includes('spring2027-second-request-v1') && /stored\?\.lifetimeAttempts !== 1/.test(code) && code.includes('stored.lifetimeSpent !== priorCost'),
        hasPublicGuard: code.includes('publicAccess: true') && code.includes('verifyGuideChallenge') && code.includes('/consume-proof'),
        providerManualRedirects: (code.match(/redirect\s*:\s*["']manual["']/g) ?? []).length >= 2 &&
          !/redirect\s*:\s*["']error["']/.test(code) };
    }
  };
}

export function requireDisabledGuideProduction(state, { routeEnabled = false } = {}) {
  if (typeof routeEnabled !== 'boolean' || state.account !== GUIDE_CF_ACCOUNT || state.worker !== GUIDE_CF_PRODUCTION_WORKER ||
      state.accountSubdomain !== 'hhe7' || state.routeEnabled !== routeEnabled || state.previewsEnabled !== false ||
      state.hasPlaintextCredentialBinding || !state.hasPublicGuard || !state.providerManualRedirects ||
      state.vars.GUIDE_ENABLED !== '0' || state.vars.GUIDE_ENABLE_WEB_SEARCH !== '0' ||
      state.vars.GUIDE_PUBLIC_MODE !== 'turnstile-v1' || state.vars.GUIDE_STAGING_TEST_MODE !== undefined ||
      state.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION !== state.releaseVersion || !state.deployedKnowledgeMatches || state.approvedFacts !== 116 ||
      state.durableBinding?.length !== 1 || state.durableBinding[0].name !== 'GUIDE_BUDGET' || state.durableBinding[0].className !== 'GuideBudget' ||
      !/^[a-f0-9]{32}$/.test(state.durableBinding[0].namespaceId ?? '') || state.durableBinding[0].namespaceId === GUIDE_CF_BUDGET_NAMESPACE ||
      state.activeVersions?.length !== 1 || state.activeVersions[0].percentage !== 100 || state.latestVersion !== state.activeVersions[0].version_id) {
    throw new Error('Production must be disabled/unrouted with its own namespace, current reviewed code and 116 facts.');
  }
}
export function requireDisabledGuideStaging(state) {
  if (state.accountSubdomain !== 'hhe7' || state.routeEnabled !== true || state.previewsEnabled !== false ||
      state.hasPlaintextCredentialBinding || state.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION !== state.releaseVersion ||
      state.durableBinding?.length !== 1 || state.durableBinding[0].name !== 'GUIDE_BUDGET' || state.durableBinding[0].className !== 'GuideBudget' ||
      state.vars.GUIDE_ENABLED !== '0' || state.vars.GUIDE_ENABLE_WEB_SEARCH !== '0' || !state.deployedKnowledgeMatches ||
      state.approvedFacts !== 116 || state.activeVersions?.length !== 1 || state.activeVersions[0].percentage !== 100 ||
      state.latestVersion !== state.activeVersions[0].version_id) throw new Error('Staging must have one disabled current/latest version and the approved release.');
}

export function requireSecondSearchReady(state) {
  if (!state.hasSecondSearchGuard || !state.providerManualRedirects || state.hasPlaintextCredentialBinding ||
      state.durableBinding?.length !== 1 || state.durableBinding[0].name !== 'GUIDE_BUDGET' ||
      state.durableBinding[0].className !== 'GuideBudget' || state.durableBinding[0].namespaceId !== GUIDE_CF_BUDGET_NAMESPACE ||
      !['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET'].every(name => state.secretNames?.includes(name))) {
    throw new Error('Second test requires corrected guards, original namespace and both installed secrets.');
  }
}
