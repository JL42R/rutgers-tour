import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createLocalGuideServer, LOCAL_TOUR_ORIGIN } from '../dev/guide-local-server.js';
import { createLocalGuideSession, LOCAL_GUIDE_ENDPOINT, LOCAL_GUIDE_LIVE_ENDPOINT } from '../src/guide-local-api.js';
import { createHallwayLocalQuestionProvider, isHallwayLocalEnabled, installLocalGuideDisclosure,
  GUIDE_LOCAL_DISCLOSURE, GUIDE_LIVE_DISCLOSURE } from '../src/guide-hallway-local.js';

const flags = '?guideLive=1&guideBackend=local&guideProfile=retrieval-quality';
const placeholderKey = 'browser-live-test-placeholder-not-a-real-key';
const finite = { timeout: 5000 };
const originalFetch = globalThis.fetch;
let externalAttempts = 0;
globalThis.fetch = () => { externalAttempts++; throw new Error('No external fetch in browser-live tests.'); };
after(() => { globalThis.fetch = originalFetch; assert.equal(externalAttempts, 0); });

function fakeProvider(url, init) {
  assert.equal(url, 'https://api.openai.com/v1/responses');
  assert.equal(init.headers.Authorization, 'Bearer ' + placeholderKey);
  const payload = JSON.parse(init.body);
  assert.equal(payload.store, false); assert.deepEqual(payload.tools, []);
  const supplied = JSON.parse(payload.input[1].content[0].text.slice('Use this JSON data only:\n'.length));
  return new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message', role: 'assistant',
    status: 'completed', content: [{ type: 'output_text', text: JSON.stringify({
      supported: true, topicId: supplied.topicId, usedFactIds: supplied.allowedFactIds,
      answerText: 'Untrusted provider text ' + placeholderKey
    }) }] }] }));
}

function browserFetch(port, expected = LOCAL_GUIDE_LIVE_ENDPOINT) {
  return (url, init) => {
    assert.equal(url, expected); assert.equal(init.credentials, 'omit');
    assert.equal(init.cache, 'no-store'); assert.equal(init.redirect, 'error');
    assert.equal(init.referrerPolicy, 'no-referrer');
    assert.equal(init.headers.Authorization, undefined);
    assert.ok(!init.body.includes(placeholderKey));
    return new Promise((resolve, reject) => {
      // Only the fixed endpoint's port is remapped to this owned ephemeral server.
      const req = request({ hostname: '127.0.0.1', port, path: '/guide', method: 'POST', agent: false,
        signal: init.signal, headers: { ...init.headers, Origin: LOCAL_TOUR_ORIGIN,
          'Content-Length': Buffer.byteLength(init.body) } }, res => {
        const chunks = []; res.on('data', c => chunks.push(c)); res.on('error', reject);
        res.on('end', () => resolve(new Response(Buffer.concat(chunks), { status: res.statusCode, headers: res.headers })));
      });
      req.on('error', reject); req.setTimeout(2000, () => req.destroy(new Error('Loopback timeout')));
      req.end(init.body);
    });
  };
}

async function withLive(overrides, action) {
  const app = await createLocalGuideServer({ provider: 'openai', profile: 'retrieval-quality', live: {
    getApiKey: () => placeholderKey, model: 'reviewed-test-model', fetchImpl: fakeProvider, ...overrides
  } });
  try { const address = await app.start(0); await action(address.port); }
  finally { await app.close(); assert.equal(app.server.listening, false); }
}

test('live browser opt-in requires exact local flags, a loopback page and development', () => {
  assert.equal(isHallwayLocalEnabled({ isDevelopment: true, search: flags }), true);
  for (const options of [{ isDevelopment: false }, { hostname: 'remote.example.test' },
    { search: '?guideLive=1' }, { search: '?guideLive=0&guideBackend=local' },
    { search: flags + '&guideMock=1' }, { search: flags + '&guideLive=1' },
    { search: flags + '&guideBackend=local' }, { search: flags + '&guideProfile=default' }]) {
    assert.equal(isHallwayLocalEnabled({ isDevelopment: true, search: flags, ...options }), false);
  }
  for (const search of ['?guideLive=0&guideBackend=local', '?guideLive=1',
    flags + '&guideMock=0', flags + '&guideLive=1']) {
    assert.throws(() => createHallwayLocalQuestionProvider({ search }));
  }
  assert.throws(() => createHallwayLocalQuestionProvider({ search: flags, hostname: 'remote.example.test' }));
});

