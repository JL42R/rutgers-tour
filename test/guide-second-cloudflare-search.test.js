import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { STAGING_SEARCH_TEST, STAGING_SECOND_SEARCH_TEST, STAGING_SEARCH_QUESTION, STAGING_GUIDE_HOST, checkStagingSearchTest } from '../worker/src/guide-staging-test.js';
import { GuideMemoryStorage, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';
import { requireSecondSearchReady, GUIDE_CF_BUDGET_NAMESPACE } from '../dev/guide-cloudflare-admin.js';

const firstEnv = { GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_ANSWER_MODE: 'grounded',
  GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17', GUIDE_RELEASE_KNOWLEDGE_VERSION: 'core-production-2026-11-28-v1',
  GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
  GUIDE_DAILY_BUDGET_MICRO_USD: '612700', GUIDE_LIFETIME_BUDGET_MICRO_USD: '612700', GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1',
  GUIDE_STAGING_TEST_MODE: STAGING_SEARCH_TEST, GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 9 * 60000).toISOString(),
  OPENAI_API_KEY: 'fake-second-test-key', GUIDE_CLIENT_HASH_SECRET: 'fake-test-hash-secret-at-least-thirty-two-characters' };
const secondVars = { GUIDE_STAGING_TEST_MODE: STAGING_SECOND_SEARCH_TEST, GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '2',
  GUIDE_DAILY_BUDGET_MICRO_USD: '1225400', GUIDE_LIFETIME_BUDGET_MICRO_USD: '1225400' };
const budgetRequest = (path, data) => new Request('https://budget.internal/' + path, { method: 'POST', body: JSON.stringify(data) });
const request = (ip = '192.0.2.1', question = STAGING_SEARCH_QUESTION) => new Request('https://' + STAGING_GUIDE_HOST + '/guide-assist', {
  method: 'POST', headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
  body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'second-fake-test', question,
    temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) });

async function setup(transport) {
  const storage = new GuideMemoryStorage();
  const first = new GuideBudget({ storage }, firstEnv);
  const reservation = await (await first.fetch(budgetRequest('reserve', { client: 'a'.repeat(64), operation: 'web_search' }))).json();
  assert.equal(reservation.allowed, true);
  await first.fetch(budgetRequest('release', { leaseId: reservation.leaseId }));
  const original = structuredClone(storage.data.get('ledger'));
  const env = { ...firstEnv, ...secondVars };
  const calls = [];
  let object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: name => { assert.equal(name, 'guide-budget-v1'); return name; },
    get: () => ({ fetch: r => object.fetch(r) }) };
  const handler = () => createProductionGuideHandler({ fetchImpl: transport ?? fakeAssistantFetch(calls) });
  return { storage, env, calls, original, handler, recreate() { object = new GuideBudget({ storage }, env); } };
}

test('second allowance adds exactly one concurrent reservation to original history, across restart/day/expiry renewal', async () => {
  const s = await setup();
  const results = await Promise.all(Array.from({ length: 6 }, (_, i) => s.handler()(request('192.0.2.' + (i + 1)), s.env)));
  const values = await Promise.all(results.map(r => r.json()));
  assert.equal(values.filter(v => v.status === 'answered').length, 1); assert.equal(s.calls.length, 1);
  const ledger = s.storage.data.get('ledger');
  assert.equal(ledger.lifetimeAttempts, s.original.lifetimeAttempts + 1);
  assert.equal(ledger.lifetimeSpent, s.original.lifetimeSpent + 612700);
  assert.equal(ledger.dailyCalls, s.original.dailyCalls + 1);
  ledger.day--; ledger.minute--;
  s.env.GUIDE_STAGING_TEST_EXPIRES_AT = new Date(Date.now() + 10 * 60000).toISOString(); s.recreate();
  assert.notEqual((await (await s.handler()(request('192.0.2.99'), s.env)).json()).status, 'answered');
  assert.equal(s.calls.length, 1); assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 2);
  assert.equal(s.storage.data.get('ledger').lifetimeSpent, 1225400);
});

