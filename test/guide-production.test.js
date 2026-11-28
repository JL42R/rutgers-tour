import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { createProductionGuideHandler, PRODUCTION_TOUR_ORIGIN } from '../worker/src/production-guide.js';

class MemoryStorage {
  constructor() { this.data = new Map(); this.queue = Promise.resolve(); }
  transaction(fn) {
    const task = this.queue.then(() => fn({
      get: async key => structuredClone(this.data.get(key)),
      put: async (key, value) => { this.data.set(key, structuredClone(value)); }
    }));
    this.queue = task.then(() => {}, () => {}); return task;
  }
}
function envAndStorage(change = {}) {
  const storage = new MemoryStorage();
  const env = { GUIDE_ENABLED: '1', GUIDE_OPENAI_MODEL: 'fake-test-model', OPENAI_API_KEY: 'fake-placeholder-not-real',
    GUIDE_ANSWER_MODE: 'canonical', GUIDE_RELEASE_KNOWLEDGE_VERSION: 'test-release-only',
    GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-for-automated-tests-only',
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '1000000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '1000000', ...change };
  const object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: name => { assert.equal(name, 'guide-budget-v1'); return name; },
    get: () => ({ fetch: request => object.fetch(request) }) };
  return { storage, env, object };
}
function budgetRequest(path, data = { client: 'a'.repeat(64) }) {
  return new Request('https://internal' + path, { method: 'POST', body: JSON.stringify(data) });
}
async function reserve(s, client = 'a'.repeat(64)) {
  const response = await s.object.fetch(budgetRequest('/reserve', { client }));
  return { status: response.status, body: await response.json() };
}
async function release(s, leaseId) { await s.object.fetch(budgetRequest('/release', { leaseId })); }

function testOnlyReleasedFixture() {
  // A fictional test document, never a promotion of real Rutgers draft facts.
  const raw = JSON.parse(readFileSync(new URL('../knowledge/core-guide.fixture.v1.json', import.meta.url), 'utf8'));
  raw.contentClassification = 'production'; raw.knowledgeVersion = 'test-release-only';
  for (const type of ['sources', 'topics', 'facts']) raw[type] = raw[type].filter(r => r.status === 'approved');
  raw.specialists = []; raw.zones = [];
  for (const t of raw.topics) { t.specialistIds = []; t.destinationZoneIds = []; }
  for (const f of raw.facts) { f.relatedSpecialistIds = []; f.relatedDestinationZoneIds = []; }
  return raw;
}
function request({ origin = PRODUCTION_TOUR_ORIGIN, method = 'POST', path = '/guide', question = 'How do folded machines move?', ip = '192.0.2.1', headers = {} } = {}) {
  return new Request('https://guide.example.test' + path, { method,
    headers: { ...(origin === null ? {} : { Origin: origin }), 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...headers },
    ...(method === 'POST' ? { body: JSON.stringify({ schemaVersion: '1.1', requestId: 'production-test', question,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }) } : {}) });
}
function fakeResponse(init) {
  const payload = JSON.parse(init.body);
  const data = JSON.parse(payload.input[1].content[0].text.slice('Use this JSON data only:\n'.length));
  return new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: JSON.stringify({ answerText: 'Discard this invented prose.', supported: true,
      topicId: data.topicId, usedFactIds: data.allowedFactIds }) }] }] }));
}

test('durable reservations serialize concurrent isolates and retain usage after object recreation', async () => {
  const s = envAndStorage();
  const results = await Promise.all(Array.from({ length: 12 }, () => reserve(s)));
  assert.equal(results.filter(r => r.body.allowed).length, 2);
  let ledger = s.storage.data.get('ledger'); assert.equal(ledger.lifetimeAttempts, 2);
  for (const lease of ledger.leases) await release(s, lease.id);
  s.object = new GuideBudget({ storage: s.storage }, s.env);
  assert.equal((await reserve(s)).body.allowed, true);
  ledger = s.storage.data.get('ledger'); assert.equal(ledger.lifetimeAttempts, 3); assert.ok(ledger.lifetimeSpent > 0);
});

