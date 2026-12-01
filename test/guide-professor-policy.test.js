import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareGuideProfessorProposal, professorCapacity, requirePreviousGuideVerificationState, PREVIOUS_VERIFICATION_VERSION,
  PREVIOUS_VERIFICATION_HASH } from '../dev/guide-professor-proposal.js';
import { GUIDE_CF_ACCOUNT, GUIDE_CF_PRODUCTION_NAMESPACE } from '../dev/guide-cloudflare-admin.js';
import { prepareGuideExpoProposal } from '../dev/guide-expo-proposal.js';
import { readGuideBaseline } from '../dev/guide-activation.js';
import { guideDeploymentPolicy, GUIDE_PROFESSOR_PROFILE } from '../worker/src/guide-deployment-policy.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { createHostedGuideClient } from '../src/guide-hosted-client.js';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { fakeTechnicalGuideFetch } from '../test-support/guide-technical-fixtures.js';
import release from '../src/guide-browser-release.json' with { type: 'json' };

const proposal = () => prepareGuideProfessorProposal(readGuideBaseline());
const client = n => n.toString(16).padStart(64, '0');
const post = (object, path, body) => object.fetch(new Request('https://internal/' + path, { method: 'POST', body: JSON.stringify(body) }));
async function dispatch(object, n, operation = 'answer') {
  const r = await post(object, 'reserve', { client: client(n), operation });
  if (r.status === 200) await post(object, 'release', { leaseId: (await r.json()).leaseId });
  return r.status;
}

