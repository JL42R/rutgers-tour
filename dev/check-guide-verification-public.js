import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createGuideCloudflareAdmin, GUIDE_CF_PRODUCTION_WORKER } from './guide-cloudflare-admin.js';
import { prepareGuideExpoProposal, requireGuideExpoState } from './guide-expo-proposal.js';
import { readGuideBaseline } from './guide-activation.js';
import { GUIDE_PUBLIC_ENDPOINT, GUIDE_PUBLIC_ORIGIN } from './guide-production-route.js';

// No valid proof input; never obtains/prints secrets, logs tokens or calls OpenAI.
if (process.argv.length !== 2) throw new Error('No arguments accepted.');
try {
  const admin = createGuideCloudflareAdmin(GUIDE_CF_PRODUCTION_WORKER);
  const before = await admin.inspect();
  const proposal = prepareGuideExpoProposal(readGuideBaseline());
  const reviewedHash = '414400dc697a21b46da20697c6265e49831d50c0a5d06187f53e5a126e5ada83';
  requireGuideExpoState(before, proposal, 'verification', reviewedHash);
  const results = [];
  for (const proof of [null, 'invalid-professor-security-probe']) {
    const r = await fetch(GUIDE_PUBLIC_ENDPOINT, { method: 'POST', redirect: 'manual', credentials: 'omit',
      signal: AbortSignal.timeout(15000), headers: { Origin: GUIDE_PUBLIC_ORIGIN, 'Content-Type': 'application/json',
        ...(proof ? { 'X-Guide-Turnstile': proof } : {}) }, body: '{}' });
    const value = await r.json();
    assert.equal(r.status, 403); assert.equal(value.error?.code, 'challenge_required');
    results.push({ proof: proof === null ? 'missing' : 'invalid', status: r.status, code: value.error.code });
  }
  for (const [name, method, path, headers, body, status, code] of [
    ['forbidden-origin', 'POST', '', { Origin: 'https://forbidden.example', 'Content-Type': 'application/json' }, '{}', 403, 'origin_not_allowed'],
    ['method', 'GET', '', { Origin: GUIDE_PUBLIC_ORIGIN }, undefined, 405, 'method_not_allowed'],
    ['query', 'POST', '?unreviewed=1', { Origin: GUIDE_PUBLIC_ORIGIN, 'Content-Type': 'application/json' }, '{}', 404, 'not_found'],
    ['content-type', 'POST', '', { Origin: GUIDE_PUBLIC_ORIGIN, 'Content-Type': 'text/plain' }, '{}', 415, 'invalid_request'],
    ['oversized-body', 'POST', '', { Origin: GUIDE_PUBLIC_ORIGIN, 'Content-Type': 'application/json' }, JSON.stringify({ padding: 'x'.repeat(4100) }), 400, 'invalid_request'],
    ['invalid-preflight', 'OPTIONS', '', { Origin: GUIDE_PUBLIC_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization' }, undefined, 403, 'invalid_preflight']
  ]) {
    const r = await fetch(GUIDE_PUBLIC_ENDPOINT + path, { method, redirect: 'manual', credentials: 'omit',
      signal: AbortSignal.timeout(15000), headers, ...(body === undefined ? {} : { body }) });
    const value = await r.json(); assert.equal(r.status, status, name); assert.equal(value.error?.code, code, name);
    if (name === 'forbidden-origin') assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
    results.push({ check: name, status: r.status, code: value.error.code });
  }
  const after = await admin.inspect(); requireGuideExpoState(after, proposal, 'verification', reviewedHash);
  assert.deepEqual(after.activeVersions, before.activeVersions);
  mkdirSync('tmp', { recursive: true });
  const record = { checkedAt: new Date().toISOString(), passed: true, mode: 'production_verification_only', results,
    deployedVersion: after.activeVersions[0].version_id, providerDispatch: 'unreachable_in_verified_mode',
    realTokenReplayAndExpiry: 'manual_Chrome_gate_pending' };
  writeFileSync('tmp/guide-professor-public-security.json', JSON.stringify(record, null, 2) + '\n');
  console.log(JSON.stringify(record));
} catch { console.error('Public security check stopped; verify read-only access, exact paid-off version and 403 results. Private output withheld.'); process.exitCode = 1; }
