import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { assistantFixture } from '../test-support/guide-assistant-fixtures.js';
import releasedKnowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import releasedProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import { STAGING_SEARCH_TEST, STAGING_SEARCH_QUESTION, STAGING_GUIDE_HOST } from '../worker/src/guide-staging-test.js';

const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url));
const statePath = fileURLToPath(new URL('../tmp/guide-workerd-check-state/', import.meta.url));
await mkdir(statePath, { recursive: true });
if (process.argv.length > 3 || (process.argv[2] && !['--released', '--one-shot'].includes(process.argv[2]))) throw new Error('Use no argument, --released or --one-shot.');
const oneShot = process.argv[2] === '--one-shot';
const released = oneShot || process.argv[2] === '--released';
const fixture = released ? releasedKnowledge : assistantFixture({ production: true });
// This entry exists only in the test harness. Production never embeds fake providers.
const entry = `
import { createProductionGuideHandler, GuideBudget } from './worker/src/production-guide.js';
export { GuideBudget };
const knowledge = ${JSON.stringify(fixture)};
const retrievalProfile = ${JSON.stringify(released ? releasedProfile : null)};
const handle = createProductionGuideHandler({ knowledge, ...(retrievalProfile ? { retrievalProfile } : {}), fetchImpl: async (url, init) => {
  const body = JSON.parse(init.body);
  let output;
  if (body.tools?.[0]?.type === 'web_search') {
    const text = 'Offline simulated search; no Rutgers dates were retrieved.';
    const source = 'https://scheduling.rutgers.edu/scheduling/academic-calendar';
    output = [{type:'web_search_call',status:'completed',action:{type:'search',sources:[{type:'url',url:source}]}},
      {type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text,annotations:[{type:'url_citation',title:'Simulated calendar',url:source,start_index:0,end_index:text.length}]}]}];
  } else {
    const check = body.text.format.name === 'guide_grounding_check';
    const text = body.input[1].content[0].text;
    const data = JSON.parse(check ? text : text.slice('Use this JSON data only:\\n'.length));
    const result = check ? {grounded:true,answersQuestion:true,usedFactIds:data.evidence.map(f=>f.id)} :
      {supported:true,topicId:data.topicId,usedFactIds:data.allowedFactIds,answerText:data.approvedFacts.map(f=>f.text).join(' ')};
    output = [{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(result)}]}];
  }
  return new Response(JSON.stringify({status:'completed',output}));
}});
export default {fetch:handle};`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root, sourcefile: 'guide-offline-workerd-check.js' },
  bundle: true, format: 'esm', platform: 'browser', write: false });
const bindings = { GUIDE_ENABLED: '1', GUIDE_ANSWER_MODE: 'grounded', GUIDE_ENABLE_WEB_SEARCH: '1',
  GUIDE_RELEASE_KNOWLEDGE_VERSION: fixture.knowledgeVersion, GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17',
  OPENAI_API_KEY: 'fake-workerd-placeholder-only', GUIDE_CLIENT_HASH_SECRET: 'fake-workerd-secret-at-least-thirty-two-characters',
  GUIDE_DAILY_BUDGET_MICRO_USD: '1000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000',
  GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000' };
if (oneShot) Object.assign(bindings, { GUIDE_STAGING_TEST_MODE: STAGING_SEARCH_TEST,
  GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 9 * 60000).toISOString(),
  GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1', GUIDE_DAILY_BUDGET_MICRO_USD: '612700', GUIDE_LIFETIME_BUDGET_MICRO_USD: '612700' });
// Unique namespace for each invocation; restart below intentionally retains it.
const name = `guide-check-${Date.now()}`;
const create = () => new Miniflare(convertV4MiniflareOptions({ workers: [{ name, modules: true, script: bundle.outputFiles[0].text,
  compatibilityDate: '2026-11-24', bindings, durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } } }],
  resourcePersistencePath: statePath, telemetry: { enabled: false } }));
const request = (runtime, question) => runtime.dispatchFetch('https://' + (oneShot ? STAGING_GUIDE_HOST : 'guide.example.test') + '/guide-assist', { method: 'POST',
  headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
  body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'workerd-test', question,
    temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) });
let runtime = create();
try {
  if (oneShot) {
    const first = await (await request(runtime, STAGING_SEARCH_QUESTION)).json();
    assert.equal(first.status, 'answered'); assert.equal(first.citations.length, 1);
    await runtime.dispose(); runtime = create();
    const second = await (await request(runtime, STAGING_SEARCH_QUESTION)).json();
    assert.equal(second.status, 'unavailable');
    console.log('workerd one-shot: approved release, simulated cited search and persistent one-attempt cap across restart passed. No paid HTTP.');
  } else {
    let result = await (await request(runtime, released ? 'What is the folding machine?' : 'How do folded machines move?')).json();
    assert.equal(result.kind, 'approved_local'); assert.equal(result.response.outcome, 'answered');
    assert.match(result.response.answerText, released ? /flat sheet.*repeating folded pattern/ : /fictional.*rotational motion/);
    result = await (await request(runtime, 'Rutgers academic calendar 2027')).json();
    assert.equal(result.status, 'answered'); assert.equal(result.citations.length, 1);
    result = await (await request(runtime, 'Who is the Rutgers ISE department chair?')).json();
    assert.equal(result.status, 'unavailable'); // Second full-context search exceeds $1 daily reservation.
    await runtime.dispose(); runtime = create();
    result = await (await request(runtime, 'Rutgers academic calendar 2027')).json();
    assert.equal(result.status, 'unavailable');
    console.log('workerd (' + (released ? 'real approved release' : 'synthetic fixture') + '): local answer, simulated cited search, durable budget exhaustion, and persistence across runtime restart passed. No paid HTTP.');
  }
} finally { await runtime.dispose(); }
