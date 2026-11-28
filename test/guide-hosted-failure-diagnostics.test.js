import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { SEARCH_MODEL } from '../worker/src/guide-search-profile.js';
import { STAGING_SEARCH_TEST, STAGING_SEARCH_QUESTION, STAGING_GUIDE_HOST } from '../worker/src/guide-staging-test.js';
import { GuideMemoryStorage, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';
import { requestOneGuideCloudflareSearch } from '../dev/guide-cloudflare-test-client.js';
import { safeHostedDiagnostic } from '../dev/guide-hosted-diagnostics.js';

const privateMarker = 'private-cookie-key-header-body-marker';
const cookie = 'private.jwt.signature';
function runtime(fetchImpl) {
  const records = [];
  const r = createGuideRuntime({ knowledge, retrievalProfile, enableWebSearch: true, model: SEARCH_MODEL,
    allowedOrigins: ['https://jl42r.github.io'], getApiKey: () => privateMarker, fetchImpl,
    requestTimeoutMs: 10, onProviderDiagnostic: record => records.push(record) });
  return { records, r };
}
for (const [status, category] of [[400, 'request_rejected'], [401, 'authentication_failed'], [403, 'access_denied'],
  [429, 'rate_or_quota_limited'], [500, 'upstream_error']]) test('search reports upstream ' + status + ' with fixed metadata only', async () => {
  let calls = 0;
  const s = runtime(async () => { calls++; return new Response(privateMarker, { status, headers: { 'X-Request-ID': privateMarker } }); });
  const result = await s.r.searchPublicInformation({ question: STAGING_SEARCH_QUESTION, consent: true });
  assert.equal(result.status, 'unavailable'); assert.equal(calls, 1);
  assert.deepEqual(s.records, [{ event: 'guide_provider_failure', operation: 'search', category, upstreamStatus: status }]);
  assert.ok(!JSON.stringify(s.records).includes(privateMarker));
});
for (const [name, change, category] of [
  ['missing trace', v => { v.output.shift(); }, 'search_trace_invalid'],
  ['missing citations', v => { v.output[1].content[0].annotations = []; }, 'search_citation_invalid'],
  ['unsafe text', v => { v.output[1].content[0].text = '<script>' + privateMarker + '</script>'; }, 'search_output_unsafe']
]) test('search distinguishes ' + name + ' without weakening validation', async () => {
  const fake = fakeAssistantFetch();
  const s = runtime(async (url, init) => { const v = await (await fake(url, init)).json(); change(v); return new Response(JSON.stringify(v)); });
  assert.equal((await s.r.searchPublicInformation({ question: STAGING_SEARCH_QUESTION, consent: true })).status, 'unavailable');
  assert.equal(s.records.at(-1).category, category); assert.equal(s.records.at(-1).upstreamStatus, 200);
  assert.ok(!JSON.stringify(s.records).includes(privateMarker));
});
for (const [name, fetchImpl, category, status] of [
  ['timeout', () => new Promise(() => {}), 'timeout', null],
  ['network', async () => { throw new Error(privateMarker); }, 'network_error', null],
  ['invalid JSON', async () => new Response(privateMarker), 'invalid_json', 200],
  ['incomplete response', async () => new Response(JSON.stringify({ status: 'incomplete', output: [] })), 'incomplete_response', 200]
]) test('search distinguishes ' + name + ' safely', async () => {
  const s = runtime(fetchImpl);
  assert.equal((await s.r.searchPublicInformation({ question: STAGING_SEARCH_QUESTION, consent: true })).status, 'unavailable');
  assert.equal(s.records.at(-1).category, category); assert.equal(s.records.at(-1).upstreamStatus, status);
});

for (const [name, response, category, status, workerCode] of [
  ['Access redirect', () => new Response(privateMarker, { status: 302, headers: { Location: 'https://login.example.test/' + privateMarker } }), 'access_redirect', 302, null],
  ['Access HTML denial', () => new Response(privateMarker, { status: 403, headers: { 'Content-Type': 'text/html' } }), 'access_denied', 403, null],
  ['Worker rate limit', () => new Response(JSON.stringify({ error: { code: 'rate_limited', message: privateMarker } }), { status: 429 }), 'worker_rejected', 429, 'rate_limited'],
  ['Worker unavailable', () => new Response(JSON.stringify({ kind: 'live_web', status: 'unavailable', answerText: privateMarker })), 'worker_search_unavailable', 200, null],
  ['invalid body', () => new Response(privateMarker), 'response_not_json', 200, null]
]) test('hosted failure identifies ' + name + ' without headers, bodies or retry', async () => {
  let calls = 0; const records = [];
  await assert.rejects(requestOneGuideCloudflareSearch({ cookie, fetchImpl: async () => { calls++; return response(); },
    onDiagnostic: d => records.push(d) }), error => {
    assert.equal(error.diagnostic.category, category); assert.equal(error.diagnostic.httpStatus, status);
    assert.equal(error.diagnostic.workerCode, workerCode); assert.ok(!JSON.stringify(error).includes(privateMarker)); return true;
  });
  assert.equal(calls, 1); assert.equal(records.at(-1).category, category);
  assert.ok(!JSON.stringify(records).includes(privateMarker)); assert.ok(!JSON.stringify(records).includes(cookie));
});

test('failed hosted result writes a safe diagnostic artifact through the real client callback', async () => {
  const file = 'tmp/guide-hosted-diagnostic-mock-' + randomUUID() + '.json';
  await assert.rejects(requestOneGuideCloudflareSearch({ cookie, fetchImpl: async () => new Response(JSON.stringify({
    kind: 'live_web', status: 'unavailable', answerText: privateMarker,
    diagnostic: { operation: 'search', category: 'authentication_failed', upstreamStatus: 401, requestHeaders: privateMarker } })),
  onDiagnostic: d => writeFileSync(file, JSON.stringify({ mode: 'mock_regression', diagnostic: d })) }));
  const text = readFileSync(file, 'utf8'), value = JSON.parse(text);
  assert.equal(value.diagnostic.provider.category, 'authentication_failed'); assert.equal(value.diagnostic.provider.upstreamStatus, 401);
  assert.ok(!text.includes(privateMarker)); assert.ok(!text.includes(cookie)); assert.ok(!text.includes('requestHeaders'));
});
test('unknown error fields cannot become diagnostic content', () => {
  const value = safeHostedDiagnostic({ phase: privateMarker, category: privateMarker, workerCode: privateMarker,
    webStatus: privateMarker, message: privateMarker, provider: { operation: privateMarker, category: privateMarker,
      upstreamStatus: privateMarker, body: privateMarker } });
  assert.ok(!JSON.stringify(value).includes(privateMarker));
  assert.equal(value.provider.category, 'unknown_failure');
});

test('one-shot provider error and durable exhaustion are distinguishable while normal responses stay generic', async () => {
  let calls = 0; const storage = new GuideMemoryStorage();
  const env = { GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_OPENAI_MODEL: SEARCH_MODEL,
    GUIDE_RELEASE_KNOWLEDGE_VERSION: knowledge.knowledgeVersion, GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-private-key-at-least-32-characters',
    OPENAI_API_KEY: privateMarker, GUIDE_ANSWER_MODE: 'grounded', GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000',
    GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000', GUIDE_DAILY_BUDGET_MICRO_USD: '612700', GUIDE_LIFETIME_BUDGET_MICRO_USD: '612700',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1', GUIDE_STAGING_TEST_MODE: STAGING_SEARCH_TEST,
    GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 9 * 60000).toISOString() };
  const object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => n, get: () => ({ fetch: r => object.fetch(r) }) };
  const handle = createProductionGuideHandler({ fetchImpl: async () => { calls++; return new Response(privateMarker, { status: 401 }); } });
  const req = () => new Request('https://' + STAGING_GUIDE_HOST + '/guide-assist', { method: 'POST', headers: {
    Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'diagnostic-fake-test', question: STAGING_SEARCH_QUESTION,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) });
  const first = await (await handle(req(), env)).json();
  assert.equal(first.diagnostic.category, 'authentication_failed'); assert.equal(first.diagnostic.upstreamStatus, 401);
  const second = await (await handle(req(), env)).json();
  assert.equal(second.diagnostic.category, 'durable_limit'); assert.equal(calls, 1);
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 1); assert.equal(storage.data.get('ledger').lifetimeSpent, 612700);
  assert.ok(!JSON.stringify([first, second]).includes(privateMarker));
});
