import { mkdir, writeFile } from 'node:fs/promises';
import releasedKnowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { SEARCH_MODEL } from '../worker/src/guide-search-profile.js';
import { fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';

// Run --allow-paid ONLY after explicit user authorization. No retries or batching.
const mode = process.argv[2];
if (process.argv.length !== 3 || !['--offline', '--allow-paid'].includes(mode) ||
    (mode === '--allow-paid' && (process.env.GUIDE_ENABLE_OPENAI !== '1' || process.env.GUIDE_ENABLE_WEB_SEARCH !== '1' ||
      process.env.GUIDE_OPENAI_MODEL !== SEARCH_MODEL))) {
  console.error('Choose --offline, or use the separately authorized one-request live test with the required server switches and exact reviewed model.');
  process.exitCode = 1;
} else {
  const offline = mode === '--offline'; const calls = [];
  const runtime = createGuideRuntime({ knowledge: releasedKnowledge, retrievalProfile, allowedOrigins: ['http://127.0.0.1:4179'],
    model: SEARCH_MODEL, getApiKey: () => offline ? 'offline-placeholder' : process.env.OPENAI_API_KEY,
    fetchImpl: offline ? fakeAssistantFetch(calls) : globalThis.fetch, enableWebSearch: true,
    requestTimeoutMs: 12000, limits: { maxProviderRequests: 1, maxRequestsPerMinute: 1, maxConcurrentRequests: 1 } });
  const question = 'Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?';
  const result = await runtime.searchPublicInformation({ question, consent: true });
  const artifact = offline ? 'guide-search-smoke-offline.json' : `guide-search-smoke-live-${Date.now()}.json`;
  await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
  // Validated public answer/citations only. No provider body, credential or headers.
  await writeFile(new URL('../tmp/' + artifact, import.meta.url), JSON.stringify({ mode: offline ? 'simulation' : 'real_api',
    model: SEARCH_MODEL, question, maximumProviderAttempts: 1, humanSourceAccuracyReview: 'pending', result }, null, 2) + '\n');
  console.log(JSON.stringify({ mode: offline ? 'simulation' : 'real_api', status: result.status, citations: result.citations.length,
    artifact: 'tmp/' + artifact, knowledgeApproval: 'unchanged' }));
  if (result.status !== 'answered') process.exitCode = 1;
}
