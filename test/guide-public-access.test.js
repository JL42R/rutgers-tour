import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { verifyGuideChallenge, PUBLIC_GUIDE_HOST } from '../worker/src/guide-public-access.js';
import { GuideMemoryStorage, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';
import { uniqueGuideCitations, guideAnswerText, renderGuideWebResult } from '../src/guide-web-result.js';
import { guideCloudflareSearchHtml } from '../dev/guide-cloudflare-test-client.js';
import { createHostedGuideClient } from '../src/guide-hosted-client.js';
import release from '../src/guide-browser-release.json' with { type: 'json' };
import { createGuideTurnstile } from '../src/guide-turnstile.js';

const origin = 'https://jl42r.github.io', url = 'https://scheduling.rutgers.edu/academic-calendar/?utm_source=openai';
const question = 'Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?';
const challengeResponse = change => new Response(JSON.stringify({ success: true, hostname: 'jl42r.github.io',
  action: 'core-guide', challenge_ts: new Date().toISOString(), ...change }));
function setup({ challenge = () => challengeResponse(), vars = {} } = {}) {
  const storage = new GuideMemoryStorage(), calls = [], validations = [];
  const env = { GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_ANSWER_MODE: 'canonical',
    GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17', GUIDE_RELEASE_KNOWLEDGE_VERSION: release.knowledgeVersion,
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    GUIDE_DAILY_BUDGET_MICRO_USD: '1000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000', GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '20',
    OPENAI_API_KEY: 'fake-private-openai-key', GUIDE_CLIENT_HASH_SECRET: 'fake-private-hmac-secret-at-least-32-characters',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-private-turnstile-key', ...vars };
  let object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: name => name, get: () => ({ fetch: r => object.fetch(r) }) };
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl: fakeAssistantFetch(calls),
    challengeFetchImpl: async (endpoint, init) => { validations.push({ endpoint, init }); return challenge(); } });
  return { env, calls, validations, storage, handle, restart() { object = new GuideBudget({ storage }, env); } };
}
const request = ({ method = 'POST', proof = 'fake-single-use-proof', source = origin, ip = '192.0.2.1', text = question, headers = {} } = {}) =>
  new Request('https://' + PUBLIC_GUIDE_HOST + '/guide-assist', { method,
    headers: { Origin: source, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip,
      ...(proof === null ? {} : { 'X-Guide-Turnstile': proof }), ...headers },
    ...(method === 'POST' ? { body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'public-fake-test', question: text,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) } : {}) });

test('public preflight is cookieless and narrowly allows the challenge header before any paid/auth work', async () => {
  const s = setup({ vars: { GUIDE_ENABLED: '0' } });
  const response = await s.handle(request({ method: 'OPTIONS', headers: {
    'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,x-guide-turnstile' } }), s.env);
  assert.equal(response.status, 204); assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.match(response.headers.get('access-control-allow-headers'), /X-Guide-Turnstile/);
  assert.equal(response.headers.get('access-control-allow-credentials'), null); assert.equal(s.storage.data.size, 0);
  assert.equal((await s.handle(request(), s.env)).status, 503); assert.equal(s.validations.length, 0); assert.equal(s.calls.length, 0);
});

test('matching/spoofed Origin is insufficient; missing proof cannot call OpenAI', async () => {
  const s = setup(); assert.equal((await s.handle(request({ proof: null }), s.env)).status, 403);
  assert.equal(s.calls.length, 0); assert.equal(s.validations.length, 0);
  assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 0);
  assert.equal((await s.handle(request({ source: 'https://attacker.example' }), s.env)).status, 403);
});

for (const change of [{ success: false }, { hostname: 'attacker.example' }, { action: 'other' },
  { challenge_ts: new Date(0).toISOString() }, { challenge_ts: 'invalid' }]) test('public challenge fails closed: ' + JSON.stringify(change), async () => {
  const s = setup({ challenge: () => challengeResponse(change) });
  const response = await s.handle(request(), s.env);
  assert.equal(response.status, 403); assert.equal(s.calls.length, 0);
  assert.doesNotMatch(await response.text(), /fake-private/);
});