test('failed calls remain charged, lifetime spending cannot be reset by a new client or isolate', async () => {
  const s = envAndStorage({ GUIDE_LIFETIME_BUDGET_MICRO_USD: '40000' });
  const first = await reserve(s); assert.equal(first.body.allowed, true); await release(s, first.body.leaseId);
  s.object = new GuideBudget({ storage: s.storage }, s.env);
  assert.equal((await reserve(s, 'b'.repeat(64))).status, 429);
  assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 1);
});

test('unreviewed pricing fails closed and budget decisions do not echo configuration', async () => {
  const s = envAndStorage({ GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: undefined });
  const result = await reserve(s); assert.equal(result.status, 503); assert.deepEqual(result.body, { allowed: false });
});

test('durable per-client admission and provider limits also survive object reconstruction', async () => {
  const s = envAndStorage();
  for (let i = 0; i < 8; i++) assert.equal((await s.object.fetch(budgetRequest('/admit'))).status, 200);
  s.object = new GuideBudget({ storage: s.storage }, s.env);
  assert.equal((await s.object.fetch(budgetRequest('/admit'))).status, 429);
  for (let i = 0; i < 4; i++) { const r = await reserve(s); assert.equal(r.status, 200); await release(s, r.body.leaseId); }
  assert.equal((await reserve(s)).status, 429);
});

test('day/minute rollover releases only rolling limits and never lifetime spending', async () => {
  const s = envAndStorage(); const r = await reserve(s); await release(s, r.body.leaseId);
  const ledger = s.storage.data.get('ledger'); ledger.day--; ledger.minute--; ledger.dailyCalls = 100;
  ledger.dailySpent = 999999; ledger.clients = { ['a'.repeat(64)]: { admissions: 8, calls: 4 } };
  const previous = ledger.lifetimeSpent;
  assert.equal((await reserve(s)).status, 200);
  assert.ok(s.storage.data.get('ledger').lifetimeSpent > previous);
  assert.equal(s.storage.data.get('ledger').dailyCalls, 1);
});

test('expired leases cannot lock the guide permanently after a crashed isolate', async () => {
  const s = envAndStorage(); await reserve(s); await reserve(s);
  s.storage.data.get('ledger').leases.forEach(l => { l.expiresAt = 0; });
  assert.equal((await reserve(s, 'b'.repeat(64))).status, 200);
});

test('production flag and missing release version prevent credentials, budget access and HTTP', async () => {
  const handler = createProductionGuideHandler({ fetchImpl() { assert.fail('No network.'); } });
  const env = { GUIDE_ENABLED: '0', get OPENAI_API_KEY() { assert.fail('No key access.'); } };
  assert.equal((await handler(request(), env)).status, 503);
  env.GUIDE_ENABLED = '1'; const response = await handler(request(), env);
  assert.equal((await response.json()).error.code, 'knowledge_not_released');
});

test('production accepts exactly the Pages origin and checks preflight method and headers', async () => {
  const handler = createProductionGuideHandler(); const env = { GUIDE_ENABLED: '0' };
  for (const origin of [null, '*', 'null', 'http://jl42r.github.io', 'https://jl42r.github.io.attacker.example', 'https://jl42r.github.io/rutgers-tour']) {
    const response = await handler(request({ origin }), env); assert.equal(response.status, 403);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  }
  const res = await handler(request({ method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } }), env);
  assert.equal(res.status, 204); assert.equal(res.headers.get('Access-Control-Allow-Origin'), PRODUCTION_TOUR_ORIGIN);
  assert.equal((await handler(request({ method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'DELETE' } }), env)).status, 403);
  for (const path of ['/guide-search', '/guide?enabled=1', '/admin']) assert.equal((await handler(request({ path }), env)).status, 404);
});

