import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';
import { createHostedGuideClient } from '../src/guide-hosted-client.js';
import release from '../src/guide-browser-release.json' with { type: 'json' };
import { readGuideBaseline, prepareGuideActivation } from '../dev/guide-activation.js';

test('six-question public acceptance rehearsal retains follow-ups and fits unchanged caps across two UTC days', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-29T12:00:00Z') });
  const { live } = prepareGuideActivation(readGuideBaseline());
  const env = { ...live.vars, OPENAI_API_KEY: 'fake-acceptance-key', GUIDE_TURNSTILE_SECRET_KEY: 'fake-challenge-key',
    GUIDE_CLIENT_HASH_SECRET: 'fake-acceptance-hmac-longer-than-thirty-two-characters' };
  const storage = new GuideMemoryStorage(), calls = [];
  const object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => n, get: () => ({ fetch: r => object.fetch(r) }) };
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl: fakeReleasedGuideFetch(calls),
    challengeFetchImpl: async () => Response.json({ success: true, hostname: 'jl42r.github.io',
      action: 'core-guide', challenge_ts: new Date().toISOString() }) });
  let proof = 0;
  const client = createHostedGuideClient({ enabled: true, publicAccess: true, pageOrigin: 'https://jl42r.github.io',
    endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist', release,
    getChallengeToken: () => 'fake-acceptance-proof-' + (++proof), fetchImpl: (url, init) => handle(new Request(url,
      { ...init, headers: { ...init.headers, Origin: 'https://jl42r.github.io', 'CF-Connecting-IP': '192.0.2.1' } }), env) });
  const broad = await client.ask('What can I see in Room 116?');
  assert.equal(broad.response.outcome, 'unsupported'); assert.equal(calls.length, 0);
  const room = await client.ask('Which projects are displayed in Room 116 Project Studio?');
  assert.equal(room.response.outcome, 'answered'); assert.ok(room.response.factReferences.length);
  t.mock.timers.tick(61000);
  const fold = await client.ask('What is the folding machine?');
  assert.equal(fold.response.outcome, 'answered'); assert.ok(fold.response.factReferences.length);
  for (const question of ['Tell me more', 'Can you explain that more simply?']) {
    t.mock.timers.tick(61000);
    const follow = await client.ask(question);
    assert.equal(follow.response.outcome, 'answered'); assert.equal(follow.response.topicId, fold.response.topicId);
    assert.ok(follow.response.factReferences.length);
  }
  t.mock.timers.tick(61000);
  const calendar = await client.ask('Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?', { webConsent: true });
  assert.equal(calendar.kind, 'live_web'); assert.equal(calendar.status, 'answered'); assert.ok(calendar.citations.length);
  let ledger = storage.data.get('ledger');
  assert.ok(ledger.dailySpent <= 843196); assert.ok(ledger.lifetimeAttempts <= 9);
  const beforeDenied = calls.length;
  const tooSoon = await client.ask('What is the current official Rutgers ISE website, and what does the department study?', { webConsent: true });
  assert.equal(tooSoon.status, 'unavailable'); assert.equal(calls.length, beforeDenied);
  t.mock.timers.tick(86400000);
  const ise = await client.ask('What is the current official Rutgers ISE website, and what does the department study?', { webConsent: true });
  assert.equal(ise.status, 'answered'); assert.ok(ise.citations.every(c => new URL(c.url).hostname.endsWith('.rutgers.edu')));
  ledger = storage.data.get('ledger');
  assert.ok(ledger.lifetimeSpent <= 1455896); assert.ok(ledger.lifetimeAttempts <= 10);
  assert.equal(calls.filter(c => c.tools?.length).length, 2);
  // Fake upstreams validate routing/cost/protocol, not real ISE/calendar accuracy.
});
