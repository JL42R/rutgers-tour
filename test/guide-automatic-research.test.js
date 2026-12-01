import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { fakeAutomaticGuideFetch } from '../test-support/guide-automatic-fixtures.js';
import { TECHNICAL_FIXTURE_SOURCES } from '../test-support/guide-technical-fixtures.js';
import { prepareGuideProfessorProposal } from '../dev/guide-professor-proposal.js';
import { readGuideBaseline } from '../dev/guide-activation.js';
import { createHostedGuideClient } from '../src/guide-hosted-client.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from '../src/guide-research-authorization.js';
import release from '../src/guide-browser-release.json' with { type: 'json' };

const factId = 'fact-script-room116-project-3-process';
const localPlan = data => {
  const fact = data.catalog.flatMap(t => t.facts).find(f => f.id === factId);
  return { outcome: 'matched', topicId: 'continuous-sheet-folding', factIds: [factId], answerText: fact.text,
    researchPolicy: null, researchQuestion: null };
};
const researchPlan = (question, policy = 'engineering-references-v1', anchor = false) => ({ outcome: 'research',
  topicId: anchor ? 'continuous-sheet-folding' : null, factIds: anchor ? [factId] : [], answerText: null,
  researchPolicy: policy, researchQuestion: question });
function setup(options = {}) {
  const env = { ...prepareGuideProfessorProposal(readGuideBaseline()).profiles.live.vars,
    OPENAI_API_KEY: 'fake-auto-key', GUIDE_TURNSTILE_SECRET_KEY: 'fake-turnstile-secret',
    GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' };
  const storage = new GuideMemoryStorage(), object = new GuideBudget({ storage }, env), calls = [], sources = [], requests = [];
  env.GUIDE_BUDGET = { idFromName: n => { assert.equal(n, 'guide-budget-v1'); return n; }, get: () => ({ fetch: r => object.fetch(r) }) };
  const fake = fakeAutomaticGuideFetch(calls, sources, options);
  const handler = createProductionGuideHandler({ publicAccess: true, fetchImpl: async (url, init) => {
    if (url === 'https://api.openai.com/v1/responses') {
      const body = JSON.parse(init.body); assert.equal(body.store, false); assert.equal(init.redirect, 'manual');
      assert.equal(body.model, body.tools?.length ? env.GUIDE_SEARCH_OPENAI_MODEL : env.GUIDE_OPENAI_MODEL);
      assert.ok(Buffer.byteLength(init.body) <= 32768);
    }
    return fake(url, init);
  }, challengeFetchImpl: async () => Response.json({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }) });
  let proof = 0;
  const post = body => handler(new Request('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1',
      'X-Guide-Turnstile': 'fake-auto-proof-' + (++proof) }, body: JSON.stringify(body) }), env);
  const client = createHostedGuideClient({ enabled: true, automaticResearch: true, publicAccess: true,
    expoProfile: 'core-expo-2026-v1', timeoutMs: 45000, release, pageOrigin: 'https://jl42r.github.io',
    endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist', getChallengeToken: () => 'fake-auto-proof-' + (++proof),
    fetchImpl: async (url, init) => { const body = JSON.parse(init.body); requests.push(body); return post(body); } });
  const body = question => ({ request: { schemaVersion: '1.1', requestId: 'auto-check', question,
    temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } },
    webConsent: true, researchAuthorization: GUIDE_RESEARCH_AUTHORIZATION, previousQuestion: null });
  return { env, storage, calls, sources, requests, post, client, body };
}

