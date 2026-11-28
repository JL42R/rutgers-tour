import { readFileSync } from 'node:fs';
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';

export const CALENDAR_FIXTURE_URL = 'https://scheduling.rutgers.edu/scheduling/academic-calendar';
export function assistantFixture({ production = false } = {}) {
  const raw = JSON.parse(readFileSync(new URL('../knowledge/core-guide.fixture.v1.json', import.meta.url), 'utf8'));
  raw.specialists = []; raw.zones = [];
  for (const topic of raw.topics) { topic.specialistIds = []; topic.destinationZoneIds = []; }
  for (const fact of raw.facts) { fact.relatedSpecialistIds = []; fact.relatedDestinationZoneIds = []; }
  if (production) {
    raw.contentClassification = 'production'; raw.knowledgeVersion = 'test-release-only';
    for (const type of ['sources', 'topics', 'facts']) raw[type] = raw[type].filter(record => record.status === 'approved');
  }
  return raw;
}
export function fixtureBrowserRelease(raw) {
  const prepared = prepareApprovedKnowledge(raw);
  return { knowledgeVersion: prepared.knowledgeVersion, catalog: prepared.catalog,
    sources: Object.fromEntries(prepared.approved.sources.map(s => [s.id, { title: s.title, reference: s.reference, location: s.location }])) };
}
export function fakeAssistantFetch(calls = [], { verify = true, rejectSearch = false } = {}) {
  return async (url, init) => {
    if (url !== 'https://api.openai.com/v1/responses') throw new Error('Unexpected fake-provider URL.');
    const body = JSON.parse(init.body); calls.push(body);
    let output;
    if (body.tools?.[0]?.type === 'web_search') {
      if (rejectSearch) return new Response('{}', { status: 429 });
      const text = 'Offline fixture: consult the linked Rutgers calendar. No live dates were retrieved.';
      output = [{ type: 'web_search_call', status: 'completed', action: { type: 'search',
        sources: [{ type: 'url', url: CALENDAR_FIXTURE_URL }] } },
      { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text,
        annotations: [{ type: 'url_citation', title: 'Academic calendar (simulated search)', url: CALENDAR_FIXTURE_URL,
          start_index: 0, end_index: text.length }] }] }];
    } else {
      const check = body.text?.format?.name === 'guide_grounding_check';
      const text = body.input[1].content[0].text;
      const data = JSON.parse(check ? text : text.slice('Use this JSON data only:\n'.length));
      const answer = check ? { grounded: verify, answersQuestion: true, usedFactIds: data.evidence.map(f => f.id) }
        : { supported: true, topicId: data.topicId, usedFactIds: data.allowedFactIds,
          answerText: 'The fictional folded machines move by bending their paper hinges.' };
      output = [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(answer) }] }];
    }
    return new Response(JSON.stringify({ status: 'completed', output }));
  };
}

export class GuideMemoryStorage {
  constructor() { this.data = new Map(); this.queue = Promise.resolve(); }
  transaction(fn) {
    const task = this.queue.then(() => fn({ get: async key => structuredClone(this.data.get(key)),
      put: async (key, value) => this.data.set(key, structuredClone(value)) }));
    this.queue = task.then(() => {}, () => {}); return task;
  }
}
