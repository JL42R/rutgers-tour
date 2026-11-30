import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { fakeTechnicalGuideFetch } from '../test-support/guide-technical-fixtures.js';
import { extraExpoCases, expoReviewRubric } from '../test-support/guide-expo-evaluation.js';
import { readGuideBaseline } from './guide-activation.js';
import { prepareGuideExpoProposal } from './guide-expo-proposal.js';

// Deliberately no live mode, credential input or non-injected network transport.
if (process.argv.length !== 2) throw new Error('Offline evaluation takes no arguments.');
const base = JSON.parse(readFileSync('knowledge/guide-rutgers-evaluation.review.v1.json', 'utf8'));
const cases = [...base.cases, ...extraExpoCases], results = [];
for (const localModel of ['mini', 'full']) for (const item of cases) {
  const baseline = readGuideBaseline(), calls = [];
  const vars = localModel === 'full' ? prepareGuideExpoProposal(baseline).profiles.live.vars
    : { ...baseline.vars, GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1' };
  const env = { ...vars, OPENAI_API_KEY: 'fake-expo-evaluation-key', GUIDE_TURNSTILE_SECRET_KEY: 'fake-proof-secret',
    GUIDE_CLIENT_HASH_SECRET: 'fake-hmac-secret-at-least-thirty-two-characters' };
  const storage = new GuideMemoryStorage(), object = new GuideBudget({ storage }, env);
  env.GUIDE_BUDGET = { idFromName: n => n, get: () => ({ fetch: r => object.fetch(r) }) };
  const diagnostics = [];
  const handle = createProductionGuideHandler({ publicAccess: true, fetchImpl: fakeTechnicalGuideFetch(calls),
    challengeFetchImpl: async () => Response.json({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }) });
  const response = await handle(new Request('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', 'X-Guide-Turnstile': 'fake-evaluation-' + item.id },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: item.id, question: item.question,
      temporaryContext: { topicIds: item.contextTopicId ? [item.contextTopicId] : [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: item.webConsent === true }) }), env);
  const value = await response.json(), actual = value.kind === 'live_web' ? value.status : value.response?.outcome;
  const expected = { grounded_answer: 'answered', opt_in_live_search: 'consent_required', live_answer: 'answered', clarify: 'clarify', unsupported: 'unsupported' }[item.expectedAfterReview];
  const facts = (value.response ?? value.approvedLocal)?.factReferences?.map(f => f.factId) ?? [];
  const payloadCompatible = calls.every(c => c.model === (c.tools?.length ? 'gpt-5.4-mini-2026-03-17' : env.GUIDE_OPENAI_MODEL) &&
    c.store === false && c.service_tier === 'default' && (c.tools?.length || c.text?.format?.strict === true));
  const passed = response.ok && actual === expected && item.expectedFactIds.every(id => facts.includes(id)) && payloadCompatible &&
    (!item.sourcePolicy || value.sourcePolicy === item.sourcePolicy);
  results.push({ localModel, id: item.id, category: item.category, passed, expected, actual, facts,
    fakeProviderCalls: calls.length, sourcePolicy: value.sourcePolicy ?? null, reservedMicroUsd: storage.data.get('ledger')?.lifetimeSpent ?? 0,
    question: item.question, contextTopicId: item.contextTopicId ?? null, webConsent: item.webConsent === true,
    realSemanticAndLatencyScore: 'pending', diagnostics });
}
mkdirSync('tmp', { recursive: true });
writeFileSync('tmp/guide-expo-evaluation.json', JSON.stringify({ mode: 'real_public_handler_fake_transport',
  realProviderCompatibility: 'pending_authorized_test', realProviderCalls: 0, rubric: expoReviewRubric, results }, null, 2) + '\n');
for (const r of results.filter(r => !r.passed)) console.log(JSON.stringify(r));
console.log(JSON.stringify({ questionsPerModel: cases.length, comparisons: results.length,
  passed: results.filter(r => r.passed).length, realProviderCalls: 0, humanQualityReview: 'pending' }));
assert.ok(results.every(r => r.passed));