test('professor proposal is distinct, inactive, preserves original expo and all nonspending settings', () => {
  const baseline = readGuideBaseline(), before = structuredClone(baseline);
  const expo = prepareGuideExpoProposal(baseline), p = proposal();
  assert.deepEqual(baseline, before);
  assert.equal(p.reserveCapUsd, 9); assert.equal(p.prepaidUsd, null);
  assert.equal(expo.profiles.live.vars.GUIDE_LIFETIME_BUDGET_MICRO_USD, '90000000');
  assert.equal(expo.profiles.live.vars.GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS, '600');
  assert.deepEqual(p.profiles.off, expo.profiles.off);
  assert.deepEqual(p.profiles.verification, expo.profiles.verification);
  const expected = structuredClone(expo.profiles.live);
  Object.assign(expected.vars, { GUIDE_EXPO_PROFILE: GUIDE_PROFESSOR_PROFILE,
    GUIDE_DAILY_BUDGET_MICRO_USD: '9000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '9000000', GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '80' });
  assert.deepEqual(p.profiles.live, expected);
  const policy = guideDeploymentPolicy(p.profiles.live.vars);
  assert.equal(policy.dailyCalls, 80); assert.equal(policy.maximumLifetimeBudget, 9000000);
  assert.equal(policy.concurrent, 6); assert.equal(policy.clientCalls, 20);
});

test('emergency rollback permits inactive newer upload only for exact known verification version, code, flags and namespace', () => {
  const baseline = readGuideBaseline();
  const state = { account: GUIDE_CF_ACCOUNT, worker: 'rutgers-core-guide', accountSubdomain: 'hhe7',
    routeEnabled: true, previewsEnabled: false, hasPlaintextCredentialBinding: false, hasPublicGuard: true,
    providerManualRedirects: true, releaseVersion: proposal().profiles.verification.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION,
    deployedCodeSha256: PREVIOUS_VERIFICATION_HASH, deployedKnowledgeMatches: true, approvedFacts: 116, latestVersion: 'newer-inactive-upload',
    activeVersions: [{ version_id: PREVIOUS_VERIFICATION_VERSION, percentage: 100 }], vars: proposal().profiles.verification.vars,
    durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: GUIDE_CF_PRODUCTION_NAMESPACE }],
    secretNames: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY'] };
  assert.doesNotThrow(() => requirePreviousGuideVerificationState(state, baseline));
  for (const mutate of [s => { s.activeVersions[0].version_id = 'other'; }, s => { s.deployedCodeSha256 = 'a'.repeat(64); },
    s => { s.vars.GUIDE_ENABLED = '1'; }, s => { s.vars.GUIDE_ENABLE_WEB_SEARCH = '1'; },
    s => { s.durableBinding[0].namespaceId = 'b'.repeat(32); }, s => { s.activeVersions[0].percentage = 50; }]) {
    const changed = structuredClone(state); mutate(changed);
    assert.throws(() => requirePreviousGuideVerificationState(changed, baseline));
  }
});

test('professor policy rejects partial/mixed caps, model aliases, price reductions and staging', () => {
  const env = proposal().profiles.live.vars;
  for (const [key, value] of Object.entries(env)) {
    if (!['GUIDE_EXPO_PROFILE', 'GUIDE_OPENAI_MODEL', 'GUIDE_SEARCH_OPENAI_MODEL', 'GUIDE_ANSWER_MODE'].includes(key) &&
        !/BUDGET|RATE|LIFETIME_REQUESTS/.test(key)) continue;
    const missing = { ...env }; delete missing[key];
    // No profile selects the legacy policy, whose dollar ceiling still rejects $9/day.
    if (key !== 'GUIDE_EXPO_PROFILE') assert.throws(() => guideDeploymentPolicy(missing), key);
    assert.throws(() => guideDeploymentPolicy({ ...env, [key]: value + 'x' }), key);
  }
  for (const change of [{ GUIDE_DAILY_BUDGET_MICRO_USD: '90000000' }, { GUIDE_LIFETIME_BUDGET_MICRO_USD: '90000000' },
    { GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '60' }, { GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '600' },
    { GUIDE_EXPO_PROFILE: 'core-expo-2026-v1' }, { GUIDE_STAGING_TEST_MODE: 'test' },
    { GUIDE_OPENAI_MODEL: 'gpt-5.4' }, { GUIDE_SEARCH_OPENAI_MODEL: 'gpt-5.4-mini' }]) {
    assert.throws(() => guideDeploymentPolicy({ ...env, ...change }));
  }
});

test('unknown ledger is unknown; capacity subtracts reservations AND attempts without refunding', () => {
  assert.equal(professorCapacity().known, false);
  assert.deepEqual(professorCapacity({ lifetimeSpent: 2000000, lifetimeAttempts: 20 }), {
    known: true, remainingMicroUsd: 7000000, remainingAttempts: 60,
    localTwoCallTurns: 30, officialTurns: 11, technicalTurns: 9 });
  assert.equal(professorCapacity({ lifetimeSpent: 9000000, lifetimeAttempts: 80 }).technicalTurns, 0);
  assert.equal(professorCapacity({ lifetimeSpent: 90000001, lifetimeAttempts: 81 }).remainingMicroUsd, 0);
  for (const n of [-1, NaN, 1.5, '0', undefined]) assert.throws(() => professorCapacity({ lifetimeSpent: n, lifetimeAttempts: 0 }));
});

test('original durable ledger semantics survive legacy -> professor -> off -> expo, midnight and restarts', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T16:00:00Z') });
  const storage = new GuideMemoryStorage(), p = proposal();
  let object = new GuideBudget({ storage }, p.profiles.off.vars);
  assert.equal(await dispatch(object, 1), 200);
  const prior = storage.data.get('ledger').lifetimeSpent;
  object = new GuideBudget({ storage }, p.profiles.live.vars);
  assert.equal(await dispatch(object, 2), 200);
  assert.equal(storage.data.get('ledger').lifetimeSpent, prior + 96040);
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 2);
  object = new GuideBudget({ storage }, p.profiles.off.vars);
  await post(object, 'admit', { client: client(3) });
  assert.equal(storage.data.get('ledger').lifetimeSpent, prior + 96040);
  t.mock.timers.tick(86400000);
  object = new GuideBudget({ storage }, prepareGuideExpoProposal(readGuideBaseline()).profiles.live.vars);
  assert.equal(await dispatch(object, 4, 'web_search'), 200);
  const ledger = storage.data.get('ledger');
  assert.equal(ledger.lifetimeSpent, prior + 96040 + 612700);
  assert.equal(ledger.lifetimeAttempts, 3); assert.equal(ledger.dailySpent, 612700);
});

