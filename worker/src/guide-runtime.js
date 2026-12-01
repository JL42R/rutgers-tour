import { createStaticApprovedKnowledgeLoader } from './approved-knowledge.js';
import { createGuideHandler } from './guide-handler.js';
import { createOpenAIGuideModel } from './openai-guide-model.js';
import { createGroundedAnswerVerifier } from './grounded-guide-answer.js';
import { readBoundedJson } from './http-bounds.js';
import { createGuideWebSearch } from './guide-web-search.js';
import { createGuideAssistantHandler } from './guide-assistant.js';
import { createProviderDiagnosticReporter, GuideProviderTransportError } from './guide-provider-diagnostics.js';
import { guideResearchPlan } from './guide-research-plan.js';
import { createGuideResearchVerifier } from './guide-research-evidence.js';
import { createGuideResearchWriter } from './guide-research-writer.js';
import { createGuideSemanticResolver } from './guide-semantic-resolution.js';
import { createGuideQuestionPlanner } from './guide-question-planner.js';

const OPTION_FIELDS = new Set([
  'knowledge', 'retrievalProfile', 'getApiKey', 'model', 'searchModel', 'fetchImpl', 'sourceFetchImpl',
  'allowedOrigins', 'requestTimeoutMs', 'maxOutputTokens', 'limits', 'answerMode', 'enableWebSearch', 'onProviderDiagnostic', 'semanticResolution'
]);
const DEFAULT_LIMITS = Object.freeze({
  maxProviderRequests: 20,
  maxRequestsPerMinute: 6,
  maxConcurrentRequests: 1
});
const LIMIT_MAXIMUMS = Object.freeze({
  maxProviderRequests: 100,
  maxRequestsPerMinute: 60,
  maxConcurrentRequests: 4
});

function invalidConfiguration() {
  return new TypeError('Guide runtime configuration is invalid.');
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function integer(value, fallback, maximum) {
  const selected = value === undefined ? fallback : value;
  if (!Number.isInteger(selected) || selected < 1 || selected > maximum) {
    throw invalidConfiguration();
  }
  return selected;
}

function origins(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 5) {
    throw invalidConfiguration();
  }
  for (const origin of value) {
    let url;
    try { url = new URL(origin); } catch { throw invalidConfiguration(); }
    if (typeof origin !== 'string' || origin !== url.origin ||
        (url.protocol !== 'https:' &&
         !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)))) {
      throw invalidConfiguration();
    }
  }
  return [...new Set(value)];
}

/**
 * Trusted server configuration only. Construction does not read a credential or
 * perform I/O. Limits belong to this runtime instance and reset on reconstruction.
 * They are finite development safeguards, not a distributed or monetary budget.
 */
