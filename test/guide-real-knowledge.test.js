import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateGuideKnowledge } from '../src/guide-knowledge-schema.js';
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';

const bytes = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(bytes(path));
const publicPack = json('knowledge/rutgers-public.draft.v2.json');
const professor = json('knowledge/professor-projects.draft.v1.json');
const ledger = json('knowledge/guide-source-review.v1.json');
const evaluation = json('knowledge/guide-rutgers-evaluation.review.v1.json');
const packs = [publicPack, professor];

test('real review packs are schema-valid and entirely excluded by authoritative approval filtering', () => {
  for (const pack of packs) {
    const validation = validateGuideKnowledge(pack);
    assert.equal(validation.valid, true, JSON.stringify(validation.errors));
    for (const type of ['sources', 'topics', 'facts', 'specialists', 'zones']) {
      for (const record of pack[type]) {
        assert.equal(record.status, 'draft'); assert.equal(record.approval, null);
      }
    }
    const prepared = prepareApprovedKnowledge(pack);
    assert.equal(prepared.approved.facts.length, 0);
    assert.equal(prepared.catalog.topicIds.length, 0);
  }
});

test('all 41 original professor facts and references are preserved byte-for-byte', () => {
  const digest = createHash('sha256').update(bytes('knowledge/professor-projects.draft.v1.json')).digest('hex');
  assert.equal(digest, 'adc8899d94c34d3b282281abe9ce634f8c287c760a6b9629d6d3a5bc389b9849');
  assert.equal(digest, ledger.professorArchive.sha256);
  assert.equal(professor.facts.length, 41); assert.equal(professor.sources.length, 6);
  for (const source of professor.sources) assert.match(source.reference, /^faculty-archive:\/\/sha256\/[a-f0-9]{64}$/);
  for (const fact of professor.facts) {
    assert.ok(fact.sourceLocation); assert.deepEqual(fact.relatedDestinationZoneIds, []);
    assert.deepEqual(fact.relatedSpecialistIds, []);
  }
});

test('the original eight public facts retain their IDs, wording and source locations', () => {
  const old = json('knowledge/rutgers-public.draft.v1.json');
  for (const fact of old.facts) {
    const next = publicPack.facts.find(f => f.id === fact.id);
    for (const field of ['content', 'topicId', 'sourceId', 'sourceLocation']) assert.equal(next[field], fact[field]);
  }
  assert.equal(publicPack.facts.length, 18); assert.equal(ledger.sections.length, 5);
});

test('every public proposal has exact source URLs, inspected sections and retrieval dates, without claiming approval', () => {
  for (const source of publicPack.sources) {
    const record = ledger.sources.find(r => r.sourceId === source.id);
    assert.equal(record.exactUrl, source.reference); assert.equal(record.retrievedAt, '2026-11-24');
    assert.ok(record.sections); assert.equal(record.approval, null);
    const url = new URL(record.exactUrl);
    assert.ok(url.hostname === 'rutgers.edu' || url.hostname.endsWith('.rutgers.edu') || url.hostname === 'github.com');
    for (const fact of publicPack.facts.filter(f => f.sourceId === source.id)) assert.ok(record.factIds.includes(fact.id));
  }
});

test('official source anchors bind specific proposals and preserve limits on their interpretation', () => {
  const review = json('knowledge/guide-source-grounding.review.v1.json');
  assert.equal(review.status, 'draft'); assert.equal(review.approval, null);
  const supported = new Set();
  for (const evidence of review.evidence) {
    const source = publicPack.sources.find(s => s.id === evidence.sourceId);
    assert.equal(source.reference, evidence.exactUrl); assert.ok(evidence.sections);
    assert.ok(evidence.sourceAnchors.length > 0); assert.ok(evidence.qualification);
    for (const id of evidence.factIds) {
      assert.equal(publicPack.facts.find(f => f.id === id).sourceId, evidence.sourceId); supported.add(id);
    }
  }
  assert.equal(supported.size, 16); // Two further facts describe repository behavior.
  const founded = publicPack.facts.find(f => f.id === 'fact-rutgers-founded');
  assert.match(founded.content, /1766/); assert.doesNotMatch(founded.content, /1966/);
  assert.match(publicPack.facts.find(f => f.id === 'fact-core-name-campus').content, /Busch/);
  assert.match(review.evidence.find(e => e.sourceId === 'source-rutgers-core-classroom').qualification, /never claims about Room 116/);
});

test('52 substantive evaluation questions retain their real-source fact locations and factual limitations', () => {
  assert.ok(evaluation.cases.length >= 40);
  const facts = new Map(packs.flatMap(p => p.facts).map(f => [f.id, f]));
  const sources = new Map(packs.flatMap(p => p.sources).map(s => [s.id, s]));
  const categories = new Set(evaluation.cases.map(c => c.category));
  for (const category of ['rutgers', 'engineering', 'ise', 'core', 'project', 'follow-up', 'unsupported', 'ambiguity', 'conflict', 'injection']) assert.ok(categories.has(category));
  for (const item of evaluation.cases) {
    const evidence = item.expectedFactIds.map(id => {
      const fact = facts.get(id); assert.ok(fact, id); assert.ok(sources.has(fact.sourceId));
      assert.ok(fact.sourceLocation); return fact.content;
    }).join(' ');
    if (item.mustMention) assert.ok(evidence.toLowerCase().includes(item.mustMention.toLowerCase()), item.id);
    assert.equal(item.humanSemanticReview, 'pending');
  }
  // Independent historical limitations from the intake review, not model wording.
  assert.match(facts.get('fact-scaffold-writer-2015-06').content, /projected.*rather than a demonstrated/);
  assert.match(facts.get('fact-water-hazard-golf-ball-collector-2010-08').content, /would not work well underwater/);
  assert.match(facts.get('fact-paint-crawler-2008-06').content, /do not report quantified field performance/);
});

for (const item of evaluation.cases) {
  test(`draft publication gate: ${item.id} ${item.category}`, async () => {
    const corpus = { ...publicPack, sources: [...publicPack.sources, ...professor.sources],
      topics: [...publicPack.topics, ...professor.topics], facts: [...publicPack.facts, ...professor.facts] };
    const runtime = createGuideRuntime({ knowledge: corpus, allowedOrigins: ['https://tour.example.test'], model: 'fake-test-model',
      getApiKey() { assert.fail('Drafts must not reach credential lookup.'); },
      fetchImpl() { assert.fail('Drafts must not reach a provider.'); } });
    const response = await runtime.handleRequest(new Request('https://worker.example.test/guide', { method: 'POST',
      headers: { Origin: 'https://tour.example.test', 'Content-Type': 'application/json' },
      body: JSON.stringify({ schemaVersion: '1.1', requestId: item.id, question: item.question,
        temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }) }));
    assert.equal(response.status, 200);
    const body = await response.json(); assert.equal(body.outcome, 'unsupported');
    assert.deepEqual(body.factReferences, []); assert.equal(body.destinationZoneId, null);
  });
}