test('production composition reserves before fake provider HTTP and never returns a credential or model prose', async () => {
  const s = envAndStorage(); let calls = 0;
  const handler = createProductionGuideHandler({ knowledge: testOnlyReleasedFixture(), fetchImpl: async (endpoint, init) => {
    calls++; assert.equal(s.storage.data.get('ledger').lifetimeAttempts, calls);
    assert.equal(endpoint, 'https://api.openai.com/v1/responses'); return fakeResponse(init);
  } });
  const response = await handler(request(), s.env); assert.equal(response.status, 200);
  const body = await response.json(); assert.equal(body.outcome, 'answered'); assert.equal(calls, 1);
  assert.ok(!JSON.stringify(body).includes(s.env.OPENAI_API_KEY)); assert.ok(!body.answerText.includes('invented prose'));
  const stored = JSON.stringify([...s.storage.data.values()]);
  assert.ok(!stored.includes('192.0.2.1')); assert.ok(!stored.includes('How do folded machines')); assert.ok(!stored.includes(s.env.OPENAI_API_KEY));
  assert.equal(s.storage.data.get('ledger').leases.length, 0);
});

test('production rate/spending controls cannot be bypassed by reconstructing the runtime', async () => {
  const s = envAndStorage({ GUIDE_LIFETIME_BUDGET_MICRO_USD: '40000' }); let calls = 0;
  for (let i = 0; i < 3; i++) {
    const handle = createProductionGuideHandler({ knowledge: testOnlyReleasedFixture(), fetchImpl: async (endpoint, init) => { calls++; return fakeResponse(init); } });
    const response = await handle(request({ ip: `192.0.2.${i + 1}` }), s.env);
    assert.equal(response.status, i === 0 ? 200 : 503);
  }
  assert.equal(calls, 1);
});

test('storage outages and unreleased/synthetic knowledge fail closed before provider HTTP', async () => {
  const raw = testOnlyReleasedFixture(); const s = envAndStorage();
  s.env.GUIDE_BUDGET.get = () => ({ fetch() { throw new Error('private storage failure'); } });
  const handle = createProductionGuideHandler({ knowledge: raw, fetchImpl() { assert.fail('No provider call.'); } });
  assert.equal((await handle(request(), s.env)).status, 429);
  raw.contentClassification = 'synthetic_fixture';
  const body = await (await handle(request(), s.env)).json(); assert.equal(body.error.code, 'knowledge_not_released');
});

test('even an unrelated draft source prevents a production manifest release', async () => {
  const raw = testOnlyReleasedFixture(); const s = envAndStorage();
  raw.sources.push({ ...raw.sources[0], id: 'source-unreleased-extra', status: 'draft', approval: null });
  const handle = createProductionGuideHandler({ knowledge: raw, fetchImpl() { assert.fail('No provider call.'); } });
  const body = await (await handle(request(), s.env)).json(); assert.equal(body.error.code, 'knowledge_not_released');
  assert.equal(s.storage.data.size, 0);
});

test('public deployment config remains unrouted and disabled with reviewed model and no plaintext secrets', () => {
  const config = JSON.parse(readFileSync(new URL('../worker/wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.workers_dev, false); assert.equal(config.preview_urls, false); assert.equal(config.routes, undefined);
  assert.equal(config.main, 'src/public-guide.js'); assert.equal(config.vars.GUIDE_PUBLIC_MODE, 'turnstile-v1');
  assert.equal(config.account_id, 'e098ee5f6ce13cd7dc6ad6630c286a82');
  assert.equal(config.vars.GUIDE_ENABLED, '0'); assert.equal(config.vars.GUIDE_OPENAI_MODEL, 'gpt-5.4-mini-2026-03-17');
  assert.equal(config.vars.OPENAI_API_KEY, undefined); assert.equal(config.vars.GUIDE_ENABLE_WEB_SEARCH, '0');
  assert.equal(config.vars.GUIDE_TURNSTILE_SECRET_KEY, undefined); assert.equal(config.vars.GUIDE_CLIENT_HASH_SECRET, undefined);
});
