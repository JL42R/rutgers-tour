import { requireDisabledProductionConfig } from './guide-production-secrets.js';
import { requireDisabledGuideProduction, GUIDE_CF_PRODUCTION_NAMESPACE } from './guide-cloudflare-admin.js';
import { readBoundedJson } from '../worker/src/http-bounds.js';
import { GuideHostedCheckError } from './guide-hosted-diagnostics.js';

export const GUIDE_PUBLIC_ENDPOINT = 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist';
export const GUIDE_PUBLIC_ORIGIN = 'https://jl42r.github.io';
export const GUIDE_ROUTE_CONFIG = 'worker/tmp/guide-production-route.jsonc';

/** Clone the reviewed baseline; only route exposure changes semantically. */
export function prepareGuideProductionRoute(baseline) {
  requireDisabledProductionConfig(baseline);
  return { ...structuredClone(baseline), main: '../src/public-guide.js', workers_dev: true };
}

export function requireGuideProductionRouteConfig(config, baseline) {
  if (JSON.stringify(config) !== JSON.stringify(prepareGuideProductionRoute(baseline))) throw new Error('Unsafe route-only configuration.');
}

export function requireGuideProductionRouteState(state, routeEnabled = true) {
  requireDisabledGuideProduction(state, { routeEnabled });
  if (state.durableBinding[0].namespaceId !== GUIDE_CF_PRODUCTION_NAMESPACE ||
      !['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY'].every(name => state.secretNames.includes(name))) {
    throw new Error('Original production namespace and all three secret names are required.');
  }
}

/** HTTP probe, not a browser or a Turnstile acceptance test. All POSTs are invalid. */
export async function probeDisabledGuideRoute(fetchImpl = globalThis.fetch) {
  const fail = (phase, category, response, workerCode) => {
    void response?.body?.cancel().catch(() => {});
    throw new GuideHostedCheckError({ phase, category, httpStatus: response?.status, workerCode });
  };
  const cors = response => response.headers.get('access-control-allow-origin') === GUIDE_PUBLIC_ORIGIN &&
    response.headers.get('access-control-allow-credentials') === null;
  const request = async (method, headers, body) => {
    const signal = AbortSignal.timeout(15000);
    try { return await fetchImpl(GUIDE_PUBLIC_ENDPOINT, { method, redirect: 'manual', credentials: 'omit', signal, headers,
      ...(body === undefined ? {} : { body }) }); }
    catch { fail('request', signal.aborted ? 'transport_timeout' : 'transport_error'); }
  };
  const preflight = await request('OPTIONS', { Origin: GUIDE_PUBLIC_ORIGIN,
    'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,x-guide-turnstile' });
  const allowedHeaders = (preflight.headers.get('access-control-allow-headers') ?? '').toLowerCase().split(',').map(s => s.trim()).sort();
  const allowedMethods = (preflight.headers.get('access-control-allow-methods') ?? '').split(',').map(s => s.trim()).sort();
  if (preflight.status !== 204 || !cors(preflight) || allowedHeaders.join(',') !== 'content-type,x-guide-turnstile' ||
      allowedMethods.join(',') !== 'OPTIONS,POST') fail('preflight', 'response_invalid', preflight);
  const statuses = [];
  for (const token of [null, 'invalid-disabled-connectivity-probe', 'invalid-disabled-connectivity-probe']) {
    const response = await request('POST', { Origin: GUIDE_PUBLIC_ORIGIN, 'Content-Type': 'application/json',
      ...(token ? { 'X-Guide-Turnstile': token } : {}) }, '{}');
    if (response.status !== 503 || !cors(response)) fail('worker', 'worker_rejected', response);
    let value;
    try { value = await readBoundedJson(response, 8192); } catch { fail('body', 'response_not_json', response); }
    if (value.error?.code !== 'guide_disabled') fail('worker', 'worker_rejected', response, value.error?.code);
    statuses.push(response.status);
  }
  const forbidden = await request('OPTIONS', { Origin: 'https://forbidden.example', 'Access-Control-Request-Method': 'POST' });
  if (forbidden.status !== 403 || forbidden.headers.has('access-control-allow-origin')) fail('preflight', 'response_invalid', forbidden);
  void forbidden.body?.cancel().catch(() => {});
  return { mode: 'disabled_public_http_probe', preflightStatus: preflight.status, postStatuses: statuses,
    forbiddenOriginStatus: forbidden.status, providerCallsExpected: 0, realBrowserValidation: 'pending',
    turnstileValidation: 'not_reached_while_guide_disabled' };
}
