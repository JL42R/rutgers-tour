import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createLocalGuideServer } from './guide-local-server.js';
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';
import { assistantFixture, fakeAssistantFetch } from '../test-support/guide-assistant-fixtures.js';

// Separate, explicitly simulated server: no environment credentials or real HTTP transport.
export function createOfflineAssistantServer() {
  return createLocalGuideServer({ provider: 'openai', loadKnowledge: async () => prepareApprovedKnowledge(assistantFixture()),
    live: { model: 'offline-fixture-only', answerMode: 'grounded', enableWebSearch: true,
      getApiKey: () => 'offline-placeholder-only', fetchImpl: fakeAssistantFetch(),
      limits: { maxProviderRequests: 100, maxRequestsPerMinute: 60, maxConcurrentRequests: 2 } } });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const app = await createOfflineAssistantServer(); await app.start(4189);
    console.log('OFFLINE SIMULATION ONLY: http://127.0.0.1:4189/guide-assist — no paid requests, no real Rutgers knowledge.');
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await app.close(); });
  } catch { console.error('Offline preview could not start. Check whether port 4189 is already in use.'); process.exitCode = 1; }
}
