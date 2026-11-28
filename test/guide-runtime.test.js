import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { createLocalGuideServer, localOpenAIConfiguration, LOCAL_TOUR_ORIGIN,
  LOCAL_GUIDE_PORT, LOCAL_GUIDE_LIVE_PORT } from '../dev/guide-local-server.js';
import { retrievalQualityFixture } from '../test-support/guide-retrieval-quality-fixture.js';

const origin = LOCAL_TOUR_ORIGIN;
const credential = 'runtime-test-placeholder-not-a-real-credential';
const fixtureText = readFileSync(new URL('../knowledge/core-guide.fixture.v1.json', import.meta.url), 'utf8');
const fixture = () => JSON.parse(fixtureText);
const tick = () => new Promise(resolve => setImmediate(resolve));
const originalFetch = globalThis.fetch;
let globalFetchCalls = 0;
globalThis.fetch = () => { globalFetchCalls++; throw new Error('Real network is forbidden in runtime tests.'); };
after(() => { globalThis.fetch = originalFetch; assert.equal(globalFetchCalls, 0); });

function body(question = 'How do folded machines move?') {
  return { schemaVersion: '1.1', requestId: 'runtime-test-001', question,
    temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } };
}

function request(value = body(), options = {}) {
  return new Request('http://127.0.0.1/guide', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...options.headers },
    body: typeof value === 'string' ? value : JSON.stringify(value), signal: options.signal
  });
}

function providerResponse(init, change = value => value) {
  const payload = JSON.parse(init.body);
  const supplied = JSON.parse(payload.input[1].content[0].text.slice('Use this JSON data only:\n'.length));
  const result = change({ answerText: 'Untrusted provider prose ' + credential, supported: true,
    topicId: supplied.topicId, usedFactIds: supplied.allowedFactIds });
  return new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message',
    role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(result) }] }] }));
}

function setup(overrides = {}) {
  const calls = [];
  let keyReads = 0;
  const options = { knowledge: fixture(), allowedOrigins: [origin], model: 'reviewed-test-model',
    getApiKey: () => { keyReads++; return credential; },
    fetchImpl: async (url, init) => { calls.push({ url, init }); return providerResponse(init); },
    ...overrides };
  return { options, calls, keyReads: () => keyReads, runtime: createGuideRuntime(options) };
}

async function outcome(runtime, value = body(), options) {
  const response = await runtime.handleRequest(request(value, options));
  return { status: response.status, body: await response.json(), headers: response.headers };
}

test('runtime constructs without credential access or network and preserves canonical answers and routes', async () => {
  const s = setup({ maxOutputTokens: 211, requestTimeoutMs: 1200 });
  assert.equal(s.keyReads(), 0); assert.equal(s.calls.length, 0);
  assert.deepEqual(Object.keys(s.runtime), ['handleRequest', 'handleAssistantRequest']); assert.ok(Object.isFrozen(s.runtime));
  const result = await outcome(s.runtime);
  assert.equal(result.status, 200); assert.equal(result.body.outcome, 'answered');
  assert.equal(result.body.answerText, fixture().facts[0].content);
  assert.equal(result.body.destinationZoneId, 'zone-imaginary-workshop');
  assert.equal(result.body.specialistNpcId, 'npc-folded-machines-guide');
  assert.deepEqual(result.body.factReferences, [{ factId: fixture().facts[0].id, sourceId: fixture().facts[0].sourceId }]);
  assert.equal(s.keyReads(), 1); assert.equal(s.calls.length, 1);
  const { url, init } = s.calls[0]; const payload = JSON.parse(init.body);
  assert.equal(url, 'https://api.openai.com/v1/responses');
  assert.equal(init.headers.Authorization, 'Bearer ' + credential);
  assert.equal(init.redirect, 'manual'); assert.equal(payload.model, 'reviewed-test-model');
  assert.equal(payload.max_output_tokens, 211); assert.equal(payload.store, false);
  assert.deepEqual(payload.tools, []); assert.equal(payload.text.format.strict, true);
  assert.ok(!JSON.stringify(result).includes(credential));
});

test('runtime rejects incomplete or unsafe configuration without echoing supplied values', () => {
  const base = setup().options;
  for (const change of [
    { getApiKey: undefined }, { fetchImpl: undefined }, { model: undefined }, { model: '' },
    { model: 'bad\n' + credential }, { apiKey: credential }, { knowledge: {} },
    { requestTimeoutMs: 0 }, { requestTimeoutMs: 30001 }, { maxOutputTokens: 1201 },
    { maxOutputTokens: null }, { allowedOrigins: [] }, { allowedOrigins: ['*'] },
    { allowedOrigins: ['https://user:password@example.test'] }, { allowedOrigins: ['http://remote.example.test'] },
    { allowedOrigins: ['https://tour.example.test/path'] }, { limits: null },
    { limits: { maxProviderRequests: Infinity } }, { limits: { maxRequestsPerMinute: 0 } },
    { limits: { maxConcurrentRequests: 5 } }, { limits: { unknown: 1 } }
  ]) {
    assert.throws(() => createGuideRuntime({ ...base, ...change }), error =>
      error instanceof TypeError && error.message === 'Guide runtime configuration is invalid.');
  }
});

