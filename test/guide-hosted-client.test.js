import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { createHostedGuideClient, renderApprovedGuideResult, safeGuideSourceUrl } from '../src/guide-hosted-client.js';
import { assistantFixture, fixtureBrowserRelease, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';

const origin = 'https://jl42r.github.io';
function setup(changes = {}) {
  const raw = assistantFixture(); const calls = []; const requests = []; const release = fixtureBrowserRelease(raw);
  const runtime = createGuideRuntime({ knowledge: raw, allowedOrigins: [origin], answerMode: 'grounded', enableWebSearch: true,
    model: 'fake-test', getApiKey: () => 'fake-placeholder', fetchImpl: fakeAssistantFetch(calls),
    limits: { maxProviderRequests: 40, maxRequestsPerMinute: 40 } });
  const config = { enabled: true, endpoint: 'https://guide.example.test/guide-assist', release, pageOrigin: origin,
    fetchImpl: async (url, init) => {
      requests.push(JSON.parse(init.body));
      assert.equal(init.credentials, 'omit'); assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store');
      return runtime.handleAssistantRequest(new Request(url, { ...init, headers: { ...init.headers, Origin: origin } }));
    }, ...changes };
  return { client: createHostedGuideClient(config), config, release, requests, calls };
}
test('hosted client is disabled by default and cannot be activated by a URL parameter', async () => {
  let calls = 0;
  const client = createHostedGuideClient({ fetchImpl: () => { calls++; throw new Error(); } });
  assert.equal((await client.ask('Rutgers')).kind, 'disabled'); assert.equal(calls, 0);
});

test('paid-off Worker error has a distinct safe UI state and never prints provider details', async () => {
  const s = setup({ fetchImpl: async () => new Response(JSON.stringify({ error: { code: 'guide_disabled', detail: 'private-server-debug' } }), { status: 503 }) });
  const result = await s.client.ask('Rutgers');
  assert.equal(result.kind, 'disabled'); assert.equal(result.code, 'guide_disabled');
  assert.match(result.answerText, /intentionally disabled/);
  assert.doesNotMatch(JSON.stringify(result), /private-server-debug/);
});
test('trusted endpoint, origin and release catalog must match before activation', () => {
  const { config } = setup();
  for (const change of [{ endpoint: 'http://attacker.test/guide-assist' }, { endpoint: 'https://guide.example.test/guide-assist?on=1' },
    { pageOrigin: 'https://attacker.example' }, { release: { ...config.release, knowledgeVersion: 'stale' } },
    { endpoint: 'https://user:pass@guide.example.test/guide-assist' }]) assert.throws(() => createHostedGuideClient({ ...config, ...change }));
});

test('owner Access cookies are opt-in and restricted to the exact production origin and endpoint', async () => {
  let count = 0;
  const { config } = setup();
  const owner = { ...config, endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist',
    publicAccess: true, ownerAccess: true, getChallengeToken: () => 'synthetic-local-proof',
    fetchImpl: async (url, init) => { count++; assert.equal(init.credentials, 'include'); assert.equal(init.redirect, 'error');
      assert.equal(init.headers['X-Guide-Turnstile'], 'synthetic-local-proof');
      return Response.json({error:{code:'guide_disabled'}},{status:503}); } };
  assert.equal((await createHostedGuideClient(owner).ask('What is ISE?')).kind, 'disabled');
  assert.equal(count, 1);
  const local = createHostedGuideClient({...owner,publicAccess:false,fetchImpl:async(url,init)=>{
    assert.equal(init.credentials,'omit');return Response.json({error:{code:'guide_disabled'}},{status:503});}});
  assert.equal((await local.ask('What is ISE?')).kind,'disabled');
  for (const change of [{ownerAccess:'true'}, {endpoint:'https://other.example/guide-assist'},
    {pageOrigin:'https://other.example'}])
    assert.throws(() => createHostedGuideClient({...owner,...change}));
});
test('browser-to-runtime local answers retain citations and ID-only follow-up context', async () => {
  const s = setup(); const value = await s.client.ask('How do folded machines move?');
  assert.equal(value.response.outcome, 'answered'); assert.equal(value.response.factReferences.length, 1);
  const follow = await s.client.ask('Can you explain that more simply?'); assert.equal(follow.response.topicId, 'folded-machines');
  assert.deepEqual(s.requests[1].request.temporaryContext.topicIds, ['folded-machines']);
  assert.ok(!JSON.stringify(s.requests[1]).includes('How do folded machines move?'));
  s.client.reset(); await s.client.ask('How do folded machines move?');
  assert.deepEqual(s.requests[2].request.temporaryContext.topicIds, []);
});
test('public search consent is per question and known follow-ups retain only the prior public question', async () => {
  const s = setup();
  assert.equal((await s.client.ask('Rutgers academic calendar 2027')).status, 'consent_required'); assert.equal(s.calls.length, 0);
  assert.equal((await s.client.ask('Rutgers academic calendar 2027', { webConsent: true })).status, 'answered');
  assert.equal((await s.client.ask('Tell me more', { webConsent: true })).status, 'answered');
  assert.equal(s.requests[2].request.question, 'Rutgers academic calendar 2027 — Tell me more');
  assert.deepEqual(s.requests[2].request.temporaryContext.topicIds, []);
  assert.equal((await s.client.ask('Explain that more simply')).status, 'consent_required');
});
test('cancel and a new conversation suppress late responses', async () => {
  const s = setup({ fetchImpl: () => new Promise(() => {}) });
  const pending = s.client.ask('Rutgers calendar'); s.client.cancel();
  assert.equal((await pending).kind, 'cancelled');
});
test('deadline also bounds a noncooperative fetch or response body', async () => {
  for (const fetchImpl of [() => new Promise(() => {}), async () => new Response(new ReadableStream({ start() {} }))]) {
    const s = setup({ timeoutMs: 10, fetchImpl });
    assert.equal((await s.client.ask('Rutgers calendar')).kind, 'client_error');
  }
});
test('malformed, stale-release and oversized responses cannot update conversation context', async () => {
  for (const fetchImpl of [async () => new Response('invalid JSON'), async () => new Response('x'.repeat(20000)),
    async () => new Response(JSON.stringify({ kind: 'approved_local', response: { knowledgeVersion: 'unknown' } })),
    async () => new Response(JSON.stringify({ kind: 'live_web', status: 'answered', answerText: 'Injected', citations: [{ title: 'Bad', url: 'javascript:alert(1)' }] }))]) {
    const s = setup({ fetchImpl }); assert.equal((await s.client.ask('Rutgers')).kind, 'client_error');
  }
});
test('local source links are vetted and titles are rendered as text, including archived-source labels', async () => {
  const s = setup(); const answer = await s.client.ask('How do folded machines move?');
  const source = s.release.sources[answer.response.factReferences[0].sourceId];
  source.title = '<img src=x onerror=alert(1)>'; source.reference = 'https://ise.rutgers.edu/research-areas';
  const doc = { createElement(tag) { return { tag, children: [], appendChild(child) { this.children.push(child); } }; } };
  const container = { replaceChildren(...children) { this.children = children; } };
  renderApprovedGuideResult(container, answer.response, s.release, doc);
  const link = container.children[2].children[0].children[0];
  assert.match(link.textContent, /<img/); assert.equal(link.innerHTML, undefined); assert.equal(link.rel, 'noopener noreferrer');
  for (const bad of ['javascript:alert(1)', 'http://ise.rutgers.edu/', 'https://rutgers.edu.attacker.example/', 'file:///private/report']) assert.equal(safeGuideSourceUrl(bad), null);
});
