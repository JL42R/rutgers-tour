import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';

const dataset = JSON.parse(await readFile(new URL('../knowledge/guide-rutgers-evaluation.review.v1.json', import.meta.url), 'utf8'));
const results = [];
for (const item of dataset.cases) {
  const calls = [];
  const runtime = createGuideRuntime({ knowledge, retrievalProfile, answerMode: 'grounded', enableWebSearch: true,
    model: 'offline-release-test', allowedOrigins: ['https://jl42r.github.io'], getApiKey: () => 'fake-only',
    fetchImpl: fakeReleasedGuideFetch(calls) });
  const response = await runtime.handleAssistantRequest(new Request('https://guide.example.test/guide-assist', {
    method: 'POST', headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: item.id, question: item.question,
      temporaryContext: { topicIds: item.contextTopicId ? [item.contextTopicId] : [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: false }) }));
  const value = await response.json();
  const actual = value.kind === 'live_web' ? value.status : value.response?.outcome;
  const ids = value.response?.factReferences?.map(f => f.factId) ?? [];
  const expected = { grounded_answer: 'answered', opt_in_live_search: 'consent_required', clarify: 'clarify', unsupported: 'unsupported' }[item.expectedAfterReview];
  const passed = response.ok && actual === expected && item.expectedFactIds.every(id => ids.includes(id));
  results.push({ id: item.id, question: item.question, passed, expected, actual, facts: ids, fakeProviderCalls: calls.length });
}
await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
await writeFile(new URL('../tmp/guide-production-evaluation.json', import.meta.url), JSON.stringify({
  knowledgeVersion: knowledge.knowledgeVersion, mode: 'offline_real_release_with_fake_provider',
  realModelSemanticAccuracy: 'not_tested', cases: results.length, passed: results.filter(r => r.passed).length, results }, null, 2) + '\n');
for (const row of results.filter(r => !r.passed)) console.log(JSON.stringify(row));
console.log(JSON.stringify({ cases: results.length, passed: results.filter(r => r.passed).length, realProviderCalls: 0 }));
assert.ok(results.every(r => r.passed), 'Inspect tmp/guide-production-evaluation.json for remaining release gaps.');