test('missing, malformed and throwing credential accessors produce safe failures without HTTP', async () => {
  for (const getApiKey of [() => undefined, () => '', () => 'bad\r\nvalue',
    () => { throw new Error(credential); }]) {
    const s = setup({ getApiKey }); const result = await outcome(s.runtime);
    assert.equal(result.status, 503); assert.equal(s.calls.length, 0);
    assert.ok(!JSON.stringify(result).includes(credential));
    assert.equal(result.body.answerText, 'The guide is temporarily unavailable. Please try again.');
  }
});

test('runtime filters draft and retired knowledge and does not mutate the supplied document', async () => {
  const raw = fixture(); const before = JSON.stringify(raw); const s = setup({ knowledge: raw });
  for (const question of ['Tell me about cloud kites.', 'Tell me about clockwork coral.']) {
    const result = await outcome(s.runtime, body(question));
    assert.equal(result.body.outcome, 'unsupported'); assert.deepEqual(result.body.factReferences, []);
  }
  assert.equal(s.keyReads(), 0); assert.equal(s.calls.length, 0);
  await outcome(s.runtime);
  const projection = JSON.stringify(JSON.parse(s.calls[0].init.body));
  assert.ok(!projection.includes('fact-cloud-kites-color'));
  assert.ok(!projection.includes('fact-clockwork-coral'));
  assert.equal(JSON.stringify(raw), before);
});

test('an entirely draft, in-review or retired corpus cannot dispatch a provider request', async () => {
  for (const status of ['draft', 'in_review', 'retired']) {
    const raw = fixture();
    for (const field of ['sources', 'topics', 'facts', 'specialists', 'zones']) {
      for (const record of raw[field]) { record.status = status; record.approval = null; }
    }
    const s = setup({ knowledge: raw });
    assert.equal((await outcome(s.runtime)).body.outcome, 'unsupported');
    assert.equal(s.keyReads(), 0); assert.equal(s.calls.length, 0);
  }
});

test('Rutgers public shortlist stays draft-only, route-free and unavailable to approved retrieval', async () => {
  const knowledge = JSON.parse(readFileSync(new URL('../knowledge/rutgers-public.draft.v1.json', import.meta.url)));
  assert.equal(knowledge.facts.length, 8); assert.equal(knowledge.sources.length, 4);
  assert.deepEqual(knowledge.specialists, []); assert.deepEqual(knowledge.zones, []);
  for (const field of ['sources', 'topics', 'facts']) {
    for (const record of knowledge[field]) { assert.equal(record.status, 'draft'); assert.equal(record.approval, null); }
  }
  const s = setup({ knowledge });
  for (const topic of knowledge.topics) {
    const result = await outcome(s.runtime, body(topic.label));
    assert.equal(result.body.outcome, 'unsupported'); assert.deepEqual(result.body.factReferences, []);
  }
  assert.equal(s.keyReads(), 0); assert.equal(s.calls.length, 0);
});

test('invalid, oversized, unsupported, ambiguous, conflicting and foreign-origin questions bypass credentials', async () => {
  const q = retrievalQualityFixture(); const s = setup({ knowledge: q.knowledge, retrievalProfile: q.profile });
  for (const value of ['{', body(''), body('x'.repeat(301)), { ...body(), apiKey: credential },
    { ...body(), temporaryContext: { topicIds: ['not-approved'], specialistNpcIds: [], destinationZoneIds: [] } }]) {
    assert.equal((await outcome(s.runtime, value)).status, 400);
  }
  for (const [question, expected] of [['What is the weather tomorrow?', 'unsupported'],
    ['How do paper light patterns work?', 'clarify'], ['How long does the echo fountain repeat its note?', 'clarify']]) {
    assert.equal((await outcome(s.runtime, body(question))).body.outcome, expected);
  }
  assert.equal((await outcome(s.runtime, body(), { headers: { Origin: 'https://foreign.example.test' } })).status, 403);
  const noOrigin = request(); noOrigin.headers.delete('Origin');
  assert.equal((await s.runtime.handleRequest(noOrigin)).status, 403);
  assert.equal(s.keyReads(), 0); assert.equal(s.calls.length, 0);
});

