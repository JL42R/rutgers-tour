import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { fakeTechnicalGuideFetch } from '../test-support/guide-technical-fixtures.js';
import { guideLanguageCases } from '../test-support/guide-language-cases.js';
import { fakeAutomaticGuideFetch } from '../test-support/guide-automatic-fixtures.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from '../src/guide-research-authorization.js';

// Offline contract/evidence evaluation. Explicit oracle selections simulate the
// resolver, not proof GPT understands these questions. No real HTTP mode exists.
const automatic = process.argv[2] === '--automatic';
if (process.argv.length !== (automatic ? 3 : 2)) throw new Error('Offline only; optional --automatic.');
const knowledge = JSON.parse(readFileSync('worker/knowledge/approved.v1.json'));
const profile = JSON.parse(readFileSync('worker/knowledge/approved.profile.v1.json'));
const results = [];
for (const [index, item] of guideLanguageCases.entries()) {
  const calls = [], transport = fakeTechnicalGuideFetch(calls);
  const fetchImpl = automatic ? fakeAutomaticGuideFetch(calls, [], { planFor: () => {
    const fact = knowledge.facts.find(f => f.id === item.fact);
    return fact ? { outcome: 'matched', topicId: fact.topicId, factIds: [fact.id], answerText: fact.content,
      researchPolicy: null, researchQuestion: null } : item.research
      ? { outcome: 'research', topicId: null, factIds: [], answerText: null, researchPolicy: 'engineering-references-v1',
        researchQuestion: /gaus|splat/i.test(item.question) ? 'Explain Gaussian splatting.' : item.question }
      : { outcome: item.outcome === 'clarify' ? 'clarify' : 'unsupported', topicId: null, factIds: [], answerText: null,
        researchPolicy: null, researchQuestion: null };
  } }) : async (url, init) => {
    const body = init.method === 'POST' ? JSON.parse(init.body) : null;
    if (body?.text?.format?.name === 'guide_evidence_selection') {
      calls.push(body);
      assert.ok(Buffer.byteLength(init.body) <= 32768); assert.equal(body.tools.length, 0);
      const fact = knowledge.facts.find(f => f.id === item.fact);
      const selection = fact ? { outcome: 'matched', topicId: fact.topicId, factIds: [fact.id] }
        : { outcome: item.outcome === 'clarify' ? 'clarify' : 'unsupported', topicId: null, factIds: [] };
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(selection) }] }] });
    }
    if (body?.text?.format?.name === 'core_guide_model_result' && item.fact) {
      const data = JSON.parse(body.input[1].content[0].text.slice('Use this JSON data only:\n'.length));
      const fact = data.approvedFacts.find(f => f.id === item.fact);
      if (fact) {
        calls.push(body);
        const generated = { supported: true, topicId: data.topicId, usedFactIds: [fact.id], answerText: fact.text };
        return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(generated) }] }] });
      }
    }
    return transport(url, init);
  };
  const runtime = createGuideRuntime({ knowledge, retrievalProfile: profile, model: 'gpt-5.4-2026-03-05',
    searchModel: 'gpt-5.4-mini-2026-03-17', getApiKey: () => 'fake-language-key', fetchImpl,
    semanticResolution: true, enableWebSearch: true, answerMode: 'grounded', maxOutputTokens: 600,
    requestTimeoutMs: 15000, allowedOrigins: ['https://jl42r.github.io'] });
  const r = await runtime.handleAssistantRequest(new Request('https://local/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json' },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'language-' + index, question: item.question,
      temporaryContext: { topicIds: item.context ? [item.context] : [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: automatic || !!item.research,
      ...(automatic ? { researchAuthorization: GUIDE_RESEARCH_AUTHORIZATION, previousQuestion: item.context ? 'How does the folding machine operate?' : null } : {}) }) }));
  const value = await r.json(), outcome = value.kind === 'live_web' ? value.status : value.response?.outcome;
  const facts = value.response?.factReferences?.map(f => f.factId) ?? [];
  const passed = r.ok && outcome === item.outcome && (!item.fact || facts.includes(item.fact)) &&
    (item.research ? value.verification === 'external-evidence-v1' && value.citations?.length > 0 :
      outcome !== 'answered' || r.headers.get('X-Guide-Verification') === 'passed');
  results.push({ ...item, passed, actual: outcome, facts, resolution: r.headers.get('X-Guide-Resolution'),
    generation: r.headers.get('X-Guide-Generation'), verification: r.headers.get('X-Guide-Verification'),
    fakeCalls: calls.map(c => c.text?.format?.name ?? 'web_search'), paidCalls: 0 });
}
writeFileSync(automatic ? 'tmp/guide-automatic-language-evaluation.json' : 'tmp/guide-language-evaluation.json', JSON.stringify({ mode: automatic ? 'mocked_model_directed_plan_and_provider' : 'mocked_semantic_selection_and_provider',
  realSemanticQuality: 'pending_authorized_acceptance', results }, null, 2));
results.filter(r => !r.passed).forEach(r => console.log(JSON.stringify(r)));
console.log(JSON.stringify({ cases: results.length, passed: results.filter(r => r.passed).length, realProviderCalls: 0 }));
assert.ok(results.every(r => r.passed));
