import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { build } from 'esbuild';
import { STAGING_SEARCH_TEST, STAGING_SECOND_SEARCH_TEST, STAGING_SEARCH_QUESTION, STAGING_GUIDE_HOST } from '../worker/src/guide-staging-test.js';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };

const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--second')) throw new Error('Use no argument or --second.');
const secondTest = process.argv[2] === '--second';
const bundle = await build({ stdin: { contents: `
  import {createProductionGuideHandler, GuideBudget} from './worker/src/production-guide.js';
  export {GuideBudget}; export default {fetch:createProductionGuideHandler()};`,
  resolveDir: root, sourcefile: 'guide-native-fetch-check.js' },
  bundle: true, format: 'esm', platform: 'browser', write: false });

// Unlike the injected-fetch harness, exercise workerd's real fetch/Request parser.
// Every outbound request goes to this local service; no Internet or real key is used.
for (const upstreamStatus of [200, 302, 401]) {
  let calls = 0;
  const statePath = fileURLToPath(new URL('../tmp/guide-native-' + Date.now() + '-' + upstreamStatus + '/', import.meta.url));
  await mkdir(statePath, { recursive: true });
  const bindings = { GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_ANSWER_MODE: 'grounded',
    GUIDE_RELEASE_KNOWLEDGE_VERSION: knowledge.knowledgeVersion, GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17',
    OPENAI_API_KEY: 'fake-native-workerd-key', GUIDE_CLIENT_HASH_SECRET: 'fake-local-hash-secret-at-least-thirty-two-characters',
    GUIDE_STAGING_TEST_MODE: STAGING_SEARCH_TEST, GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 9 * 60000).toISOString(),
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '1', GUIDE_DAILY_BUDGET_MICRO_USD: '612700', GUIDE_LIFETIME_BUDGET_MICRO_USD: '612700',
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000' };
  const create = () => new Miniflare(convertV4MiniflareOptions({ workers: [{
    name: 'guide-native-local-' + upstreamStatus, modules: true, script: bundle.outputFiles[0].text,
    compatibilityDate: '2026-11-24', durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } },
    bindings,
    outboundService: async request => {
      calls++;
      assert.equal(request.url, 'https://api.openai.com/v1/responses');
      const payload = await request.json();
      assert.equal(payload.store, false); assert.equal(payload.service_tier, 'default');
      assert.equal(payload.model, 'gpt-5.4-mini-2026-03-17');
      assert.equal(payload.max_tool_calls, 1); assert.equal(payload.tool_choice, 'required');
      assert.equal(payload.max_output_tokens, 500);
      assert.deepEqual(payload.tools, [{ type: 'web_search', search_context_size: 'low', filters: { allowed_domains: ['rutgers.edu'] } }]);
      assert.deepEqual(payload.include, ['web_search_call.action.sources']);
      if (upstreamStatus !== 200) return new Response(null, { status: upstreamStatus,
        headers: { Location: 'https://must-never-follow.invalid/' } });
      const text = 'Offline native fetch check.';
      const url = 'https://scheduling.rutgers.edu/scheduling/academic-calendar';
      return new Response(JSON.stringify({ status: 'completed', output: [
        { type: 'web_search_call', status: 'completed', action: { type: 'search', sources: [{ type: 'url', url }] } },
        { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text,
          annotations: [{ type: 'url_citation', title: 'Mock calendar', url, start_index: 0, end_index: text.length }] }] }
      ] }));
    }
  }], resourcePersistencePath: statePath, telemetry: { enabled: false } }));
  let runtime = create();
  const ask = () => runtime.dispatchFetch('https://' + STAGING_GUIDE_HOST + '/guide-assist', { method: 'POST',
    headers: { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' },
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'native-local-check', question: STAGING_SEARCH_QUESTION,
      temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) });
  try {
    if (secondTest) {
      await ask(); assert.equal(calls, 1); // First reservation survives even a failed provider response.
      await runtime.dispose();
      Object.assign(bindings, { GUIDE_STAGING_TEST_MODE: STAGING_SECOND_SEARCH_TEST, GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '2',
        GUIDE_DAILY_BUDGET_MICRO_USD: '1225400', GUIDE_LIFETIME_BUDGET_MICRO_USD: '1225400' });
      runtime = create(); calls = 0;
    }
    const result = await (await ask()).json();
    assert.equal(calls, 1);
    assert.equal(result.status, upstreamStatus === 200 ? 'answered' : 'unavailable');
    if (upstreamStatus === 200) assert.equal(result.citations.length, 1);
    else {
      assert.equal(result.diagnostic.upstreamStatus, upstreamStatus);
      assert.equal(result.diagnostic.category, upstreamStatus === 302 ? 'http_error' : 'authentication_failed');
    }
    await runtime.dispose(); runtime = create();
    const second = await (await ask()).json();
    if (secondTest) assert.equal(second.error.code, 'rate_limited');
    else { assert.equal(second.status, 'unavailable'); assert.equal(second.diagnostic.category, 'durable_limit'); }
    assert.equal(calls, 1); // No redirect follow, automatic retry or refunded failure.
  } finally { await runtime.dispose(); }
}
console.log('Native workerd (' + (secondTest ? 'second allowance, preserved original ledger' : 'first allowance') +
  '): mocked cited search/schema, redirect rejection, upstream 401 and nonrefundable cap across restart passed. No Internet or paid HTTP.');
