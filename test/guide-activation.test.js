import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareGuideActivation, requireGuideActivationState, setHostedGuideActivation, readGuideBaseline,
  ACTIVATION_CODE_SHA256, DISABLED_PRODUCTION_VERSION } from '../dev/guide-activation.js';
import { inspectGuideWidget } from '../dev/inspect-guide-widget.js';
import { GUIDE_CF_ACCOUNT, GUIDE_CF_PRODUCTION_NAMESPACE } from '../dev/guide-cloudflare-admin.js';

test('coordinated profiles retain budgets and all settings except the two paid flags', () => {
  const baseline = readGuideBaseline(), before = structuredClone(baseline);
  const { off, live } = prepareGuideActivation(baseline);
  assert.deepEqual(baseline, before);
  assert.deepEqual({ ...live, vars: off.vars }, off);
  assert.deepEqual(live.vars, { ...off.vars, GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1' });
  assert.equal(off.workers_dev, true); assert.equal(off.preview_urls, false);
  const state = { account: GUIDE_CF_ACCOUNT, worker: 'rutgers-core-guide', accountSubdomain: 'hhe7',
    routeEnabled: true, previewsEnabled: false, hasPlaintextCredentialBinding: false, hasPublicGuard: true,
    providerManualRedirects: true, releaseVersion: live.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION,
    deployedCodeSha256: ACTIVATION_CODE_SHA256,
    deployedKnowledgeMatches: true, approvedFacts: 116, latestVersion: 'active',
    activeVersions: [{ version_id: 'active', percentage: 100 }], vars: live.vars,
    durableBinding: [{ name: 'GUIDE_BUDGET', className: 'GuideBudget', namespaceId: GUIDE_CF_PRODUCTION_NAMESPACE }],
    secretNames: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY'] };
  assert.doesNotThrow(() => requireGuideActivationState(state, baseline, true));
  assert.throws(() => requireGuideActivationState(state, baseline, false));
  for (const mutate of [s => { s.vars.GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS = '21'; },
    s => { s.durableBinding[0].namespaceId = 'a'.repeat(32); }, s => { s.secretNames.pop(); },
    s => { s.approvedFacts = 115; }, s => { s.vars.GUIDE_ENABLE_WEB_SEARCH = '0'; },
    s => { s.deployedCodeSha256 = 'wrong'; }]) {
    const changed = structuredClone(state); mutate(changed);
    assert.throws(() => requireGuideActivationState(changed, baseline, true));
  }
  const rollback = { ...state, vars: off.vars, latestVersion: 'newer-inactive-version',
    activeVersions: [{ version_id: DISABLED_PRODUCTION_VERSION, percentage: 100 }] };
  assert.doesNotThrow(() => requireGuideActivationState(rollback, baseline, false));
  assert.throws(() => requireGuideActivationState({ ...rollback, activeVersions: [{ version_id: 'unreviewed-old', percentage: 100 }] }, baseline, false));
  for (const key of ['GUIDE_LIFETIME_BUDGET_MICRO_USD', 'GUIDE_OPENAI_MODEL', 'GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION']) {
    const changed = structuredClone(baseline); changed.vars[key] = '999'; assert.throws(() => prepareGuideActivation(changed));
  }
});

test('frontend toggle changes one trusted switch and remains reversible without closing chat', () => {
  const source = setHostedGuideActivation(readFileSync('src/guide-hosted-config.js', 'utf8'), false);
  const on = setHostedGuideActivation(source, true);
  assert.equal(on, source.replace('chatEnabled: true, enabled: false,', 'chatEnabled: true, enabled: true,'));
  assert.equal(setHostedGuideActivation(on, false), source);
  assert.throws(() => setHostedGuideActivation(source + source, true));
  assert.throws(() => setHostedGuideActivation(source, 'true'));
});

test('widget inspection projects public metadata and fails closed without exposing returned secrets', async () => {
  const result = { sitekey: '0x4AAAAAAGXS6jAv0DS_GRS-', domains: ['jl42r.github.io'], mode: 'managed',
    clearance_level: 'no_clearance', secret: 'private-widget-marker' };
  const fetcher = async (url, options) => {
    assert.match(url, /\/challenges\/widgets\//); assert.equal(options.method, 'GET');
    return Response.json({ success: true, result });
  };
  const safe = await inspectGuideWidget(fetcher, 'fake-auth'); assert.equal(safe.verified, true);
  assert.ok(!JSON.stringify(safe).includes('private-widget-marker'));
  result.domains.push('localhost'); assert.equal((await inspectGuideWidget(fetcher, 'fake-auth')).verified, false);
  assert.deepEqual(await inspectGuideWidget(async () => new Response('private-error', { status: 403 }), 'fake-auth'),
    { verified: false, httpStatus: 403 });
});