for (const [name, change] of [
  ['missing ledger', null], ['no first attempt', { lifetimeAttempts: 0, lifetimeSpent: 0 }],
  ['incorrect prior reservation', { lifetimeAttempts: 1, lifetimeSpent: 1 }],
  ['missing attempt counter', { lifetimeAttempts: undefined }],
  ['already used second attempt', { lifetimeAttempts: 2, lifetimeSpent: 1225400 }],
  ['unexpected extra history', { lifetimeAttempts: 3, lifetimeSpent: 1838100 }]
]) test('second reserve fails closed without rewriting unexpected history: ' + name, async () => {
  const s = await setup();
  if (change === null) s.storage.data.delete('ledger'); else Object.assign(s.storage.data.get('ledger'), change);
  const before = structuredClone(s.storage.data.get('ledger'));
  const object = new GuideBudget({ storage: s.storage }, s.env);
  assert.equal((await object.fetch(budgetRequest('reserve', { client: 'b'.repeat(64), operation: 'web_search' }))).status, 429);
  assert.deepEqual(s.storage.data.get('ledger'), before); assert.equal(s.calls.length, 0);
});

for (const status of [302, 401, 429, 500]) test('second provider ' + status + ' consumes only the second allowance without refund/retry', async () => {
  let calls = 0;
  const s = await setup(async (url, init) => { calls++; assert.equal(init.redirect, 'manual');
    return new Response('private-response-must-not-escape', { status }); });
  assert.equal((await (await s.handler()(request(), s.env)).json()).status, 'unavailable');
  s.recreate(); await s.handler()(request('192.0.2.2'), s.env);
  assert.equal(calls, 1); assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 2);
  assert.equal(s.storage.data.get('ledger').lifetimeSpent, 1225400);
});

test('second search citation failure is diagnostic, consumes its reservation and does not retry', async () => {
  const calls = [], fake = fakeAssistantFetch(calls);
  const s = await setup(async (url, init) => { const value = await (await fake(url, init)).json();
    value.output[1].content[0].annotations = []; return new Response(JSON.stringify(value)); });
  const result = await (await s.handler()(request(), s.env)).json();
  assert.equal(result.status, 'unavailable'); assert.equal(result.diagnostic.category, 'search_citation_invalid');
  await s.handler()(request('192.0.2.2'), s.env); assert.equal(calls.length, 1);
  assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 2);
});

test('second admission never initializes a missing original ledger', async () => {
  const s = await setup(); s.storage.data.delete('ledger');
  const result = await s.handler()(request(), s.env);
  assert.equal(result.status, 429); assert.equal((await result.json()).error.code, 'rate_limited');
  assert.equal(s.storage.data.size, 0); assert.equal(s.calls.length, 0);
});

for (const change of [{ GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1' }, { GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '3' },
  { GUIDE_DAILY_BUDGET_MICRO_USD: '612700' }, { GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000' },
  { GUIDE_STAGING_TEST_EXPIRES_AT: new Date(0).toISOString() },
  { GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() }]) {
  test('second profile rejects unsafe cap/expiry: ' + JSON.stringify(change), async () => {
    const s = await setup(); Object.assign(s.env, change);
    assert.throws(() => checkStagingSearchTest(s.env));
    assert.equal((await s.handler()(request(), s.env)).status, 503);
    assert.deepEqual(s.storage.data.get('ledger'), s.original); assert.equal(s.calls.length, 0);
  });
}

test('second profile rejects other questions and disabled rollback without consuming history', async () => {
  const s = await setup();
  assert.equal((await s.handler()(request('192.0.2.1', 'What is the folding machine?'), s.env)).status, 400);
  s.env.GUIDE_ENABLED = '0';
  Object.defineProperty(s.env, 'OPENAI_API_KEY', { get() { assert.fail('No secret read while disabled'); } });
  assert.equal((await s.handler()(request(), s.env)).status, 503);
  assert.deepEqual(s.storage.data.get('ledger'), s.original); assert.equal(s.calls.length, 0);
});

test('second deployment preflight requires native fix, second guard, original namespace and both secrets', () => {
  const base = { hasSecondSearchGuard: true, providerManualRedirects: true, hasPlaintextCredentialBinding: false,
    durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: GUIDE_CF_BUDGET_NAMESPACE }],
    secretNames: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET'] };
  assert.doesNotThrow(() => requireSecondSearchReady(base));
  for (const change of [{ hasSecondSearchGuard: false }, { providerManualRedirects: false },
    { hasPlaintextCredentialBinding: true }, { secretNames: ['OPENAI_API_KEY'] },
    { durableBinding: [{ ...base.durableBinding[0], namespaceId: 'new-namespace' }] }]) {
    assert.throws(() => requireSecondSearchReady({ ...base, ...change }));
  }
});
