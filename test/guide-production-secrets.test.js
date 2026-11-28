import test from 'node:test';
import assert from 'node:assert/strict';
import { installGuideProductionSecret, requireDisabledProductionConfig } from '../dev/guide-production-secrets.js';
import { readFileSync } from 'node:fs';
import { requireDisabledGuideProduction, GUIDE_CF_ACCOUNT, GUIDE_CF_BUDGET_NAMESPACE } from '../dev/guide-cloudflare-admin.js';
import { verifyGuideChallenge } from '../worker/src/guide-public-access.js';

const state = () => ({ account: GUIDE_CF_ACCOUNT, worker: 'rutgers-core-guide', accountSubdomain: 'hhe7',
  routeEnabled: false, previewsEnabled: false, hasPlaintextCredentialBinding: false, hasPublicGuard: true, providerManualRedirects: true,
  vars: { GUIDE_ENABLED: '0', GUIDE_ENABLE_WEB_SEARCH: '0', GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_RELEASE_KNOWLEDGE_VERSION: 'release' },
  releaseVersion: 'release', approvedFacts: 116, deployedKnowledgeMatches: true, latestVersion: 'current', activeVersions: [{ version_id: 'current', percentage: 100 }],
  durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: 'a'.repeat(32) }], secretNames: [] });

test('local deployment/rollback guard rejects enabled or redirected production configurations', () => {
  const config = JSON.parse(readFileSync(new URL('../worker/wrangler.jsonc', import.meta.url), 'utf8'));
  assert.doesNotThrow(() => requireDisabledProductionConfig(config));
  for (const change of [{ name: 'rutgers-core-guide-staging' }, { account_id: 'other' }, { workers_dev: true },
    { vars: { ...config.vars, GUIDE_ENABLED: '1' } }, { vars: { ...config.vars, GUIDE_TURNSTILE_SECRET_KEY: 'fake-private' } },
    { durable_objects: { bindings: [{ name: 'GUIDE_BUDGET', class_name: 'GuideBudget', script_name: 'rutgers-core-guide-staging' }] } }]) {
    assert.throws(() => requireDisabledProductionConfig({ ...config, ...change }));
  }
});

test('production secret installation targets only named secrets and retains paid/routing state', async () => {
  for (const name of ['OPENAI_API_KEY', 'GUIDE_TURNSTILE_SECRET_KEY', 'GUIDE_CLIENT_HASH_SECRET']) {
    const remote = state(); const writes = [];
    const result = await installGuideProductionSecret({ name, input: 'fake-private-input-at-least-32-characters',
      generate: () => 'fake-generated-hash-at-least-32-characters', inspect: async () => structuredClone(remote),
      put: async (key, value) => { writes.push({ key, value }); remote.secretNames.push(key); } });
    assert.equal(writes.length, 1); assert.equal(writes[0].key, name); assert.equal(result.name, name);
    assert.equal(remote.vars.GUIDE_ENABLED, '0'); assert.equal(remote.vars.GUIDE_ENABLE_WEB_SEARCH, '0'); assert.equal(remote.routeEnabled, false);
    assert.ok(!JSON.stringify(result).includes('fake-private')); assert.ok(!JSON.stringify(result).includes('fake-generated'));
  }
});

for (const [name, change] of [
  ['staging Worker', s => { s.worker = 'rutgers-core-guide-staging'; }],
  ['staging namespace', s => { s.durableBinding[0].namespaceId = GUIDE_CF_BUDGET_NAMESPACE; }],
  ['wrong account', s => { s.account = 'other'; }], ['enabled paid', s => { s.vars.GUIDE_ENABLED = '1'; }],
  ['enabled search', s => { s.vars.GUIDE_ENABLE_WEB_SEARCH = '1'; }], ['routing enabled', s => { s.routeEnabled = true; }],
  ['preview enabled', s => { s.previewsEnabled = true; }], ['pending version', s => { s.latestVersion = 'pending'; }],
  ['missing facts', s => { s.approvedFacts = 115; }], ['plaintext credentials', s => { s.hasPlaintextCredentialBinding = true; }],
  ['missing public guard', s => { s.hasPublicGuard = false; }]
]) test('production secret preflight refuses ' + name + ' before any write', async () => {
  const remote = state(); change(remote); let writes = 0;
  await assert.rejects(installGuideProductionSecret({ name: 'OPENAI_API_KEY', input: 'fake-private-input-at-least-32-characters',
    inspect: async () => remote, put: async () => { writes++; } })); assert.equal(writes, 0);
});

test('existing production HMAC secret is retained without rotation', async () => {
  const remote = state(); remote.secretNames.push('GUIDE_CLIENT_HASH_SECRET');
  const result = await installGuideProductionSecret({ name: 'GUIDE_CLIENT_HASH_SECRET', inspect: async () => remote,
    generate() { assert.fail('No generation'); }, put() { assert.fail('No write'); } });
  assert.equal(result.retained, true);
});

test('public site key cannot be accidentally installed as a private secret', async () => {
  await assert.rejects(installGuideProductionSecret({ name: 'GUIDE_TURNSTILE_SECRET_KEY', input: '0x4AAAAAAGXS6jAv0DS_GRS-',
    inspect: async () => state(), put() { assert.fail('No write'); } }));
});

test('post-write production verification detects flags or namespace changes', async () => {
  const remote = state();
  await assert.rejects(installGuideProductionSecret({ name: 'OPENAI_API_KEY', input: 'fake-private-input-at-least-32-characters',
    inspect: async () => structuredClone(remote), put: async () => { remote.secretNames.push('OPENAI_API_KEY'); remote.vars.GUIDE_ENABLED = '1'; } }));
});

test('actual server-side secret is required even if a token and public site key are available', async () => {
  let calls = 0;
  for (const secret of [undefined, '']) assert.equal(await verifyGuideChallenge('fake-token', { GUIDE_PUBLIC_MODE: 'turnstile-v1',
    GUIDE_TURNSTILE_SECRET_KEY: secret }, '192.0.2.1', async () => { calls++; throw new Error(); }), false);
  assert.equal(calls, 0);
  assert.equal(await verifyGuideChallenge('fake-token', { GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_TURNSTILE_SECRET_KEY: 'fake-wrong-secret' },
    '192.0.2.1', async () => new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-secret'] }))), false);
  assert.doesNotThrow(() => requireDisabledGuideProduction(state()));
});
