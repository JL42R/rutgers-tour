import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { STAGING_GUIDE_HOST, STAGING_SEARCH_TEST, STAGING_SEARCH_QUESTION, checkStagingSearchTest } from '../worker/src/guide-staging-test.js';
import { SEARCH_MODEL } from '../worker/src/guide-search-profile.js';
import { GuideMemoryStorage, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';
import { probeGuideCloudflareAccess, requestOneGuideCloudflareSearch, guideCloudflareSearchHtml } from '../dev/guide-cloudflare-test-client.js';
import { requireDisabledGuideStaging } from '../dev/guide-cloudflare-admin.js';

function setup(change = {}, transport) {
  const calls = [], storage = new GuideMemoryStorage();
  const env = { GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_ANSWER_MODE: 'grounded',
    GUIDE_OPENAI_MODEL: SEARCH_MODEL, GUIDE_RELEASE_KNOWLEDGE_VERSION: 'core-production-2026-11-28-v1',
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    GUIDE_DAILY_BUDGET_MICRO_USD: '612700', GUIDE_LIFETIME_BUDGET_MICRO_USD: '612700',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1', GUIDE_STAGING_TEST_MODE: STAGING_SEARCH_TEST,
    GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 9 * 60000).toISOString(),
    OPENAI_API_KEY: 'fake-only-never-real', GUIDE_CLIENT_HASH_SECRET: 'fake-test-hash-secret-at-least-thirty-two-characters', ...change };
  let object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: name => { assert.equal(name, 'guide-budget-v1'); return name; },
    get: () => ({ fetch: req => object.fetch(req) }) };
  const handler = () => createProductionGuideHandler({ fetchImpl: transport ?? fakeAssistantFetch(calls) });
  return { calls, storage, env, handler, recreate() { object = new GuideBudget({ storage }, env); } };
}
function request({ question = STAGING_SEARCH_QUESTION, consent = true, host = STAGING_GUIDE_HOST,
  path = '/guide-assist', context = {}, origin = 'https://jl42r.github.io', ip = '192.0.2.1' } = {}) {
  return new Request('https://' + host + path, { method: 'POST', headers: { Origin: origin,
    'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify({ request: {
      schemaVersion: '1.1', requestId: 'one-shot-fake-test', question,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [], ...context } }, webConsent: consent }) });
}

test('one-shot real-release search permits one provider HTTP attempt globally across concurrent isolates and restarts', async () => {
  const s = setup();
  const responses = await Promise.all(Array.from({ length: 6 }, (_, i) => s.handler()(request({ ip: '192.0.2.' + (i + 1) }), s.env)));
  const values = await Promise.all(responses.map(r => r.json()));
  assert.equal(values.filter(v => v.status === 'answered').length, 1); assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].tools[0].type, 'web_search'); assert.equal(s.calls[0].max_tool_calls, 1);
  assert.deepEqual(s.calls[0].tools[0].filters.allowed_domains, ['rutgers.edu']);
  const ledger = s.storage.data.get('ledger');
  assert.equal(ledger.lifetimeAttempts, 1); assert.equal(ledger.lifetimeSpent, 612700);
  ledger.day--; ledger.minute--; s.recreate();
  assert.notEqual((await (await s.handler()(request({ ip: '192.0.2.99' }), s.env)).json()).status, 'answered');
  assert.equal(s.calls.length, 1); assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 1);
});

for (const status of [401, 429, 500]) test('one-shot upstream ' + status + ' consumes its durable attempt without retry/refund', async () => {
  let calls = 0; const s = setup({}, async () => { calls++; return new Response('private-provider-marker', { status }); });
  const first = await (await s.handler()(request(), s.env)).json(); assert.equal(first.status, 'unavailable');
  assert.ok(!JSON.stringify(first).includes('private-provider-marker')); s.recreate();
  await s.handler()(request({ ip: '192.0.2.2' }), s.env);
  assert.equal(calls, 1); assert.equal(s.storage.data.get('ledger').lifetimeSpent, 612700);
});