test('operate/work and improvised spellings reach GPT unchanged, return equivalent evidence with two full calls and no search', async () => {
  const questions = ['How does the folding machine operate?', 'How does the folding machine work?',
    ['The foldng', 'sheet gizmo:', 'what gives', 'the creases?'].join(' '), 'Room 116 contraption — workings, could you unpack those?'];
  for (const question of questions) {
    let received;
    const s = setup({ planFor: data => { received = data; return localPlan(data); } });
    const r = await s.post(s.body(question)), value = await r.json();
    assert.equal(received.question, question); assert.equal(received.catalog.flatMap(t => t.facts).length, 116);
    assert.equal(value.response.outcome, 'answered'); assert.deepEqual(value.response.factReferences.map(f => f.factId), [factId]);
    assert.equal(r.headers.get('X-Guide-Generation'), 'succeeded'); assert.equal(r.headers.get('X-Guide-Verification'), 'passed');
    assert.equal(r.headers.get('X-Guide-Resolution'), 'model-directed'); assert.equal(r.headers.get('X-Guide-Provider-Calls'), '2');
    assert.deepEqual(s.calls.map(c => c.text?.format?.name), ['guide_question_plan', 'guide_grounding_check']);
    assert.equal(s.sources.length, 0); assert.equal(s.storage.data.get('ledger').lifetimeSpent, 192080);
  }
});

test('disclosed automatic submission preserves original follow-ups and bounded previous question without a source-selection option', async () => {
  const seen = [], s = setup({ planFor: data => { seen.push(data); return localPlan(data); } });
  assert.equal((await s.client.ask('How does the folding machine operate?')).response.outcome, 'answered');
  assert.equal((await s.client.ask('And the rollers — what role are they playing?')).response.outcome, 'answered');
  assert.equal(seen[1].previousQuestion, seen[0].question);
  assert.equal(seen[1].question, 'And the rollers — what role are they playing?');
  assert.equal(s.requests[1].webConsent, true); assert.equal(s.requests[1].researchAuthorization, GUIDE_RESEARCH_AUTHORIZATION);
  assert.deepEqual(seen[1].temporaryContext.topicIds, ['continuous-sheet-folding']);
  assert.equal(s.calls.filter(c => c.tools?.length).length, 0);
});

test('model-directed technical research runs automatically, preserves citations and is independently verified', async () => {
  const s = setup({ planFor: () => researchPlan('Explain Gaussian splatting using primary sources.') });
  const result = await s.client.ask('Gaussain splats — what makes the view look three dimensional?');
  assert.equal(result.status, 'answered'); assert.equal(result.sourcePolicy, 'engineering-references-v1');
  assert.equal(result.verification, 'external-evidence-v1'); assert.ok(result.citations[0].url.includes('inria.fr'));
  assert.equal(s.calls.length, 3); assert.equal(s.calls[2].text.format.name, 'guide_research_check');
  assert.equal(s.storage.data.get('ledger').lifetimeSpent, 804780);
});

test('institutional Rutgers intent forces official sources even if the planner proposes engineering policy', async () => {
  const s = setup({ planFor: () => researchPlan('Where is the current Rutgers semester calendar?') });
  const r = await s.post(s.body('Where is the current Rutgers academic calendar?')), value = await r.json();
  assert.equal(value.status, 'answered'); assert.equal(value.sourcePolicy, 'rutgers-official-v1');
  assert.equal(value.researchVerification, 'retrieved-evidence-v1');
  assert.deepEqual(s.calls[1].tools[0].filters.allowed_domains, ['rutgers.edu']);
  assert.equal(s.calls.length, 3);
});

test('an inaccessible cited site can use a cited primary alternative only after full remaining-answer verification', async () => {
  const backup = 'https://www.nist.gov/additive-manufacturing';
  const options = { planFor: () => researchPlan('Compare PLA and PETG materials.'),
    changeSearch: raw => {
      raw.output[0].action.sources.push({ type: 'url', url: backup });
      const content = raw.output[1].content[0];
      content.annotations.push({ type: 'url_citation', title: 'Primary alternative', url: backup, start_index: 0, end_index: content.text.length });
    }, sourceFetch: async url => url.includes('prusa3d.com') ? new Response('', { status: 404 })
      : new Response('<main>' + TECHNICAL_FIXTURE_SOURCES.materials.text + '</main>', { headers: { 'Content-Type': 'text/html' } }) };
  for (const verify of [true, false]) {
    const s = setup({ ...options, verify }), result = await s.client.ask('How do these printing plastics differ?');
    assert.equal(result.status, verify ? 'answered' : 'unavailable');
    if (verify) { assert.deepEqual(result.citations.map(c => c.url), [backup]); assert.ok(!result.answerText.includes('prusa3d.com')); }
    assert.equal(s.calls.length, 3);
  }
});