test('production knowledge cannot acquire a fourth route and all three existing destinations still work', async () => {
  for (const zone of ['zone-imaginary-workshop', 'hallway', 'printing-room', 'project-studio']) {
    const raw = JSON.parse(fixtureText.replaceAll('zone-imaginary-workshop', zone)); raw.contentClassification = 'production';
    const s = setup({ knowledge: raw }); const result = await outcome(s.runtime);
    if (zone === 'zone-imaginary-workshop') {
      assert.equal(result.body.outcome, 'unsupported'); assert.equal(s.calls.length, 0);
    } else {
      assert.equal(result.body.outcome, 'answered'); assert.equal(result.body.destinationZoneId, zone);
    }
  }
});

test('invalid provider fact IDs and route fields cannot become visitor answers', async () => {
  for (const change of [r => ({ ...r, usedFactIds: ['fact-not-approved'] }),
    r => ({ ...r, destinationZoneId: 'fourth-zone' })]) {
    const s = setup({ fetchImpl: async (url, init) => providerResponse(init, change) });
    const result = await outcome(s.runtime);
    assert.equal(result.status, 503); assert.deepEqual(result.body.factReferences, []);
    assert.ok(!JSON.stringify(result).includes('fourth-zone'));
  }
});

test('provider HTTP failures, malformed bodies and transport exceptions never leak credentials or raw causes', async () => {
  for (const fetchImpl of [
    async () => new Response(credential, { status: 401 }), async () => new Response(credential, { status: 429 }),
    async () => new Response(credential, { status: 503 }), async () => new Response(credential),
    async () => { throw new Error(credential); }, async () => ({ status: 200, json: () => { throw credential; } })
  ]) {
    const s = setup({ fetchImpl }); const result = await outcome(s.runtime);
    assert.equal(result.status, 503); assert.equal(result.body.outcome, 'unavailable');
    assert.ok(!JSON.stringify(result).includes(credential));
    assert.deepEqual(result.body.factReferences, []);
  }
});

test('pre-cancellation bypasses credentials and cancellation reaches an in-flight transport', async () => {
  const pre = new AbortController(); pre.abort(); const initial = setup();
  assert.equal((await outcome(initial.runtime, body(), { signal: pre.signal })).status, 503);
  assert.equal(initial.keyReads(), 0); assert.equal(initial.calls.length, 0);
  let started; const dispatched = new Promise(resolve => { started = resolve; });
  let finish; let transportSignal;
  const s = setup({ fetchImpl: (url, init) => { transportSignal = init.signal; started();
    return new Promise(resolve => { finish = () => resolve(providerResponse(init)); }); } });
  const controller = new AbortController(); const pending = outcome(s.runtime, body(), { signal: controller.signal });
  await dispatched; controller.abort();
  assert.equal((await pending).status, 503); assert.equal(transportSignal.aborted, true);
  finish(); await tick();
});

test('outer timeout bounds credential lookup and prevents late transport dispatch', { timeout: 3000 }, async () => {
  let finish;
  const s = setup({ requestTimeoutMs: 40, getApiKey: () => new Promise(resolve => { finish = resolve; }) });
  const result = await outcome(s.runtime);
  assert.equal(result.status, 503); assert.equal(result.body.error.code, 'provider_timeout');
  finish(credential); await tick(); assert.equal(s.calls.length, 0);
});

test('a timed-out noncooperative body keeps its concurrency slot until the reader settles', { timeout: 3000 }, async () => {
  let streamController; let calls = 0; let wire;
  const s = setup({ requestTimeoutMs: 40, fetchImpl: async (url, init) => {
    calls++;
    if (calls > 1) return providerResponse(init);
    wire = await providerResponse(init).text();
    return new Response(new ReadableStream({ start(controller) { streamController = controller; } }));
  } });
  assert.equal((await outcome(s.runtime)).status, 503);
  assert.equal((await outcome(s.runtime)).status, 503); assert.equal(calls, 1);
  streamController.enqueue(new TextEncoder().encode(wire)); streamController.close(); await tick();
  assert.equal((await outcome(s.runtime)).body.outcome, 'answered'); assert.equal(calls, 2);
});

test('per-minute and lifetime attempt limits stop HTTP dispatch, including after failed attempts', async () => {
  for (const limits of [{ maxProviderRequests: 1 }, { maxRequestsPerMinute: 1 }]) {
    let calls = 0;
    const s = setup({ limits, fetchImpl: async () => { calls++; return new Response('{}', { status: 503 }); } });
    assert.equal((await outcome(s.runtime)).status, 503);
    assert.equal((await outcome(s.runtime)).status, 503); assert.equal(calls, 1);
  }
});