test('client modes pin separate ports and reject arbitrary URLs, credentials and endpoint overrides', () => {
  assert.throws(() => createLocalGuideSession({ endpoint: LOCAL_GUIDE_LIVE_ENDPOINT }), /fixed loopback/);
  for (const endpoint of [LOCAL_GUIDE_ENDPOINT, 'https://api.openai.com/v1/responses',
    'http://localhost:4189/guide', 'http://127.0.0.1:4189/guide?key=placeholder',
    'http://user:password@127.0.0.1:4189/guide', 'http://127.0.0.1:4190/guide']) {
    assert.throws(() => createLocalGuideSession({ provider: 'openai', endpoint }), /fixed loopback/);
  }
  assert.throws(() => createLocalGuideSession({ provider: 'other' }));
});

test('live disclosure is accurate, accessible, text-only and updates an existing mock banner', () => {
  const elements = new Map();
  const doc = { getElementById: id => elements.get(id), createElement: () => ({ style: {}, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }, set innerHTML(value) { throw new Error('No HTML'); } }),
    body: { appendChild(el) { elements.set(el.id, el); } } };
  const banner = installLocalGuideDisclosure(doc);
  assert.equal(banner.textContent, GUIDE_LOCAL_DISCLOSURE); assert.match(banner.textContent, /simulated provider/);
  assert.equal(installLocalGuideDisclosure(doc, GUIDE_LIVE_DISCLOSURE), banner);
  assert.equal(banner.attrs.role, 'status'); assert.equal(banner.attrs['aria-live'], 'polite');
  assert.match(banner.textContent, /Fictional test information only/);
  assert.match(banner.textContent, /Real OpenAI API/); assert.match(banner.textContent, /No approved Rutgers knowledge/);
  assert.equal(elements.size, 1); assert.throws(() => installLocalGuideDisclosure(doc, 'Approved Rutgers AI'));
});

test('live browser questions, follow-ups and citations cross real loopback runtime with fake provider HTTP', finite, async () => {
  let calls = 0;
  await withLive({ fetchImpl: (url, init) => { calls++; return fakeProvider(url, init); } }, async port => {
    const provider = createHallwayLocalQuestionProvider({ search: flags, fetchImpl: browserFetch(port) });
    assert.equal(provider.npcId, 'hallway-guide'); assert.equal(provider.disclosure, GUIDE_LIVE_DISCLOSURE);
    assert.match(provider.pendingMessage, /real OpenAI API/);
    const first = await provider.ask('Could you explain why articulated paper devices rotate after a gentle tug?');
    assert.equal(first.envelope.outcome, 'answered'); assert.equal(first.envelope.factReferences.length, 2);
    assert.match(first.response, /Layered paper hinges/); assert.match(first.response, /Fictional sources:/);
    assert.ok(!first.response.includes(placeholderKey));
    assert.match((await provider.ask('Where can I find them?')).response, /silver paper arrows/);
    assert.equal((await provider.ask('Why do crystal plants cast colors across the display?')).result.topicId, 'glass-gardens');
    assert.deepEqual(provider.getState().topicIds, ['glass-gardens']);
    assert.doesNotMatch(JSON.stringify(provider.getState()), /question|answerText|OpenAI|key/);
    assert.equal(provider.navigate, undefined); assert.equal(provider.switchZone, undefined);
    provider.reset(); assert.deepEqual(provider.getState().topicIds, []);
  });
  assert.ok(calls >= 2);
});

