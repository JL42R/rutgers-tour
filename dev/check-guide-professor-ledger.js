import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { prepareGuideProfessorProposal } from './guide-professor-proposal.js';
import { prepareGuideExpoProposal } from './guide-expo-proposal.js';
import { readGuideBaseline } from './guide-activation.js';

// Local-only test harness: no public-handler change, production reader or seeded history.
if (process.argv.length !== 2) throw new Error('Offline only; no arguments.');
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, sourcefile: 'professor-ledger-harness.js', contents: `
  import { GuideBudget as Original } from './worker/src/guide-budget.js';
  export class GuideBudget extends Original {
    async fetch(r) {
      if (new URL(r.url).pathname === '/test-snapshot') return Response.json(await this.storage.get('ledger') ?? null);
      return super.fetch(r);
    }
  }
  export default { fetch(r, env) { return env.GUIDE_BUDGET.get(env.GUIDE_BUDGET.idFromName('guide-budget-v1')).fetch(r); } };
` }, bundle: true, format: 'esm', platform: 'browser', write: false });
const persistence = root + '/tmp/guide-professor-ledger-' + Date.now();
const p = prepareGuideProfessorProposal(readGuideBaseline());
const create = vars => new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'professor-ledger-local',
  modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-11-24', bindings: vars,
  durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } },
  outboundService() { assert.fail('No outbound I/O permitted'); }
}], resourcePersistencePath: persistence, telemetry: { enabled: false } }));
let runtime = create(p.profiles.off.vars);
const post = (path, body) => runtime.dispatchFetch('https://local/' + path, { method: 'POST', body: JSON.stringify(body) });
const snapshot = async () => (await post('test-snapshot', {})).json();
const client = n => n.toString(16).padStart(64, '0');
async function reserve(n, operation = 'answer') {
  const r = await post('reserve', { client: client(n), operation });
  if (r.status === 200) assert.equal((await post('release', { leaseId: (await r.json()).leaseId })).status, 200);
  return r.status;
}
try {
  assert.equal(await snapshot(), null); assert.equal(await reserve(1), 200);
  const prior = await snapshot(); assert.equal(prior.lifetimeAttempts, 1);
  await runtime.dispose(); runtime = create(p.profiles.live.vars);
  assert.equal((await snapshot()).lifetimeSpent, prior.lifetimeSpent);
  for (let i = 2; i <= 80; i++) assert.equal(await reserve(i), 200);
  assert.equal(await reserve(81), 429);
  const spent = await snapshot();
  assert.equal(spent.lifetimeAttempts, 80); assert.equal(spent.lifetimeSpent, prior.lifetimeSpent + 79 * 96040);
  await runtime.dispose(); runtime = create(p.profiles.off.vars);
  assert.deepEqual(await snapshot(), spent);
  await runtime.dispose(); runtime = create(prepareGuideExpoProposal(readGuideBaseline()).profiles.live.vars);
  assert.deepEqual(await snapshot(), spent);
  assert.equal(await reserve(81, 'web_search'), 200);
  const promoted = await snapshot();
  assert.equal(promoted.lifetimeAttempts, 81); assert.equal(promoted.lifetimeSpent, spent.lifetimeSpent + 612700);
  console.log(JSON.stringify({ passed: true, nativeSQLite: true, seededHistory: false,
    originalAttemptsCounted: true, restartShutdownPromotionPreserveHistory: true,
    professorAttemptCap: 80, promotedAttempts: promoted.lifetimeAttempts, realProviderCalls: 0 }));
} finally { await runtime.dispose(); }
