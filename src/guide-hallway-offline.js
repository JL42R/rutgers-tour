// Loaded only by the loopback Vite-development guard. No bridge, key or network.
import { createStaticApprovedKnowledgeLoader, prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';
import { createGuideHandler } from '../worker/src/guide-handler.js';
import { createGuideAssistantHandler } from '../worker/src/guide-assistant.js';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import { HOSTED_GUIDE_CONFIG } from './guide-hosted-config.js';
import { createHostedHallwayQuestionProvider } from './guide-hallway-hosted.js';

export const GUIDE_OFFLINE_NOTICE = 'LOCAL OFFLINE PREVIEW — approved facts with deterministic answers. No OpenAI, internet search or Turnstile requests. Not a live AI test.';
export function isGuideOfflineEnabled({ isDevelopment = false, hostname, search = '' } = {}) {
  const params = new URLSearchParams(search);
  return isDevelopment === true && ['127.0.0.1', 'localhost', '[::1]'].includes(hostname) &&
    params.get('guideOffline') === '1' && params.getAll('guideOffline').length === 1 &&
    !['guideMock', 'guideLive', 'guideBackend', 'guideProfile'].some(key => params.has(key));
}

export function createOfflineHallwayQuestionProvider(options) {
  if (!isGuideOfflineEnabled(options)) throw new TypeError('Offline preview requires explicit loopback development mode.');
  // Fixed in-memory bridge addresses reuse the existing strict client contract.
  // They are never fetched: this closure handles every request inside the browser.
  const origin = 'http://127.0.0.1:4179', endpoint = 'http://127.0.0.1:4189/guide-assist';
  // Browser Request guards may strip server-only Origin headers. Supply that
  // metadata to our in-memory handlers, never to fetch or a public endpoint.
  const inMemoryRequest = request => ({ url: request.url, method: request.method,
    headers: new Headers({ Origin: origin, 'Content-Type': 'application/json' }), body: request.body, signal: request.signal });
  const loadKnowledge = createStaticApprovedKnowledgeLoader(knowledge, { retrievalProfile });
  // This development-only transport serves local data, independently of the
  // browser catalog published for the separately deployed hosted Worker.
  const prepared = prepareApprovedKnowledge(knowledge, { retrievalProfile });
  const localRelease = { knowledgeVersion: prepared.knowledgeVersion, catalog: prepared.catalog,
    sources: Object.fromEntries(prepared.approved.sources.map(s => [s.id, { title: s.title, reference: s.reference, location: s.location }])) };
  const handleRequest = createGuideHandler({ loadKnowledge, allowedOrigins: [origin], answerMode: 'grounded',
    // Use the production context-aware retrieval, but always reject generated
    // prose so the handler displays its evidence-bound canonical fallback.
    answerVerifier: { async verifyAnswer() { return { grounded: false, answersQuestion: false, usedFactIds: [] }; } },
    model: { async generateResponse(request) {
      // Select only the existing retrieval's allowed facts. Canonical rendering
      // constructs the answer from approved text; this placeholder is never shown.
      return { supported: true, topicId: request.topicId, usedFactIds: [...request.allowedFactIds], answerText: 'Offline evidence selection.' };
    } } });
  const handleAssistantRequest = createGuideAssistantHandler({ loadKnowledge,
    handleRequest: request => handleRequest(inMemoryRequest(request)), allowedOrigins: [origin] });
  const provider = createHostedHallwayQuestionProvider({ ...HOSTED_GUIDE_CONFIG, enabled: true,
    release: localRelease,
    automaticResearch: false,
    publicAccess: false, development: true, pageOrigin: origin, endpoint,
    fetchImpl: (url, init) => {
      if (url !== endpoint) throw new TypeError('Invalid in-memory preview endpoint.');
      return handleAssistantRequest(inMemoryRequest(new Request(url, init)));
    } });
  return Object.freeze({ ...provider, supportsWebSearch: false, disclosure: GUIDE_OFFLINE_NOTICE,
    pendingMessage: 'Checking approved facts in this browser…',
    async ask(question) {
      const outcome = await provider.ask(question, { webConsent: false });
      return { ...outcome, response: GUIDE_OFFLINE_NOTICE + ' ' + outcome.response };
    },
    renderResponse(container, outcome) {
      provider.renderResponse(container, outcome);
      const notice = document.createElement('p'); notice.textContent = GUIDE_OFFLINE_NOTICE; container.appendChild(notice);
    }
  });
}