test('professor rejects exhausted historical dollars/attempts and $9/day without profile; no ledger write', async () => {
  const env = proposal().profiles.live.vars;
  for (const [spent, attempts] of [[9000000, 1], [10000000, 1], [0, 80], [0, 600]]) {
    const storage = new GuideMemoryStorage();
    const ledger = { day: 0, minute: 0, lifetimeSpent: spent, lifetimeAttempts: attempts, dailySpent: 0,
      dailyCalls: 0, dailyAdmissions: 0, clients: {}, leases: [] };
    storage.data.set('ledger', structuredClone(ledger));
    assert.equal(await dispatch(new GuideBudget({ storage }, env), 1), 429);
    assert.deepEqual(storage.data.get('ledger'), ledger);
  }
  const partial = { ...env }; delete partial.GUIDE_EXPO_PROFILE;
  assert.equal(await dispatch(new GuideBudget({ storage: new GuideMemoryStorage() }, partial), 1), 503);
});

test('professor dollar exhaustion survives midnight and attempt exhaustion survives promotion checks', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T16:00:00Z') });
  const storage = new GuideMemoryStorage(), env = proposal().profiles.live.vars;
  const object = new GuideBudget({ storage }, env);
  // All-technical turns comprise two independent conservative reservations.
  for (let n = 1; n <= 12; n++) {
    assert.equal(await dispatch(object, n, 'web_search'), 200);
    assert.equal(await dispatch(object, n), 200);
  }
  assert.equal(storage.data.get('ledger').lifetimeSpent, 8504880);
  assert.equal(await dispatch(object, 20, 'web_search'), 429);
  t.mock.timers.tick(86400000);
  assert.equal(await dispatch(new GuideBudget({ storage }, env), 20, 'web_search'), 429);
  // A failed dispatch has no refund; only concurrency is released.
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 24);
});

test('ten rapid two-call questions on one IP fit exactly; next dispatch is throttled, no retry', async () => {
  const storage = new GuideMemoryStorage(), object = new GuideBudget({ storage }, proposal().profiles.live.vars);
  for (let n = 0; n < 10; n++) {
    assert.equal((await post(object, 'admit', { client: client(1) })).status, 200);
    assert.equal(await dispatch(object, 1), 200); assert.equal(await dispatch(object, 1), 200);
  }
  assert.equal(await dispatch(object, 1), 429);
  assert.equal(storage.data.get('ledger').lifetimeSpent, 1920800);
  assert.equal(storage.data.get('ledger').lifetimeAttempts, 20);
});

test('professor handler retains folded topic, typo handling and pinned full/mini dispatch', async () => {
  const env = { ...proposal().profiles.live.vars, OPENAI_API_KEY: 'fake-professor-key',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-proof-key', GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' };
  const storage = new GuideMemoryStorage(), calls = [], object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => { assert.equal(n, 'guide-budget-v1'); return n; }, get: () => ({ fetch: r => object.fetch(r) }) };
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl: fakeTechnicalGuideFetch(calls),
    challengeFetchImpl: async () => Response.json({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }) });
  let proof = 0;
  const browser = createHostedGuideClient({ enabled: true, publicAccess: true, expoProfile: 'core-expo-2026-v1', timeoutMs: 45000,
    endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist', pageOrigin: 'https://jl42r.github.io', release,
    getChallengeToken: () => 'professor-proof-' + (++proof), fetchImpl: (url, init) => handle(new Request(url,
      { ...init, headers: { ...init.headers, Origin: 'https://jl42r.github.io', 'CF-Connecting-IP': '192.0.2.1' } }), env) });
  const first = await browser.ask('How does the folding machine in Room 116 work?');
  assert.equal(first.response.outcome, 'answered');
  const next = await browser.ask('Tell me more'); assert.equal(next.response.topicId, first.response.topicId);
  const typo = await browser.ask('Explain Gaussian splatting algorithims using primary sources.', { webConsent: true });
  assert.equal(typo.status, 'answered'); assert.ok(typo.citations.length);
  assert.equal(typo.verification, 'external-evidence-v1');
  await browser.ask('Where is the Rutgers Spring 2027 academic calendar?', { webConsent: true });
  assert.ok(calls.filter(c => !c.tools?.length).every(c => c.model === env.GUIDE_OPENAI_MODEL));
  assert.equal(calls.filter(c => c.tools?.length)[0].model, env.GUIDE_SEARCH_OPENAI_MODEL);
  assert.equal(proof, 4);
});
