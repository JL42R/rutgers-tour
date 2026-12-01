import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { createGuideHandler } from '../worker/src/guide-handler.js';
import { createStaticApprovedKnowledgeLoader } from '../worker/src/approved-knowledge.js';
import { createOpenAIGuideModel } from '../worker/src/openai-guide-model.js';
import { createProviderDiagnosticReporter, applyGuideDiagnosticHeaders } from '../worker/src/guide-provider-diagnostics.js';
import { createLocalGuideServer, localOpenAIConfiguration, LOCAL_TOUR_ORIGIN } from '../dev/guide-local-server.js';

const privateMarker = 'private-test-marker-not-an-actual-secret';
const model = 'gpt-5.4-mini-2026-03-17';
const fixture = () => JSON.parse(readFileSync(new URL('../knowledge/core-guide.fixture.v1.json', import.meta.url), 'utf8'));
const originalFetch = globalThis.fetch;
let accidentalCalls = 0;
globalThis.fetch = () => { accidentalCalls++; throw new Error('External network forbidden.'); };
after(() => { globalThis.fetch = originalFetch; assert.equal(accidentalCalls, 0); });

function envelope(overrides = {}) {
  return { status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{
    type: 'output_text', text: JSON.stringify({ answerText: 'Untrusted provider wording.', supported: true,
      topicId: 'folded-machines', usedFactIds: ['fact-folded-machines-motion'] }), annotations: []
  }] }], ...overrides };
}
const provider = value => new Response(JSON.stringify(value));
const body = { schemaVersion: '1.1', requestId: 'diagnostic-visitor-correlation-marker',
  question: 'How do folded machines move?', temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } };
function request() {
  return new Request('http://127.0.0.1/guide', { method: 'POST', headers: {
    Origin: LOCAL_TOUR_ORIGIN, 'Content-Type': 'application/json', 'X-Private-Data': privateMarker
  }, body: JSON.stringify(body) });
}
async function outcome(runtime) {
  const response = await runtime.handleRequest(request());
  return { status: response.status, body: await response.json() };
}
function setup(fetchImpl, extra = {}) {
  const records = [];
  const options = { knowledge: fixture(), model, allowedOrigins: [LOCAL_TOUR_ORIGIN], requestTimeoutMs: 500,
    getApiKey: () => privateMarker, fetchImpl, onProviderDiagnostic: record => records.push(record), ...extra };
  return { runtime: createGuideRuntime(options), records, options };
}
function assertSafe(records, expectedCategory, upstreamStatus, expectFrozen = true) {
  const record = records.find(r => r.operation === 'generation'); assert.ok(record);
  assert.deepEqual(record, { event: 'guide_provider_failure', operation: 'generation', category: expectedCategory, upstreamStatus });
  for (const entry of records) {
    assert.deepEqual(Object.keys(entry), ['event', 'operation', 'category', 'upstreamStatus']);
    if (expectFrozen) assert.ok(Object.isFrozen(entry));
  }
  assert.ok(!JSON.stringify(records).includes(privateMarker));
  assert.ok(!JSON.stringify(records).includes(body.question));
  assert.ok(!JSON.stringify(records).includes(body.requestId));
}
function assertGeneric(result) {
  assert.equal(result.status, 503); assert.equal(result.body.outcome, 'unavailable');
  assert.equal(result.body.error.code, 'provider_unavailable');
  assert.equal(result.body.answerText, 'The guide is temporarily unavailable. Please try again.');
  assert.deepEqual(result.body.factReferences, []); assert.ok(!JSON.stringify(result).includes(privateMarker));
}

for (const [status, category] of [[400, 'request_rejected'], [401, 'authentication_failed'], [403, 'access_denied'],
  [404, 'model_or_endpoint_not_found'], [429, 'rate_or_quota_limited'], [500, 'upstream_error']]) {
  test(`upstream ${status}: safe diagnostic category and unchanged generic public failure`, async () => {
    let cancelled = false;
    const s = setup(async () => new Response(new ReadableStream({
      start(c) { c.enqueue(new TextEncoder().encode(privateMarker)); }, cancel() { cancelled = true; }
    }), { status, headers: { 'X-Request-ID': privateMarker, 'Set-Cookie': privateMarker } }));
    assertGeneric(await outcome(s.runtime)); assertSafe(s.records, category, status);
    assert.equal(cancelled, true); // Error content is discarded, never inspected or logged.
  });
}

test('network exceptions, errno, nested causes and custom properties never enter logs', async () => {
  const s = setup(async () => { throw Object.assign(new Error(privateMarker), {
    code: privateMarker, cause: new Error(privateMarker), request: { Authorization: privateMarker }
  }); });
  assertGeneric(await outcome(s.runtime)); assertSafe(s.records, 'network_error', null);
});

