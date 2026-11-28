import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';

const json = async path => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
const packs = await Promise.all(['rutgers-public.draft.v2.json', 'professor-projects.draft.v1.json', 'main-dialogue.draft.v1.json',
  'rutgers-supplement.draft.v1.json'].map(file => json('knowledge/' + file)));
const corpus = { schemaVersion: '1.0', knowledgeVersion: 'review-gate-2026-11-28', contentClassification: 'production' };
for (const type of ['sources', 'topics', 'facts', 'specialists', 'zones']) corpus[type] = packs.flatMap(pack => pack[type]);
let providerCalls = 0;
const runtime = createGuideRuntime({ knowledge: corpus, model: 'offline-gate-test', answerMode: 'grounded', enableWebSearch: true,
  allowedOrigins: ['https://jl42r.github.io'], getApiKey() { throw new Error('No key access permitted.'); },
  fetchImpl() { providerCalls++; throw new Error('No provider HTTP permitted.'); } });
const base = await json('knowledge/guide-rutgers-evaluation.review.v1.json');
const extra = await json('knowledge/guide-assistant-evaluation.review.v1.json');
const results = [];
for (const item of [...base.cases, ...extra.cases]) {
  const response = await runtime.handleAssistantRequest(new Request('https://guide.example.test/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: item.id, question: item.question,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: false }) }));
  const value = await response.json();
  assert.equal(response.status, 200, item.id);
  assert.notEqual(value.response?.outcome, 'answered', item.id + ': draft must not answer');
  assert.notEqual(value.status, 'answered', item.id + ': no web without consent');
  assert.equal(value.response?.factReferences?.length ?? 0, 0, item.id);
  if (item.expectedWithoutConsent === 'consent_required') assert.equal(value.status, 'consent_required', item.id);
  if (item.expectedWithoutConsent === 'offer_search') assert.equal(value.webSearchAvailable, true, item.id);
  if (item.expectedWithoutConsent === 'withheld') assert.equal(value.kind, 'approved_local', item.id);
  results.push({ id: item.id, publicationGate: 'passed', result: value.status ?? value.response.outcome });
}
assert.equal(providerCalls, 0);
const report = { status: 'offline_publication_and_routing_checks_only', humanSemanticReview: 'pending', realModelAndWebSearch: 'not_run',
  cases: results.length, passed: results.length, approvedFacts: 0, draftFacts: corpus.facts.length, providerCalls, results };
await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
await writeFile(new URL('../tmp/guide-assistant-evaluation.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, results: undefined }));