test('concurrent requests reserve provider slots atomically and release after completion', async () => {
  let started; const dispatched = new Promise(resolve => { started = resolve; }); let finish; let calls = 0;
  const s = setup({ fetchImpl: (url, init) => { calls++; started();
    return new Promise(resolve => { finish = () => resolve(providerResponse(init)); }); } });
  const first = outcome(s.runtime); await dispatched;
  assert.equal((await outcome(s.runtime)).status, 503); assert.equal(calls, 1);
  finish(); assert.equal((await first).body.outcome, 'answered');
  const next = outcome(s.runtime); await tick(); finish();
  assert.equal((await next).body.outcome, 'answered'); assert.equal(calls, 2);
});

function loopback(port, value = body()) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(value);
    const req = httpRequest({ hostname: '127.0.0.1', port, path: '/guide', method: 'POST', agent: false,
      headers: { Origin: origin, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, res => {
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('error', reject);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString()) }));
    });
    req.setTimeout(2000, () => req.destroy(new Error('Loopback timeout'))); req.on('error', reject); req.end(data);
  });
}

test('explicit local OpenAI mode uses injected server configuration over loopback, with fake provider HTTP only', async () => {
  const env = { GUIDE_ENABLE_OPENAI: '1', OPENAI_API_KEY: credential, GUIDE_OPENAI_MODEL: 'reviewed-test-model',
    GUIDE_MAX_PROVIDER_REQUESTS: '1', GUIDE_ANSWER_MODE: 'canonical' };
  let calls = 0;
  const live = localOpenAIConfiguration(env, async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer ' + credential); calls++; return providerResponse(init);
  });
  assert.ok(!JSON.stringify(live).includes(credential));
  const app = await createLocalGuideServer({ provider: 'openai', live });
  try {
    assert.equal(app.provider, 'openai'); assert.notEqual(LOCAL_GUIDE_PORT, LOCAL_GUIDE_LIVE_PORT);
    const address = await app.start(0); assert.equal(address.address, '127.0.0.1');
    assert.equal((await loopback(address.port)).body.outcome, 'answered');
    assert.equal((await loopback(address.port)).status, 503); assert.equal(calls, 1);
  } finally { await app.close(); }
});

test('local real-provider configuration fails closed and never silently replaces the mock', async () => {
  for (const env of [{}, { GUIDE_ENABLE_OPENAI: '1' },
    { GUIDE_ENABLE_OPENAI: '1', OPENAI_API_KEY: credential },
    { GUIDE_ENABLE_OPENAI: '0', OPENAI_API_KEY: credential, GUIDE_OPENAI_MODEL: 'test-model' }]) {
    assert.throws(() => localOpenAIConfiguration(env, () => {}), /incomplete/);
  }
  await assert.rejects(createLocalGuideServer({ provider: 'openai' }), /configuration/);
  await assert.rejects(createLocalGuideServer({ provider: 'mock', live: {} }), /configuration/);
  await assert.rejects(createLocalGuideServer({ provider: 'other' }), /configuration/);
  await assert.rejects(createLocalGuideServer({ provider: 'openai', enableTestControls: true }), /test controls/);
  const app = await createLocalGuideServer();
  try { assert.equal(app.provider, 'mock'); const address = await app.start(0);
    assert.equal((await loopback(address.port)).body.outcome, 'answered');
  } finally { await app.close(); }
});

test('local OpenAI mode retains the reviewed retrieval profile and its unsupported-property gate', async () => {
  let calls = 0;
  const app = await createLocalGuideServer({ provider: 'openai', profile: 'retrieval-quality',
    live: { model: 'reviewed-test-model', getApiKey: () => credential,
      fetchImpl: async (url, init) => { calls++; return providerResponse(init); } } });
  try {
    const address = await app.start(0);
    assert.equal((await loopback(address.port, body('How do paper automata turn?'))).body.outcome, 'answered');
    assert.equal((await loopback(address.port,
      body('What is the maximum safe speed of paper automata?'))).body.outcome, 'unsupported');
    assert.equal(calls, 1);
  } finally { await app.close(); }
});

test('CLI opt-in without configuration exits safely and rejects credential-bearing flags without echoing them', () => {
  const script = fileURLToPath(new URL('../dev/guide-local-server.js', import.meta.url));
  for (const args of [['--provider', 'openai'], ['--api-key=' + credential]]) {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', timeout: 3000,
      env: { ...process.env, GUIDE_ENABLE_OPENAI: '0', OPENAI_API_KEY: '', GUIDE_OPENAI_MODEL: '' } });
    assert.equal(result.error, undefined); assert.notEqual(result.status, 0);
    assert.doesNotMatch(result.stdout, /listening/); assert.ok(!(result.stdout + result.stderr).includes(credential));
  }
});
