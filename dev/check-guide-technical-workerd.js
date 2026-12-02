import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { fakeTechnicalGuideFetch } from '../test-support/guide-technical-fixtures.js';
import { prepareGuideExpoProposal } from './guide-expo-proposal.js';
import { readGuideBaseline } from './guide-activation.js';
import { fakeAutomaticGuideFetch } from '../test-support/guide-automatic-fixtures.js';
import { prepareGuideProfessorProposal } from './guide-professor-proposal.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from '../src/guide-research-authorization.js';

const automatic = process.argv[2] === '--automatic';
if (process.argv.length !== (automatic ? 3 : 2)) throw new Error('Use only --automatic or no arguments; all upstream transport is fake.');
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url)), path = root + '/tmp/guide-technical-native-' + Date.now();
mkdirSync(path, { recursive: true });
const bundle = await build({ entryPoints: ['worker/src/public-guide.js'], bundle: true, platform: 'browser', format: 'esm', write: false });
const calls = [], sourceCalls = [], transport = (automatic ? fakeAutomaticGuideFetch : fakeTechnicalGuideFetch)(calls, sourceCalls);
const env = { ...(automatic ? prepareGuideProfessorProposal : prepareGuideExpoProposal)(readGuideBaseline()).profiles.live.vars, OPENAI_API_KEY: 'fake-native-technical-key',
  GUIDE_TURNSTILE_SECRET_KEY: 'fake-native-turnstile', GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' };
const create = () => new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'technical-native-local', modules: true,
  script: bundle.outputFiles[0].text, compatibilityDate: '2026-11-24', bindings: env,
  durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } }, outboundService: async request => {
    if (request.url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') return Response.json({ success: true,
      hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() });
    return transport(request.url, { method: request.method, redirect: 'manual', credentials: 'omit',
      headers: Object.fromEntries(request.headers), ...(request.method === 'POST' ? { body: await request.text() } : {}) });
  } }], resourcePersistencePath: path, telemetry: { enabled: false } }));
let runtime = create(), id = 0;
const ask = (question, proof, context = [], clientIp = '192.0.2.1') => runtime.dispatchFetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', {
  method: 'POST', headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': clientIp,
    ...(proof ? { 'X-Guide-Turnstile': proof } : {}) }, body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'technical-' + (++id), question,
      temporaryContext: { topicIds: context, specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true,
      ...(automatic ? { researchAuthorization: GUIDE_RESEARCH_AUTHORIZATION, previousQuestion: null } : {}) })
});
try {
  assert.equal((await ask('Explain Gaussian splatting', null)).status, 403); assert.equal(calls.length, 0);
  const mixed = await (await ask('How does the Room 116 folding machine work? Give a general technical explanation.', 'mixed-proof')).json();
  assert.equal(mixed.status, 'answered'); assert.equal(mixed.approvedLocal.topicId, 'continuous-sheet-folding');
  assert.equal(calls.length, automatic ? 4 : 2); assert.equal(sourceCalls.length, 1);
  assert.equal((await ask('Explain Gaussian splatting', 'mixed-proof')).status, 403); assert.equal(calls.length, automatic ? 4 : 2);
  await runtime.dispose(); runtime = create();
  assert.equal((await ask('Explain Gaussian splatting', 'mixed-proof')).status, 403); assert.equal(calls.length, automatic ? 4 : 2);
  for (const question of ['Explain Gaussian splatting', 'Compare PLA and PETG materials for 3D printing.', 'Explain additive manufacturing.']) {
    const result = await (await ask(question, 'technical-' + id)).json(); assert.equal(result.status, 'answered');
    assert.equal(result.verification, 'external-evidence-v1');
  }
  const calendar = await (await ask('When does the Rutgers Spring 2027 academic calendar semester begin?', 'calendar-proof')).json();
  assert.equal(calendar.status, 'answered'); assert.equal(calendar.sourcePolicy, 'rutgers-official-v1');
  assert.equal(calls.length, automatic ? 20 : 9); assert.equal(sourceCalls.length, automatic ? 5 : 4);
  if (automatic) {
    assert.equal(calendar.researchVerification, 'retrieved-evidence-v1');
    // Five research questions use this client's unchanged 20-provider/minute
    // allowance. Confirm it fails closed; test local answers with another visitor.
    const limited = await ask('How does the folding machine operate?', 'rate-proof');
    assert.equal(limited.headers.get('X-Guide-Provider-Calls'), '0');
    assert.equal(limited.headers.get('X-Guide-Failure-Reason'), 'durable_limit');
    const local = await ask('How does the folding machine operate?', 'local-proof', [], '192.0.2.2');
    assert.equal(local.headers.get('X-Guide-Provider-Calls'), '2');
    assert.equal(local.headers.get('X-Guide-Generation'), 'succeeded');
    assert.equal(local.headers.get('X-Guide-Verification'), 'passed');
    assert.equal((await local.json()).response.topicId, 'continuous-sheet-folding');
    assert.equal(sourceCalls.length, 5);
  }
  console.log(JSON.stringify({ passed: true, mode: automatic ? 'native_public_worker_automatic_research_fake_upstreams' : 'native_public_worker_source_aware_fake_upstreams',
    fakeProviderCalls: calls.length, boundedSourceGETs: sourceCalls.length, mixedApprovedAndExternal: true,
    replaySurvivesRestart: true, realOpenAICalls: 0 }));
} finally { await runtime.dispose(); }
