import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { guideDeploymentPolicy } from '../worker/src/guide-deployment-policy.js';
import { prepareGuideExpoProposal, expoReservationProjection, requireGuideExpoState, setHostedGuideExpoActivation } from '../dev/guide-expo-proposal.js';
import { GUIDE_CF_ACCOUNT, GUIDE_CF_PRODUCTION_NAMESPACE } from '../dev/guide-cloudflare-admin.js';
import { readGuideBaseline } from '../dev/guide-activation.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { createHostedGuideClient } from '../src/guide-hosted-client.js';
import release from '../src/guide-browser-release.json' with { type: 'json' };

const proposal = () => prepareGuideExpoProposal(readGuideBaseline());
const client = n => n.toString(16).padStart(64, '0');
const reserve = (object, n, operation = 'answer') => object.fetch(new Request('https://internal/reserve', {
  method: 'POST', body: JSON.stringify({ client: client(n), operation }) }));
const releaseLease = (object, leaseId) => object.fetch(new Request('https://internal/release', {
  method: 'POST', body: JSON.stringify({ leaseId }) }));

test('expo frontend selection is explicit, idempotent and does not change provider secrets/model settings', () => {
  const source = 'chatEnabled: true, enabled: false,\n endpoint: "public"';
  const selected = setHostedGuideExpoActivation(source);
  assert.match(selected, /enabled: true/); assert.match(selected, /timeoutMs: 45000/);
  assert.equal(setHostedGuideExpoActivation(selected), selected);
  assert.throws(() => setHostedGuideExpoActivation(selected.replace('45000', '90000')));
  assert.ok(!selected.includes('gpt-5.4'));
});

test('expo state inspection pins code, complete phase, production namespace and secret names', () => {
  const p = proposal(), hash = 'a'.repeat(64);
  const state = { account: GUIDE_CF_ACCOUNT, worker: 'rutgers-core-guide', accountSubdomain: 'hhe7',
    routeEnabled: true, previewsEnabled: false, hasPlaintextCredentialBinding: false, hasPublicGuard: true,
    providerManualRedirects: true, releaseVersion: p.profiles.live.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION,
    deployedCodeSha256: hash, deployedKnowledgeMatches: true, approvedFacts: 116, latestVersion: 'active',
    activeVersions: [{ version_id: 'active', percentage: 100 }], vars: p.profiles.live.vars,
    durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: GUIDE_CF_PRODUCTION_NAMESPACE }],
    secretNames: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY'] };
  assert.doesNotThrow(() => requireGuideExpoState(state, p, 'live', hash));
  for (const mutate of [s => { s.vars.GUIDE_VERIFICATION_ONLY = '1'; }, s => { s.deployedCodeSha256 = 'b'.repeat(64); },
    s => { s.durableBinding[0].namespaceId = 'b'.repeat(32); }, s => { s.secretNames.pop(); }]) {
    const changed = structuredClone(state); mutate(changed); assert.throws(() => requireGuideExpoState(changed, p, 'live', hash));
  }
});

test('expo proposal never mutates development settings; unknown/partial profiles fail closed', () => {
  const baseline = readGuideBaseline(), before = structuredClone(baseline);
  const p = prepareGuideExpoProposal(baseline); assert.deepEqual(baseline, before);
  assert.equal(baseline.vars.GUIDE_LIFETIME_BUDGET_MICRO_USD, '2000000');
  assert.equal(guideDeploymentPolicy(baseline.vars).concurrent, 2);
  assert.equal(p.profiles.verification.vars.GUIDE_ENABLED, '0');
  assert.equal(p.profiles.verification.vars.GUIDE_ENABLE_WEB_SEARCH, '0');
  assert.equal(p.profiles.live.vars.GUIDE_DAILY_BUDGET_MICRO_USD, p.profiles.live.vars.GUIDE_LIFETIME_BUDGET_MICRO_USD);
  assert.equal(expoReservationProjection(160, 40).reservedMicroUsd, 55240800);
  assert.equal(expoReservationProjection(160, 40).maximumProviderAttempts, 360);
  for (const change of [{ GUIDE_EXPO_PROFILE: 'other' }, { GUIDE_DAILY_BUDGET_MICRO_USD: '20000000' },
    { GUIDE_OPENAI_MODEL: 'gpt-5.4' }, { GUIDE_SEARCH_OPENAI_MODEL: 'gpt-5.4-2026-03-05' },
    { GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '150' }, { GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000' }]) {
    assert.throws(() => guideDeploymentPolicy({ ...p.profiles.live.vars, ...change }));
  }
});

test('six concurrent expo reservations succeed, seventh waits for release; shared IP and global minute caps remain durable', async () => {
  const vars = proposal().profiles.live.vars, storage = new GuideMemoryStorage();
  const object = new GuideBudget({ storage }, vars);
  const first = await Promise.all(Array.from({ length: 6 }, (_, i) => reserve(object, i + 1)));
  assert.ok(first.every(r => r.status === 200)); assert.equal((await reserve(object, 7)).status, 429);
  for (const r of first) await releaseLease(object, (await r.json()).leaseId);
  for (let i = 0; i < 20; i++) {
    const r = await reserve(object, 8); assert.equal(r.status, 200); await releaseLease(object, (await r.json()).leaseId);
  }
  assert.equal((await reserve(object, 8)).status, 429);
  let n = 100;
  while (storage.data.get('ledger').minuteCalls < 120) {
    const r = await reserve(object, n++); assert.equal(r.status, 200); await releaseLease(object, (await r.json()).leaseId);
  }
  const restarted = new GuideBudget({ storage }, vars); assert.equal((await reserve(restarted, 999)).status, 429);
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 120);
});

test('expo cumulative money/attempt caps survive midnight and restart, without refunding failures', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-29T12:00:00Z') });
  const vars = proposal().profiles.live.vars, storage = new GuideMemoryStorage();
  const ledger = { day: Math.floor(Date.now() / 86400000), minute: Math.floor(Date.now() / 60000),
    lifetimeSpent: 89000000, lifetimeAttempts: 100, dailySpent: 70000000, dailyCalls: 100,
    dailyAdmissions: 100, clients: {}, leases: [] };
  storage.data.set('ledger', ledger);
  let object = new GuideBudget({ storage }, vars);
  let r = await reserve(object, 1, 'web_search'); assert.equal(r.status, 200); await releaseLease(object, (await r.json()).leaseId);
  r = await reserve(object, 2, 'web_search'); assert.equal(r.status, 429);
  assert.equal(storage.data.get('ledger').lifetimeSpent, 89612700);
  t.mock.timers.tick(86400000); object = new GuideBudget({ storage }, vars);
  assert.equal((await reserve(object, 3, 'web_search')).status, 429);
  const remaining = storage.data.get('ledger'); remaining.lifetimeAttempts = 600;
  storage.data.set('ledger', remaining); assert.equal((await reserve(object, 4)).status, 429);
});