export function createGuideRuntime(options = {}) {
  if (!isRecord(options) || Object.keys(options).some(key => !OPTION_FIELDS.has(key)) ||
      typeof options.getApiKey !== 'function' || typeof options.fetchImpl !== 'function' ||
      typeof options.model !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(options.model)) {
    throw invalidConfiguration();
  }
  const allowedOrigins = origins(options.allowedOrigins);
  if (options.searchModel !== undefined && (typeof options.searchModel !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(options.searchModel))) throw invalidConfiguration();
  if (options.sourceFetchImpl !== undefined && typeof options.sourceFetchImpl !== 'function') throw invalidConfiguration();
  const onProviderDiagnostic = createProviderDiagnosticReporter(options.onProviderDiagnostic);
  const answerMode = options.answerMode ?? 'canonical';
  if (!['canonical', 'grounded'].includes(answerMode)) throw invalidConfiguration();
  if (options.enableWebSearch !== undefined && typeof options.enableWebSearch !== 'boolean') throw invalidConfiguration();
  if (options.semanticResolution !== undefined && typeof options.semanticResolution !== 'boolean') throw invalidConfiguration();
  const requestTimeoutMs = integer(options.requestTimeoutMs, 3000, 30000);
  const maxOutputTokens = integer(options.maxOutputTokens, 300, 1200);
  const suppliedLimits = options.limits === undefined ? {} : options.limits;
  if (!isRecord(suppliedLimits) ||
      Object.keys(suppliedLimits).some(key => !Object.hasOwn(DEFAULT_LIMITS, key))) {
    throw invalidConfiguration();
  }
  const limits = Object.fromEntries(Object.entries(DEFAULT_LIMITS).map(([key, fallback]) => [
    key, integer(suppliedLimits[key], fallback, LIMIT_MAXIMUMS[key])
  ]));
  let loadKnowledge;
  try {
    loadKnowledge = createStaticApprovedKnowledgeLoader(options.knowledge, {
      retrievalProfile: options.retrievalProfile
    });
  } catch {
    // Validation errors may contain source text. Do not echo trusted input either.
    throw invalidConfiguration();
  }

  const transport = options.fetchImpl;
  const keyAccessor = options.getApiKey;
  let attempts = 0;
  let active = 0;
  let recent = [];
  const providerOptions = {
    model: options.model,
    maxOutputTokens,
    requestTimeoutMs,
    onProviderDiagnostic,
    async getApiKey() {
      const key = await keyAccessor();
      if (typeof key !== 'string' || !/^[\x21-\x7e]{1,512}$/.test(key)) {
        throw new Error('Guide credentials are unavailable.');
      }
      return key;
    },
    async fetchImpl(url, init) {
      if (init.signal.aborted) throw new Error('Guide request was cancelled.');
      const now = performance.now();
      recent = recent.filter(time => now - time < 60000);
      if (attempts >= limits.maxProviderRequests || recent.length >= limits.maxRequestsPerMinute ||
          active >= limits.maxConcurrentRequests) {
        throw new GuideProviderTransportError('local_limit');
      }
      // Synchronous reservation before any await prevents concurrent overspending.
      attempts += 1;
      recent.push(now);
      active += 1;
      let released = false;
      const release = () => {
        if (!released) { released = true; active -= 1; }
      };
      try {
        const response = await transport(url, init);
        if (init.signal.aborted) {
          // Native fetch cooperates with abort; injected transports may not.
          if (response instanceof Response) void response.body?.cancel().catch(() => {});
          throw new Error('Guide request was cancelled.');
        }
        if (!(response instanceof Response)) throw new GuideProviderTransportError('invalid_response');
        if (!response.ok) {
          void response.body?.cancel().catch(() => {});
          release();
          return { status: response.status };
        }
        // Keep the slot until the underlying body read settles, including after
        // the adapter times out. A noncooperative reader cannot free its own slot.
        return {
          status: response.status,
          async json() {
            try { return await readBoundedJson(response, 65536); } finally { release(); }
          }
        };
      } catch (error) {
        release();
        if (error instanceof GuideProviderTransportError) throw error;
        throw new GuideProviderTransportError('connection_failed');
      }
    }
  };
  const model = createOpenAIGuideModel(providerOptions);
  const webSearch = options.enableWebSearch === true ? createGuideWebSearch({ ...providerOptions, model: options.searchModel ?? options.model,
    sourceFetchImpl: options.sourceFetchImpl ?? options.fetchImpl, verifyResearch: createGuideResearchVerifier(providerOptions) }) : null;
  const automaticSearch = options.enableWebSearch === true ? createGuideWebSearch({ ...providerOptions, requestTimeoutMs: Math.min(10000, requestTimeoutMs), model: options.searchModel ?? options.model,
    sourceFetchImpl: options.sourceFetchImpl ?? options.fetchImpl,
    writeResearch: createGuideResearchWriter(providerOptions),
    verifyResearch: createGuideResearchVerifier({ ...providerOptions, requestTimeoutMs: Math.min(10000, requestTimeoutMs) }) }) : null;
  const searchPublicInformation = webSearch ? async (input, invocation = {}) => {
    if (input?.automaticPlan) return automaticSearch.search({ question: input.question, consent: input.consent,
      localOutcome: input.automaticPlan.localOutcome, plan: input.automaticPlan }, invocation);
    const knowledge = await loadKnowledge();
    const plan = guideResearchPlan(knowledge, { question: input?.question, temporaryContext: input?.temporaryContext,
      schemaVersion: input?.schemaVersion ?? '1.1', requestId: input?.requestId ?? 'research' });
    return webSearch.search({ question: input?.question, consent: input?.consent, localOutcome: plan.localOutcome, plan }, invocation);
  } : null;
  const handleRequest = createGuideHandler({
    loadKnowledge,
    model,
    answerMode,
    answerVerifier: answerMode === 'grounded' ? createGroundedAnswerVerifier(providerOptions) : null,
    allowedOrigins,
    allowMissingOrigin: false,
    modelTimeoutMs: requestTimeoutMs,
    onProviderDiagnostic,
    ...(options.semanticResolution ? { resolveEvidence: createGuideSemanticResolver(providerOptions), requireVerifiedAnswers: true } : {})
  });
  return Object.freeze({
    ...(searchPublicInformation ? { searchPublicInformation } : {}),
    handleRequest,
    handleAssistantRequest: createGuideAssistantHandler({ loadKnowledge, handleRequest, searchPublicInformation, allowedOrigins,
      ...(options.semanticResolution ? { planQuestion: createGuideQuestionPlanner(providerOptions) } : {}) })
  });
}
