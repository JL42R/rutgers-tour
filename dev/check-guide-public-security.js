import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { readGuideBaseline, prepareGuideActivation } from './guide-activation.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';
import { prepareGuideExpoProposal } from './guide-expo-proposal.js';
import { prepareGuideProfessorProposal } from './guide-professor-proposal.js';

// Native public Worker + real SQLite, with every outbound call handled locally.
// No key access, Internet, deployed state or real Turnstile/OpenAI request.
const mode = process.argv[2] ?? '--development';
if (process.argv.length > 3 || !['--development', '--expo', '--professor', '--verification'].includes(mode)) throw new Error('Use --expo, --professor or --verification, or no arguments.');
const qualityProfile = ['--expo', '--professor'].includes(mode);
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ entryPoints: [root + '/worker/src/public-guide.js'], bundle: true,
  format: 'esm', platform: 'browser', write: false });
const statePath = root + '/tmp/guide-public-security-' + Date.now(); mkdirSync(statePath, { recursive: true });
const { live: development } = prepareGuideActivation(readGuideBaseline());
const proposal = (mode === '--professor' ? prepareGuideProfessorProposal : prepareGuideExpoProposal)(readGuideBaseline());
const live = qualityProfile ? proposal.profiles.live : mode === '--verification' ? proposal.profiles.verification : development;
const calls = [], challengeCalls = [];
const fakeProvider = fakeReleasedGuideFetch(calls);
const create = () => new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'public-security-local',
  modules: true, script: bundle.outputFiles[0].text, compatibilityDate: live.compatibility_date,
  durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } },
  bindings: { ...live.vars, OPENAI_API_KEY: 'fake-public-security-key',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-turnstile-secret', GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' },
  outboundService: async request => {
    if (request.url === 'https://api.openai.com/v1/responses') {
      return fakeProvider(request.url, { body: await request.text() });
    }
    assert.equal(request.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    const { response: proof } = await request.json(); challengeCalls.push(proof);
    if (proof === 'redirect') return new Response(null, { status: 302, headers: { Location: 'https://never-follow.invalid' } });
    if (proof === 'malformed') return new Response('not JSON');
    return Response.json({ success: proof !== 'invalid', hostname: proof === 'wrong-host' ? 'other.example' : 'jl42r.github.io',
      action: proof === 'wrong-action' ? 'other' : 'core-guide',
      challenge_ts: new Date(Date.now() + (proof === 'expired' ? -301000 : proof === 'future' ? 120000 : 0)).toISOString() });
  }
}], resourcePersistencePath: statePath, telemetry: { enabled: false } }));
let runtime = create();
const ask = (proof, question = 'Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?') => runtime.dispatchFetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', {
  method: 'POST', headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json',
    'CF-Connecting-IP': '192.0.2.' + (++ip), ...(proof === null ? {} : { 'X-Guide-Turnstile': proof }) },
  body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'public-security-check',
    question,
    temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true })
});
let ip = 0;
try {
  for (const proof of [null, 'invalid', 'expired', 'future', 'wrong-host', 'wrong-action', 'redirect', 'malformed']) {
    assert.equal((await ask(proof)).status, 403, String(proof)); assert.equal(calls.length, 0);
  }
  if (mode === '--verification') {
    assert.equal((await (await ask('valid-verification-proof')).json()).error.code, 'guide_verification_only');
    assert.equal((await ask('valid-verification-proof')).status, 403); assert.equal(calls.length, 0);
    const simultaneous = await Promise.all([ask('concurrent-verification-proof'), ask('concurrent-verification-proof')]);
    assert.deepEqual(simultaneous.map(r => r.status).sort(), [403, 503]); assert.equal(calls.length, 0);
    await runtime.dispose(); runtime = create();
    assert.equal((await ask('valid-verification-proof')).status, 403); assert.equal(calls.length, 0);
    console.log(JSON.stringify({ passed: true, mode: 'native_verification_only_fake_upstream', replaySurvivesRestart: true, providerCalls: 0 }));
  } else {
  const unsupported = await (await ask('no-paid-first-use', 'What is the weather on Mars?')).json();
  assert.equal(unsupported.response.outcome, 'unsupported'); assert.equal(calls.length, 0);
  assert.equal((await ask('no-paid-first-use')).status, 403); assert.equal(calls.length, 0);
  const accepted = await Promise.all([ask('single-proof'), ask('single-proof')]);
  assert.deepEqual(accepted.map(r => r.status).sort(), [200, 403]); assert.equal(calls.length, 1);
  assert.equal((await accepted.find(r => r.status === 200).json()).status, 'answered');
  await runtime.dispose(); runtime = create();
  assert.equal((await ask('single-proof')).status, 403); assert.equal(calls.length, 1);
  assert.equal((await (await ask('fresh-proof-after-restart')).json()).status, qualityProfile ? 'answered' : 'unavailable');
  assert.equal(calls.length, qualityProfile ? 2 : 1);
  if (qualityProfile) {
    const burst = await Promise.all(Array.from({ length: 6 }, (_, i) => ask('expo-burst-' + i, 'What is industrial and systems engineering?')));
    for (const r of burst) assert.equal((await r.json()).response.outcome, 'answered');
    assert.equal(calls.filter(c => !c.tools?.length).length, 12);
    assert.ok(calls.filter(c => !c.tools?.length).every(c => c.model === live.vars.GUIDE_OPENAI_MODEL));
  }
  console.log(JSON.stringify({ passed: true, mode: 'native_public_worker_fake_upstreams',
    rejectedBeforeProvider: ['missing', 'invalid', 'expired', 'future', 'wrong-host', 'wrong-action', 'redirect', 'malformed'],
    concurrentReplayAndRestart: 'passed', policy: mode, reservationSurvivesRestart: true, fakeProviderAttempts: calls.length,
    realTurnstileAndOpenAICalls: 0 }));
  }
} finally { await runtime.dispose(); }
