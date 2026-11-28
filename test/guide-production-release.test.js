import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import release from '../src/guide-browser-release.json' with { type: 'json' };
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { createHostedGuideClient, safeGuideSourceUrl } from '../src/guide-hosted-client.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';

const origin = 'https://jl42r.github.io';
function setup() {
  const calls = [];
  const runtime = createGuideRuntime({ knowledge, retrievalProfile, allowedOrigins: [origin], answerMode: 'grounded',
    enableWebSearch: true, model: 'offline-test', getApiKey: () => 'fake-only', fetchImpl: fakeReleasedGuideFetch(calls) });
  const client = createHostedGuideClient({ enabled: true, endpoint: 'https://guide.example.test/guide-assist',
    pageOrigin: origin, release, fetchImpl: (url, init) => runtime.handleAssistantRequest(new Request(url, {
      ...init, headers: { ...init.headers, Origin: origin } })) });
  return { calls, client };
}
test('authorized release audits all 112 candidates, preserves drafts, and binds exact artifact hashes', () => {
  const audit = JSON.parse(readFileSync(new URL('../knowledge/guide-publication-audit.v1.json', import.meta.url)));
  assert.equal(audit.decisions.length, 112); assert.equal(audit.approvedOriginals, 109);
  assert.equal(audit.deduplicated, 2); assert.equal(audit.unresolved, 1);
  assert.equal(audit.addedVerifiedRealFacts, 7); assert.equal(knowledge.facts.length, 116);
  assert.equal(knowledge.contentClassification, 'production');
  for (const type of ['sources', 'topics', 'facts', 'specialists', 'zones']) for (const record of knowledge[type]) {
    assert.equal(record.status, 'approved'); assert.match(record.approval.reviewedBy, /^User confirmation/);
  }
  const manifest = JSON.parse(readFileSync(new URL('../knowledge/guide-production-release.manifest.v1.json', import.meta.url)));
  for (const [path, hash] of Object.entries(manifest.sha256)) {
    assert.equal(createHash('sha256').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex'), hash, path);
  }
  for (const path of ['rutgers-public.draft.v2.json', 'professor-projects.draft.v1.json', 'main-dialogue.draft.v1.json', 'rutgers-supplement.draft.v1.json']) {
    const pack = JSON.parse(readFileSync(new URL('../knowledge/' + path, import.meta.url)));
    assert.ok(pack.facts.every(f => f.status === 'draft' && f.approval === null));
  }
  assert.equal(prepareApprovedKnowledge(knowledge, { retrievalProfile }).approved.facts.length, 116);
});
for (const [question, factId, pattern] of [
  ['What is the folding machine?', 'fact-script-room116-project-3-concept', /flat sheet.*repeating folded pattern/],
  ['How does the folding machine work?', 'fact-script-room116-project-3-process', /rollers.*forming components/],
  ['Where can I find the folding machine?', 'fact-folding-room116-location', /Room 116/],
  ['What is its connection to Dr. Elsayed?', 'fact-folding-elsayed-advising', /advised.*does not claim that he built/],
  ['What are the applications of continuous sheet folding?', 'fact-folding-applications', /packaging.*not a claim/],
  ['What is the history of the folding machine?', 'fact-folding-history-2010', /July 20, 2010.*does not establish the build date/],
  ['What projects are displayed in Room 116?', 'fact-room116-confirmed-projects', /P2.*P3.*placeholders/],
  ['What research is the ISE department conducting?', 'fact-ise-research-areas', /./]
]) test('real release and browser client answer: ' + question, async () => {
  const s = setup(); const result = await s.client.ask(question, { webConsent: true });
  assert.equal(result.kind, 'approved_local'); assert.equal(result.response.outcome, 'answered');
  assert.ok(result.response.factReferences.some(f => f.factId === factId));
  assert.match(result.response.answerText, pattern); assert.doesNotMatch(result.response.answerText, /paper hinges|imaginary workshop|silver paper arrows/);
  assert.ok(s.calls.every(c => c.tools.length === 0));
  for (const ref of result.response.factReferences) assert.ok(release.sources[ref.sourceId]);
});
test('real folding follow-ups retain approved topic and Room 116 directions', async () => {
  const s = setup(); await s.client.ask('What is the folding machine?');
  const how = await s.client.ask('How does it work?');
  assert.equal(how.response?.outcome, 'answered'); assert.match(how.response.answerText, /rollers/);
  const where = await s.client.ask('Where can I find it?');
  assert.equal(where.response?.outcome, 'answered'); assert.match(where.response.canonicalDirections, /Room 116.*P3/);
});
for (const question of ['Where can I find the Rutgers Spring 2027 academic calendar?',
  'How many faculty members are currently in Rutgers ISE?', 'What are the admission requirements for Rutgers ISE?',
  'What is the Rutgers ISE website URL?']) test('real release routes current public information to opt-in search: ' + question, async () => {
  const s = setup(); const first = await s.client.ask(question);
  assert.equal(first.status, 'consent_required'); assert.equal(s.calls.length, 0);
  const result = await s.client.ask(question, { webConsent: true });
  assert.equal(result.kind, 'live_web'); assert.equal(result.status, 'answered'); assert.equal(s.calls.length, 1);
  assert.equal(result.citations.length, 1); assert.deepEqual(s.calls[0].tools[0].filters.allowed_domains, ['rutgers.edu']);
  const more = await s.client.ask('Tell me more', { webConsent: true });
  assert.equal(more.status, 'answered'); assert.ok(s.calls[1].input[1].content[0].text.includes(question));
});
test('synthetic fixture claims and unconfirmed P4 mappings never become approved answers', async () => {
  const s = setup();
  for (const question of ['How do the paper hinges move?', 'Which historical project is currently next to P4 in Room 116?']) {
    const answer = await s.client.ask(question, { webConsent: true });
    assert.equal(answer.kind, 'approved_local'); assert.notEqual(answer.response.outcome, 'answered');
    assert.deepEqual(answer.response.factReferences, []);
  }
  assert.equal(s.calls.length, 0);
  assert.equal(safeGuideSourceUrl('https://patents.google.com/patent/US7758487B2/en'), 'https://patents.google.com/patent/US7758487B2/en');
  assert.equal(safeGuideSourceUrl('https://patents.google.com.attacker.example/'), null);
});