test('verification-only validates real-handler proof flow but never reads OpenAI credentials or reserves provider money', async () => {
  const env = { ...proposal().profiles.verification.vars, GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-turnstile-secret' }, storage = new GuideMemoryStorage();
  Object.defineProperty(env, 'OPENAI_API_KEY', { get() { assert.fail('Verification must not read provider key'); } });
  const object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => n, get: () => ({ fetch: r => object.fetch(r) }) };
  let verifications = 0;
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl() { assert.fail('No paid transport'); },
    challengeFetchImpl: async () => { verifications++; return Response.json({ success: true, hostname: 'jl42r.github.io',
      action: 'core-guide', challenge_ts: new Date().toISOString() }); } });
  const ask = proof => handle(new Request('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1',
      ...(proof ? { 'X-Guide-Turnstile': proof } : {}) }, body: JSON.stringify({ request: {}, webConsent: true }) }), env);
  assert.equal((await ask(null)).status, 403);
  assert.equal((await (await ask('valid-proof')).json()).error.code, 'guide_verification_only');
  assert.equal((await ask('valid-proof')).status, 403);
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 0); assert.equal(storage.data.get('ledger').lifetimeSpent, 0);
  assert.equal(verifications, 2);
});

test('expo actual handler uses full model for approved answers/verifier and mini for search, preserving follow-up citations', async () => {
  const env = { ...proposal().profiles.live.vars, OPENAI_API_KEY: 'fake-expo-key', GUIDE_TURNSTILE_SECRET_KEY: 'fake-proof-key',
    GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' };
  const storage = new GuideMemoryStorage(), calls = [], object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => n, get: () => ({ fetch: r => object.fetch(r) }) };
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl: fakeReleasedGuideFetch(calls),
    challengeFetchImpl: async () => Response.json({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }) });
  let proof = 0;
  const browser = createHostedGuideClient({ enabled: true, publicAccess: true, expoProfile: 'core-expo-2026-v1', timeoutMs: 45000,
    endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist', pageOrigin: 'https://jl42r.github.io', release,
    getChallengeToken: () => 'expo-proof-' + (++proof), fetchImpl: (url, init) => handle(new Request(url,
      { ...init, headers: { ...init.headers, Origin: 'https://jl42r.github.io', 'CF-Connecting-IP': '192.0.2.1' } }), env) });
  const first = await browser.ask('What is the folding machine?'); assert.equal(first.response.outcome, 'answered');
  const next = await browser.ask('Tell me more'); assert.equal(next.response.topicId, first.response.topicId); assert.ok(next.response.factReferences.length);
  const ise = await browser.ask('What is industrial and systems engineering?'); assert.equal(ise.response.outcome, 'answered');
  const web = await browser.ask('Where is the Rutgers Spring 2027 academic calendar?', { webConsent: true });
  assert.equal(web.status, 'answered'); assert.ok(web.citations.length);
  assert.ok(calls.filter(c => !c.tools?.length).every(c => c.model === env.GUIDE_OPENAI_MODEL));
  assert.ok(calls.some(c => c.text?.format?.name === 'guide_grounding_check'));
  assert.equal(calls.filter(c => c.tools?.length)[0].model, env.GUIDE_SEARCH_OPENAI_MODEL);
  assert.equal(storage.data.get('ledger').lifetimeSpent, 6 * 96040 + 612700);
});
