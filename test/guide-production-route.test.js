import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareGuideProductionRoute, requireGuideProductionRouteConfig, requireGuideProductionRouteState, probeDisabledGuideRoute, GUIDE_PUBLIC_ORIGIN } from '../dev/guide-production-route.js';
import { GUIDE_CF_ACCOUNT, GUIDE_CF_PRODUCTION_NAMESPACE } from '../dev/guide-cloudflare-admin.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';

const baseline = () => JSON.parse(readFileSync(new URL('../worker/wrangler.jsonc', import.meta.url), 'utf8'));
const state = () => ({ account: GUIDE_CF_ACCOUNT, worker: 'rutgers-core-guide', accountSubdomain: 'hhe7', routeEnabled: true,
  previewsEnabled: false, hasPlaintextCredentialBinding: false, hasPublicGuard: true, providerManualRedirects: true,
  vars: { ...baseline().vars }, releaseVersion: 'core-production-2026-11-28-v1', approvedFacts: 116, deployedKnowledgeMatches: true,
  latestVersion: 'active', activeVersions: [{ version_id: 'active', percentage: 100 }],
  durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: GUIDE_CF_PRODUCTION_NAMESPACE }],
  secretNames: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY'] });

test('route preparation changes only exposure and relative entry path, without mutating rollback baseline', () => {
  const original = baseline(), before = structuredClone(original), config = prepareGuideProductionRoute(original);
  assert.deepEqual(original, before); assert.equal(config.workers_dev, true); assert.equal(config.main, '../src/public-guide.js');
  assert.deepEqual({ ...config, main: original.main, workers_dev: original.workers_dev }, original);
  assert.doesNotThrow(() => requireGuideProductionRouteConfig(config, original));
});

for (const [name, change] of [
  ['paid enabled', c => { c.vars.GUIDE_ENABLED = '1'; }], ['search enabled', c => { c.vars.GUIDE_ENABLE_WEB_SEARCH = '1'; }],
  ['previews', c => { c.preview_urls = true; }], ['budget increase', c => { c.vars.GUIDE_LIFETIME_BUDGET_MICRO_USD = '9999999'; }],
  ['namespace binding', c => { c.durable_objects.bindings[0].namespace_id = 'other'; }], ['model change', c => { c.vars.GUIDE_OPENAI_MODEL = 'other'; }]
]) test('route config rejects unrelated change: ' + name, () => {
  const original = baseline(), config = prepareGuideProductionRoute(original); change(config);
  assert.throws(() => requireGuideProductionRouteConfig(config, original));
});

test('route inspection pins current production namespace, installed secrets and all paid-off checks', () => {
  assert.doesNotThrow(() => requireGuideProductionRouteState(state()));
  const unrouted = state(); unrouted.routeEnabled = false;
  assert.doesNotThrow(() => requireGuideProductionRouteState(unrouted, false));
  for (const change of [s => { s.durableBinding[0].namespaceId = 'b'.repeat(32); }, s => { s.secretNames = ['OPENAI_API_KEY']; },
    s => { s.routeEnabled = false; }, s => { s.vars.GUIDE_ENABLED = '1'; }, s => { s.previewsEnabled = true; },
    s => { s.latestVersion = 'pending'; }, s => { s.approvedFacts = 115; }]) {
    const s = state(); change(s); assert.throws(() => requireGuideProductionRouteState(s));
  }
});

test('missing, invalid and repeated tokens return readable disabled responses without accessing any secret or durable/provider transport', async () => {
  let requests = 0;
  const env = { ...baseline().vars };
  for (const key of ['OPENAI_API_KEY', 'GUIDE_TURNSTILE_SECRET_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_BUDGET']) {
    Object.defineProperty(env, key, { get() { assert.fail('Disabled gate must precede secret/budget access'); } });
  }
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl() { assert.fail('No provider'); }, challengeFetchImpl() { assert.fail('No challenge'); } });
  const result = await probeDisabledGuideRoute((url, init) => {
    requests++; assert.equal(init.credentials, 'omit'); assert.equal(init.redirect, 'manual');
    assert.equal(init.headers.Cookie, undefined); assert.equal(init.headers.Authorization, undefined);
    return handle(new Request(url, init), env);
  });
  assert.equal(requests, 5); assert.deepEqual(result.postStatuses, [503, 503, 503]);
  assert.equal(result.turnstileValidation, 'not_reached_while_guide_disabled'); assert.equal(result.providerCallsExpected, 0);
});

test('connectivity probe fails on Access redirects/unsafe CORS without following or printing arbitrary data', async () => {
  for (const response of [() => new Response('private-error', { status: 302, headers: { Location: 'https://login.example/private' } }),
    () => new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } })]) {
    let calls = 0; await assert.rejects(probeDisabledGuideRoute(async () => { calls++; return response(); }), error => {
      assert.ok(!JSON.stringify(error).includes('private')); assert.equal(error.diagnostic.phase, 'preflight'); return true;
    }); assert.equal(calls, 1);
  }
});

test('a normal 200 AI response cannot be mistaken for disabled connectivity acceptance', async () => {
  let calls = 0;
  await assert.rejects(probeDisabledGuideRoute(async () => ++calls === 1 ? new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': GUIDE_PUBLIC_ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type, X-Guide-Turnstile',
    'Access-Control-Allow-Methods': 'POST, OPTIONS' } }) : new Response('private-answer', { status: 200 })),
    error => error.diagnostic.httpStatus === 200 && error.diagnostic.category === 'worker_rejected');
  assert.equal(calls, 2);
});