test('successful public search and concurrent token replay share one durable proof across IPs and restarts', async () => {
  const s = setup();
  const responses = await Promise.all([s.handle(request(), s.env), s.handle(request({ ip: '192.0.2.2' }), s.env)]);
  const answers = await Promise.all(responses.map(r => r.json()));
  assert.equal(answers.filter(v => v.status === 'answered').length, 1); assert.equal(s.calls.length, 1);
  assert.equal(s.validations[0].init.redirect, 'manual');
  assert.equal(s.validations[0].endpoint, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  const ledger = s.storage.data.get('ledger'); assert.equal(ledger.lifetimeSpent, 612700);
  assert.ok(!JSON.stringify(ledger).includes('fake-single-use-proof')); s.restart();
  assert.equal((await s.handle(request({ ip: '192.0.2.3' }), s.env)).status, 403); assert.equal(s.calls.length, 1);
  // Fresh proofs still cannot bypass the durable monetary cap.
  assert.notEqual((await (await s.handle(request({ proof: 'new-proof' }), s.env)).json()).status, 'answered'); assert.equal(s.calls.length, 1);
});

test('Turnstile network/error/redirect bodies are never exposed or retried', async () => {
  for (const transport of [async () => { throw new Error('private-marker'); }, async () => new Response('private-marker'),
    async () => new Response('private-marker', { status: 302 })]) {
    let count = 0;
    assert.equal(await verifyGuideChallenge('fake-proof', { GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_TURNSTILE_SECRET_KEY: 'fake-secret' }, '192.0.2.1',
      async (...args) => { count++; return transport(...args); }), false); assert.equal(count, 1);
  }
});

test('deduplication retains original URL and all annotation spans without inventing a second source', () => {
  const citations = uniqueGuideCitations([{ title: 'Calendar', url, startIndex: 0, endIndex: 5 }, { title: 'Calendar', url, startIndex: 20, endIndex: 25 }]);
  assert.equal(citations.length, 1); assert.equal(citations[0].url, url); assert.equal(citations[0].spans.length, 2);
  const answer = 'See the calendar. ([scheduling.rutgers.edu](' + url + '))\n\nBegins **Tuesday, January 19, 2027**. ([calendar](' + url + '))';
  const result = { kind: 'live_web', status: 'answered', answerText: answer, citations: [...citations, ...citations] };
  const html = guideCloudflareSearchHtml(result);
  assert.equal((html.match(/<a /g) ?? []).length, 1); assert.doesNotMatch(html, /\*\*|\]\(/);
  assert.match(html, /Tuesday, January 19, 2027/); assert.doesNotMatch(html, /nbregistrar/);
  const doc = { createElement(tag) { return { tag, children: [], appendChild(c) { this.children.push(c); } }; } };
  const container = { replaceChildren(...children) { this.children = children; } }; renderGuideWebResult(container, result, doc);
  assert.equal(container.children[2].children.length, 1); assert.equal(container.children[1].textContent, guideAnswerText(answer, citations));
  assert.doesNotMatch(guideAnswerText('[Calendar](' + url, citations), /\]\(/);
  assert.ok(!guideCloudflareSearchHtml({ ...result, answerText: '<img onerror=alert(1)>' }).includes('<img'));
});

test('public browser client sends only a fresh challenge, never cookies or private keys', async () => {
  const s = setup({ vars: { GUIDE_ANSWER_MODE: 'grounded' } }); let proofs = 0;
  const client = createHostedGuideClient({ enabled: true, publicAccess: true, pageOrigin: origin, release,
    endpoint: 'https://' + PUBLIC_GUIDE_HOST + '/guide-assist', getChallengeToken: () => 'fake-proof-' + (++proofs),
    fetchImpl: (endpoint, init) => {
      assert.equal(init.credentials, 'omit'); assert.equal(init.headers.Authorization, undefined); assert.equal(init.headers.Cookie, undefined);
      assert.ok(!JSON.stringify(init).includes('fake-private'));
      return s.handle(new Request(endpoint, { ...init, headers: { ...init.headers, Origin: origin, 'CF-Connecting-IP': '192.0.2.1' } }), s.env);
    } });
  const first = await client.ask('What is the folding machine?'); assert.equal(first.response.outcome, 'answered');
  assert.ok(first.response.factReferences.length > 0);
  const follow = await client.ask('Tell me more'); assert.equal(follow.response.topicId, first.response.topicId);
  assert.equal(proofs, 2);
});

test('visible widget gates Ask, consumes proof once and ignores stale callbacks', async () => {
  let options, removed = 0;
  const doc = { createElement() { return { setAttribute() {} }; } }, button = {}, form = { appendChild() {} };
  const challenge = createGuideTurnstile({ siteKey: 'fake-public-sitekey', documentRef: doc, windowRef: {}, load: async () => ({
    render(host, opts) { options = opts; return 'widget'; }, remove() { removed++; } }) });
  challenge.mount(form, button); assert.equal(button.disabled, true); await new Promise(r => setImmediate(r));
  options.callback('single-token'); assert.equal(button.disabled, false); assert.equal(challenge.takeToken(), 'single-token');
  assert.throws(() => challenge.takeToken()); assert.equal(removed, 1);
  options.callback('stale-token'); assert.throws(() => challenge.takeToken());
});