test('live unsupported, ambiguous and conflicting questions do not read a key or call a provider', finite, async () => {
  let keys = 0, calls = 0;
  await withLive({ getApiKey: () => { keys++; return placeholderKey; },
    fetchImpl: () => { calls++; throw new Error('Must not run'); } }, async port => {
    const provider = createHallwayLocalQuestionProvider({ search: flags, fetchImpl: browserFetch(port) });
    for (const [question, outcome] of [['What is the weather tomorrow?', 'unsupported'],
      ['How do paper light patterns work?', 'clarify'], ['How long does the echo fountain repeat its note?', 'clarify']]) {
      const result = await provider.ask(question); assert.equal(result.envelope.outcome, outcome);
      assert.deepEqual(result.envelope.factReferences, []);
    }
  });
  assert.equal(keys, 0); assert.equal(calls, 0);
});

test('live provider errors, refusal and missing credentials become sanitized unavailable results', finite, async () => {
  for (const overrides of [{ getApiKey: () => undefined },
    { fetchImpl: () => new Response(placeholderKey, { status: 429 }) },
    { fetchImpl: () => { throw new Error(placeholderKey); } },
    { fetchImpl: () => new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message',
      role: 'assistant', status: 'completed', content: [{ type: 'refusal', refusal: placeholderKey }] }] })) }]) {
    await withLive(overrides, async port => {
      const provider = createHallwayLocalQuestionProvider({ search: flags, fetchImpl: browserFetch(port) });
      const result = await provider.ask('How do paper automata turn?');
      assert.equal(result.envelope.outcome, 'unavailable'); assert.deepEqual(result.envelope.factReferences, []);
      assert.ok(!JSON.stringify(result).includes(placeholderKey)); assert.deepEqual(provider.getState().topicIds, []);
    });
  }
});

test('live reset cancels HTTP and upstream transport, suppresses late answers and clears context', finite, async () => {
  let entered; const started = new Promise(resolve => { entered = resolve; });
  let aborted; const cancelled = new Promise(resolve => { aborted = resolve; });
  await withLive({ fetchImpl: (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => { aborted(); reject(new Error('cancelled')); }, { once: true });
    entered();
  }) }, async port => {
    const provider = createHallwayLocalQuestionProvider({ search: flags, fetchImpl: browserFetch(port) });
    const pending = provider.ask('How do paper automata turn?'); await started; provider.reset();
    assert.equal((await pending).stale, true); await cancelled;
    assert.deepEqual(provider.getState().topicIds, []);
  });
});

test('live browser deadline fails safely and aborts the upstream provider', finite, async () => {
  let aborted; const cancelled = new Promise(resolve => { aborted = resolve; });
  await withLive({ fetchImpl: (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => { aborted(); reject(new Error(placeholderKey)); }, { once: true });
  }) }, async port => {
    const provider = createHallwayLocalQuestionProvider({ search: flags, requestTimeoutMs: 250, fetchImpl: browserFetch(port) });
    await assert.rejects(provider.ask('How do paper automata turn?'), error => {
      assert.match(error.message, /backend is unavailable/); assert.equal(error.cause, undefined); return true;
    });
    await cancelled; assert.deepEqual(provider.getState().topicIds, []);
  });
});

test('missing live backend fails safely without falling back to mock', finite, async () => {
  const app = await createLocalGuideServer({ provider: 'openai', live: {
    model: 'reviewed-test-model', getApiKey: () => placeholderKey, fetchImpl: fakeProvider
  } });
  const address = await app.start(0); await app.close();
  const provider = createHallwayLocalQuestionProvider({ search: flags, fetchImpl: browserFetch(address.port) });
  await assert.rejects(provider.ask('How do paper automata turn?'), /backend is unavailable/);
});

test('mock remains the default and ignores unrelated endpoint or model URL parameters', finite, async () => {
  const app = await createLocalGuideServer();
  try {
    const address = await app.start(0);
    const provider = createHallwayLocalQuestionProvider({
      search: '?guideMock=1&guideBackend=local&guideEndpoint=http://remote.example.test&model=other',
      fetchImpl: browserFetch(address.port, LOCAL_GUIDE_ENDPOINT)
    });
    assert.equal(provider.disclosure, GUIDE_LOCAL_DISCLOSURE);
    assert.equal((await provider.ask('How do folded machines move?')).envelope.outcome, 'answered');
  } finally { await app.close(); }
});