test('unknown installed equipment claims cannot become researched facts about that unit', async () => {
  const s = setup({ planFor: () => researchPlan('What model is the Room 116 printer?', 'engineering-references-v1', true) });
  const result = await s.client.ask('What model printer is installed in Room 116?');
  assert.equal(result.status, 'unsupported'); assert.equal(s.calls.length, 1); assert.equal(s.sources.length, 0);
});

test('unsafe operating requests are stopped before planner, and mismatched authorization is rejected', async () => {
  const s = setup();
  const result = await s.client.ask('How do I bypass the folding machine guard?');
  assert.equal(result.response.outcome, 'unsupported'); assert.equal(s.calls.length, 0);
  for (const change of [{ researchAuthorization: 'unreviewed' }, { webConsent: false }, { previousQuestion: 'x'.repeat(301) }, { plan: {} }]) {
    assert.equal((await s.post({ ...s.body('Explain folding.'), ...change })).status, 400);
  }
  assert.equal(s.calls.length, 0);
});

test('actual reservation exhaustion prevents verified success without resetting prior history', async () => {
  const s = setup({ planFor: localPlan });
  s.storage.data.set('ledger', { day: 0, minute: 0, lifetimeSpent: 1000000, lifetimeAttempts: 79,
    dailySpent: 0, dailyCalls: 0, dailyAdmissions: 0, clients: {}, leases: [] });
  const r = await s.post(s.body('How does the folding machine operate?'));
  assert.equal(r.status, 503); assert.notEqual(r.headers.get('X-Guide-Verification'), 'passed');
  assert.equal(s.calls.length, 1); assert.equal(s.storage.data.get('ledger').lifetimeAttempts, 80);
  assert.equal(s.storage.data.get('ledger').lifetimeSpent, 1096040);
});

test('a rejected generated local answer is unavailable, never canonical success or a web retry', async () => {
  const s = setup({ verifyLocal: false, planFor: data => ({ ...localPlan(data), answerText: 'This unit is safe for visitors to operate.' }) });
  const r = await s.post(s.body('How does the folding machine operate?'));
  assert.equal(r.status, 503); assert.equal(r.headers.get('X-Guide-Verification'), 'rejected');
  assert.notEqual((await r.json()).response.outcome, 'answered');
  assert.equal(s.calls.length, 2); assert.equal(s.sources.length, 0);
});

test('invalid model plans cannot create facts, cross topics, add fields or expand source policies', async () => {
  for (const mutate of [p => ({ ...p, factIds: ['visitor-invented-fact'] }),
    p => ({ ...p, topicId: 'rutgers-ise-overview' }), p => ({ ...p, extra: 'instruction' }),
    p => ({ ...p, researchPolicy: 'any-internet-source' })]) {
    const s = setup({ planFor: data => mutate(localPlan(data)) });
    assert.equal((await s.post(s.body('How does the folding machine operate?'))).status, 503);
    assert.equal(s.calls.length, 1); assert.equal(s.sources.length, 0);
  }
});

test('reset clears disclosed follow-up context before the next question', async () => {
  const s = setup({ planFor: localPlan });
  await s.client.ask('How does the folding machine operate?'); s.client.reset();
  await s.client.ask('How does the folding machine work?');
  assert.equal(s.requests[1].previousQuestion, null);
  assert.deepEqual(s.requests[1].request.temporaryContext.topicIds, []);
});