for (const change of [
  { GUIDE_STAGING_TEST_EXPIRES_AT: 'invalid' }, { GUIDE_STAGING_TEST_EXPIRES_AT: new Date(0).toISOString() },
  { GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() },
  { GUIDE_STAGING_TEST_MODE: 'unknown' }, { GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '2' },
  { GUIDE_DAILY_BUDGET_MICRO_USD: '1000000' }, { GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000' }
]) test('unsafe or expired one-shot configuration fails closed: ' + Object.keys(change)[0] + '=' + Object.values(change)[0], async () => {
  const s = setup(change); const response = await s.handler()(request(), s.env);
  assert.equal(response.status, 503); assert.equal(s.calls.length, 0); assert.equal(s.storage.data.size, 0);
});

for (const change of [ { question: 'What is the folding machine?' }, { consent: false }, { path: '/guide' },
  { host: 'production.example.test' }, { origin: 'https://foreign.example.test' },
  { context: { topicIds: ['continuous-sheet-folding'] } } ]) test('one-shot rejects non-test request before admission: ' + JSON.stringify(change), async () => {
  const s = setup(); const response = await s.handler()(request(change), s.env);
  assert.ok([400, 403].includes(response.status)); assert.equal(s.calls.length, 0); assert.equal(s.storage.data.size, 0);
});

test('disabled rollback wins even if a stale test marker remains, without reading credentials', async () => {
  const s = setup({ GUIDE_ENABLED: '0' }); Object.defineProperty(s.env, 'OPENAI_API_KEY', { get() { assert.fail('No credential access'); } });
  assert.equal((await s.handler()(request(), s.env)).status, 503); assert.equal(s.calls.length, 0);
  assert.equal(checkStagingSearchTest({}), false);
});

test('staff Access probe keeps browser preflight cookieless and checks the disabled authenticated POST', async () => {
  const calls = [];
  const result = await probeGuideCloudflareAccess({ cookie: 'fake.jwt.signature', fetchImpl: async (url, init) => {
    calls.push({ url, init });
    return init.method === 'OPTIONS' ? new Response(null, { status: 403 }) :
      new Response(JSON.stringify({ error: { code: 'guide_disabled' } }), { status: 503 });
  } });
  assert.equal(result.authenticatedWorkerReached, true); assert.equal(result.browserCorsReady, false);
  assert.equal(calls[0].init.headers.Cookie, undefined); assert.equal(calls[1].init.headers.Cookie, 'CF_Authorization=fake.jwt.signature');
  assert.ok(calls.every(c => c.url === 'https://' + STAGING_GUIDE_HOST + '/guide-assist'));
});

test('hosted client sends one exact question, projects public fields and renders safe clickable Rutgers sources', async () => {
  let calls = 0;
  const result = await requestOneGuideCloudflareSearch({ cookie: 'fake.jwt.signature', fetchImpl: async (url, init) => {
    calls++; assert.equal(init.redirect, 'manual'); assert.equal(JSON.parse(init.body).request.question, STAGING_SEARCH_QUESTION);
    return new Response(JSON.stringify({ kind: 'live_web', status: 'answered', answerText: '<script>simulation</script>',
      retrievedAt: new Date().toISOString(), citations: [{ title: 'Official calendar <simulation>', url: 'https://scheduling.rutgers.edu/academic-calendar/' }],
      arbitrarySecretField: 'never-persist' }));
  } });
  assert.equal(calls, 1); assert.ok(!JSON.stringify(result).includes('never-persist'));
  const html = guideCloudflareSearchHtml(result); assert.ok(!html.includes('<script>'));
  assert.match(html, /href="https:\/\/scheduling\.rutgers\.edu\/academic-calendar\/"/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test('hosted client rejects missing/foreign citations, Access redirects and non-answers without retry', async () => {
  for (const result of [ { kind: 'live_web', status: 'unavailable' },
    { kind: 'live_web', status: 'answered', answerText: 'x', retrievedAt: new Date().toISOString(), citations: [] },
    { kind: 'live_web', status: 'answered', answerText: 'x', retrievedAt: new Date().toISOString(),
      citations: [{ title: 'Bad', url: 'https://rutgers.edu.attacker.example' }] } ]) {
    let calls = 0;
    await assert.rejects(requestOneGuideCloudflareSearch({ cookie: 'fake.jwt.signature', fetchImpl: async () => {
      calls++; return new Response(JSON.stringify(result));
    } })); assert.equal(calls, 1);
  }
  let redirects = 0;
  await assert.rejects(requestOneGuideCloudflareSearch({ cookie: 'fake.jwt.signature', fetchImpl: async () => {
    redirects++; return new Response('Access login', { status: 302, headers: { Location: 'https://login.example.test' } });
  } })); assert.equal(redirects, 1);
});

test('secret-upload preflight rejects enabled flags, plaintext secrets, pending versions and incomplete rollout', () => {
  const base = { accountSubdomain: 'hhe7', routeEnabled: true, previewsEnabled: false, hasPlaintextCredentialBinding: false,
    vars: { GUIDE_ENABLED: '0', GUIDE_ENABLE_WEB_SEARCH: '0', GUIDE_RELEASE_KNOWLEDGE_VERSION: 'test-release' },
    releaseVersion: 'test-release', durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget' }],
    deployedKnowledgeMatches: true, approvedFacts: 116, latestVersion: 'active', activeVersions: [{ version_id: 'active', percentage: 100 }] };
  assert.doesNotThrow(() => requireDisabledGuideStaging(base));
  for (const change of [{ vars: { ...base.vars, GUIDE_ENABLED: '1' } }, { vars: { ...base.vars, GUIDE_ENABLE_WEB_SEARCH: '1' } },
    { hasPlaintextCredentialBinding: true }, { latestVersion: 'unreviewed-pending-version' }, { previewsEnabled: true },
    { activeVersions: [{ version_id: 'active', percentage: 50 }] }, { deployedKnowledgeMatches: false }, { durableBinding: [] }]) {
    assert.throws(() => requireDisabledGuideStaging({ ...base, ...change }));
  }
});