for (const [name, transport, category] of [
  ['malformed HTTP JSON', async () => new Response(privateMarker), 'invalid_json'],
  ['invalid Responses envelope', async () => provider({ status: 'completed', output: privateMarker }), 'invalid_response'],
  ['malformed model JSON', async () => { const e = envelope(); e.output[0].content[0].text = privateMarker; return provider(e); }, 'invalid_structured_output'],
  ['unoffered fact ID', async () => { const e = envelope(); const c = e.output[0].content[0]; const value = JSON.parse(c.text);
    value.usedFactIds = ['fact-unapproved']; c.text = JSON.stringify(value); return provider(e); }, 'invalid_structured_output'],
  ['incomplete output', async () => provider(envelope({ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens', private: privateMarker } })), 'incomplete_response'],
  ['refusal', async () => { const e = envelope(); e.output[0].content = [{ type: 'refusal', refusal: privateMarker }]; return provider(e); }, 'model_refusal']
]) test(`HTTP 200 ${name} is distinguished from a transport or authentication error`, async () => {
  const s = setup(transport); assertGeneric(await outcome(s.runtime)); assertSafe(s.records, category, 200);
});

test('local attempt exhaustion is distinguished from network failure without relaxing quotas', async () => {
  let calls = 0;
  const s = setup(async () => { calls++; return new Response(privateMarker, { status: 500 }); }, { limits: { maxProviderRequests: 1 } });
  assertGeneric(await outcome(s.runtime)); s.records.length = 0;
  assertGeneric(await outcome(s.runtime)); assert.equal(calls, 1); assertSafe(s.records, 'local_limit', null);
});

test('credential accessor failure never accesses HTTP or logs the exception', async () => {
  const s = setup(() => assert.fail('No HTTP.'), { getApiKey() { throw new Error(privateMarker); } });
  assertGeneric(await outcome(s.runtime)); assertSafe(s.records, 'credentials_unavailable', null);
});

test('adapter timeout before the outer deadline maps to provider_timeout, not provider_unavailable', async () => {
  const records = [];
  const onProviderDiagnostic = record => records.push(record);
  const handler = createGuideHandler({ loadKnowledge: createStaticApprovedKnowledgeLoader(fixture()),
    model: createOpenAIGuideModel({ model, getApiKey: () => privateMarker, requestTimeoutMs: 10,
      onProviderDiagnostic, fetchImpl: () => new Promise(() => {}) }),
    allowedOrigins: [LOCAL_TOUR_ORIGIN], modelTimeoutMs: 500, onProviderDiagnostic });
  const result = await outcome({ handleRequest: handler });
  assert.equal(result.status, 503); assert.equal(result.body.error.code, 'provider_timeout'); assertSafe(records, 'timeout', null);
});

test('the outer deadline diagnoses a stalled credential accessor and prevents late dispatch', async () => {
  let finish;
  const s = setup(() => assert.fail('No HTTP.'), { requestTimeoutMs: 15, getApiKey: () => new Promise(resolve => { finish = resolve; }) });
  const result = await outcome(s.runtime); assert.equal(result.body.error.code, 'provider_timeout');
  assert.ok(s.records.some(r => r.operation === 'invocation' && r.category === 'timeout' && r.upstreamStatus === null));
  finish(privateMarker); await new Promise(resolve => setImmediate(resolve));
  assert.ok(!JSON.stringify(s.records).includes(privateMarker));
});

test('body-read timeout retains the known HTTP status in diagnostics', async () => {
  const records = [];
  const onProviderDiagnostic = record => records.push(record);
  const handler = createGuideHandler({ loadKnowledge: createStaticApprovedKnowledgeLoader(fixture()),
    model: createOpenAIGuideModel({ model, getApiKey: () => privateMarker, requestTimeoutMs: 10, onProviderDiagnostic,
      fetchImpl: async () => ({ status: 200, json: () => new Promise(() => {}) }) }),
    allowedOrigins: [LOCAL_TOUR_ORIGIN], modelTimeoutMs: 500, onProviderDiagnostic });
  const result = await outcome({ handleRequest: handler });
  assert.equal(result.body.error.code, 'provider_timeout'); assertSafe(records, 'timeout', 200);
});

test('diagnostic sink sanitizes fields and sink exceptions cannot change visitor behavior', async () => {
  const records = []; const report = createProviderDiagnosticReporter(record => records.push(record));
  report({ operation: privateMarker, category: privateMarker, upstreamStatus: privateMarker, body: privateMarker, key: privateMarker });
  assert.deepEqual(records, [{ event: 'guide_provider_failure', operation: 'invocation', category: 'unknown_failure', upstreamStatus: null }]);
  const s = setup(async () => new Response(privateMarker, { status: 401 }), { onProviderDiagnostic() { throw new Error(privateMarker); } });
  assertGeneric(await outcome(s.runtime));
});

test('public failure headers sanitize every field and never serialize provider or visitor content', () => {
  const r = new Response('{}');
  applyGuideDiagnosticHeaders(r, { operation: privateMarker, category: privateMarker, upstreamStatus: privateMarker,
    question: privateMarker, body: privateMarker, headers: privateMarker, detail: privateMarker });
  assert.equal(r.headers.get('X-Guide-Failure-Stage'), 'local_generation');
  assert.equal(r.headers.get('X-Guide-Failure-Reason'), 'unknown_failure');
  assert.equal(r.headers.get('X-Guide-Upstream-Status'), null);
  assert.equal(r.headers.get('X-Guide-Failure-Detail'), null);
  assert.ok(!JSON.stringify([...r.headers]).includes(privateMarker));
});

test('exact selected snapshot and strict Responses format succeed unchanged with fake HTTP; success is silent', async () => {
  const s = setup(async (endpoint, init) => {
    assert.equal(endpoint, 'https://api.openai.com/v1/responses'); assert.equal(init.redirect, 'manual');
    const value = JSON.parse(init.body); assert.equal(value.model, model); assert.equal(value.store, false);
    assert.deepEqual(value.tools, []); assert.equal(value.text.format.type, 'json_schema'); assert.equal(value.text.format.strict, true);
    assert.equal(value.text.format.schema.additionalProperties, false);
    assert.deepEqual(value.text.format.schema.required, Object.keys(value.text.format.schema.properties));
    assert.equal(value.max_output_tokens, 300); return provider(envelope());
  });
  const result = await outcome(s.runtime); assert.equal(result.body.outcome, 'answered'); assert.deepEqual(s.records, []);
  assert.equal(result.body.answerText, fixture().facts[0].content);
});

test('local diagnostics are server-only opt-in and reach the actual loopback failure path', async t => {
  const env = { GUIDE_ENABLE_OPENAI: '1', OPENAI_API_KEY: privateMarker, GUIDE_OPENAI_MODEL: model, GUIDE_ANSWER_MODE: 'canonical' };
  const records = [];
  const transport = async () => new Response(privateMarker, { status: 400 });
  assert.equal(localOpenAIConfiguration(env, transport, r => records.push(r)).onProviderDiagnostic, undefined);
  const live = localOpenAIConfiguration({ ...env, GUIDE_DIAGNOSTICS: '1' }, transport, r => records.push(r));
  const app = await createLocalGuideServer({ provider: 'openai', live }); const address = await app.start(0); t.after(() => app.close());
  const response = await new Promise((resolve, reject) => {
    const req = httpRequest({ hostname: '127.0.0.1', port: address.port, path: '/guide', method: 'POST',
      headers: { Origin: LOCAL_TOUR_ORIGIN, 'Content-Type': 'application/json' } }, res => {
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve({ status: res.statusCode,
        body: JSON.parse(Buffer.concat(chunks).toString('utf8')) })); res.on('error', reject);
    }); req.on('error', reject); req.end(JSON.stringify(body));
  });
  assertGeneric(response); assertSafe(records, 'request_rejected', 400);
});

test('the default console sink emits only fixed metadata, never headers, body, correlation ID or credential', async () => {
  const lines = []; const previous = console.warn;
  console.warn = (...args) => lines.push(args);
  try {
    const config = localOpenAIConfiguration({ GUIDE_ENABLE_OPENAI: '1', GUIDE_DIAGNOSTICS: '1', GUIDE_ANSWER_MODE: 'canonical',
      GUIDE_OPENAI_MODEL: model, OPENAI_API_KEY: privateMarker }, async () => new Response(privateMarker, { status: 401 }));
    const runtime = createGuideRuntime({ ...config, knowledge: fixture(), allowedOrigins: [LOCAL_TOUR_ORIGIN] });
    assertGeneric(await outcome(runtime));
    assert.equal(lines.length, 1); assert.equal(lines[0][0], '[guide-provider]');
    assertSafe([JSON.parse(lines[0][1])], 'authentication_failed', 401, false);
  } finally { console.warn = previous; }
});

test('handler business validation failures remain generic and get a sanitized invocation diagnostic', async () => {
  const s = setup(async () => {
    const value = envelope(); value.output[0].content[0].text = JSON.stringify({
      answerText: 'Insufficient supplied evidence.', supported: false, topicId: 'folded-machines', usedFactIds: []
    }); return provider(value);
  });
  const result = await outcome(s.runtime);
  assert.equal(result.status, 503); assert.equal(result.body.error.code, 'internal_error');
  assert.deepEqual(s.records, [{ event: 'guide_provider_failure', operation: 'invocation',
    category: 'invalid_structured_output', upstreamStatus: null }]);
  assert.ok(!JSON.stringify(s.records).includes(privateMarker));
});
