import { mkdirSync, writeFileSync } from 'node:fs';
import { GUIDE_CF_ACCOUNT, GUIDE_CF_PRODUCTION_NAMESPACE, runGuideWrangler } from './guide-cloudflare-admin.js';

// Widget GET can include its private secret. Project only public metadata before
// returning/saving anything; never print raw API bodies or command errors.
export async function inspectGuideWidget(fetchImpl, token) {
  const sitekey = '0x4AAAAAAGXS6jAv0DS_GRS-';
  const response = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${GUIDE_CF_ACCOUNT}/challenges/widgets/${sitekey}`, {
    method: 'GET', redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + token }
  });
  if (!response.ok) { void response.body?.cancel().catch(() => {}); return { verified: false, httpStatus: response.status }; }
  const body = await response.json(), widget = body.result;
  if (body.success !== true || !widget) throw new Error();
  const metadata = { sitekey: widget.sitekey, domains: widget.domains, mode: widget.mode,
    clearanceLevel: widget.clearance_level, offlabel: widget.offlabel };
  return { verified: metadata.sitekey === sitekey && Array.isArray(metadata.domains) &&
    metadata.domains.length === 1 && metadata.domains[0] === 'jl42r.github.io' &&
    metadata.mode === 'managed' && metadata.clearanceLevel === 'no_clearance', ...metadata };
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/inspect-guide-widget.js')) {
  try {
    if (process.argv.length !== 2) throw new Error();
    const identity = JSON.parse(runGuideWrangler(['whoami', '--json']));
    if (!identity.loggedIn || !identity.accounts?.some(a => a.id === GUIDE_CF_ACCOUNT)) throw new Error();
    const auth = JSON.parse(runGuideWrangler(['auth', 'token', '--json', '--config', 'worker/wrangler.jsonc']));
    if (!['oauth', 'api_token'].includes(auth.type) || !auth.token) throw new Error();
    const widget = await inspectGuideWidget(fetch, auth.token);
    const result = { widget, productionNamespace: GUIDE_CF_PRODUCTION_NAMESPACE,
      ledgerBalances: 'not_exposed_by_existing_worker_or_namespace_metadata; do_not_assume_zero',
      realPublicWidgetAndSiteverify: 'pending_authorized_frontend_publication_and_worker_test' };
    mkdirSync('tmp', { recursive: true });
    writeFileSync('tmp/guide-widget-inspection.json', JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result));
    if (!widget.verified) process.exitCode = 1;
  } catch { console.error('Read-only widget inspection failed; credentials and API response withheld.'); process.exitCode = 1; }
}
