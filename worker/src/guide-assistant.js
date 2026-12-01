import { validateGuideRequest } from '../../src/guide-api-contract.js';
import { readBoundedJson } from './http-bounds.js';
import { webSearchDecision, isFreshPublicQuestion } from './guide-web-search.js';
import { guideResearchPlan, RUTGERS_RESEARCH_POLICY, automaticResearchPlan } from './guide-research-plan.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from '../../src/guide-research-authorization.js';

/** One visitor flow; local evidence and live web results keep separate envelopes. */
export function createGuideAssistantHandler({ loadKnowledge, handleRequest, searchPublicInformation, allowedOrigins, planQuestion }) {
  return async request => {
    const origin = request.headers.get('origin');
    const allowed = allowedOrigins.includes(origin);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}) };
    const reply = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });
    const error = status => reply({ error: { code: 'invalid_request', message: 'Please ask a new question.' } }, status);
    let failureStage = 'request_validation';
    if (!allowed) return error(403);
    if (request.method === 'OPTIONS') {
      if (request.headers.get('access-control-request-method') !== 'POST' ||
          (request.headers.get('access-control-request-headers') ?? '').split(',').some(h => h.trim() && h.trim().toLowerCase() !== 'content-type')) return error(403);
      return new Response(null, { status: 204, headers: { ...headers,
        'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
    }
    if (request.method !== 'POST') return error(405);
    if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') return error(415);
    let input;
    try { input = await readBoundedJson(request, 4096); } catch { return error(400); }
    const automatic = input?.researchAuthorization === GUIDE_RESEARCH_AUTHORIZATION;
    const fields = automatic ? 'previousQuestion,request,researchAuthorization,webConsent' : 'request,webConsent';
    if (!input || Object.keys(input).sort().join(',') !== fields || typeof input.webConsent !== 'boolean' ||
        (automatic && (input.webConsent !== true || (input.previousQuestion !== null &&
          (typeof input.previousQuestion !== 'string' || input.previousQuestion.length > 300))))) return error(400);
    try {
      const knowledge = await loadKnowledge();
      if (!validateGuideRequest(input.request, { catalog: knowledge.catalog }).valid) return error(400);
      const context = input.request.temporaryContext;
      const topic = context.topicIds.at(-1);
      const specialist = context.specialistNpcIds.at(-1);
      const zone = context.destinationZoneIds.at(-1);
      if (Boolean(specialist) !== Boolean(zone) || (specialist && (!topic ||
          knowledge.getSpecialist(specialist)?.destinationZoneId !== zone ||
          !knowledge.getSpecialist(specialist)?.topicIds.includes(topic)))) return error(400);
      const question = input.request.question;
      if (automatic) {
        failureStage = 'question_planner';
        if (typeof planQuestion !== 'function') return error(503);
        const controller = new AbortController();
        const abort = () => controller.abort(); request.signal.addEventListener('abort', abort, { once: true });
        if (request.signal.aborted) abort();
        const timer = setTimeout(abort, 32000);
        try {
          const decision = await planQuestion({ knowledge, question, temporaryContext: context, previousQuestion: input.previousQuestion }, { signal: controller.signal });
          let result;
          if (decision.outcome === 'research') {
            failureStage = 'research_plan';
            const plan = automaticResearchPlan(knowledge, { ...input.request, previousQuestion: input.previousQuestion }, decision);
            if (plan.eligible) failureStage = 'web_search';
            result = searchPublicInformation && plan.eligible ? reply(await searchPublicInformation({
              question: decision.researchQuestion, consent: true, automaticPlan: plan,
              requestId: input.request.requestId, schemaVersion: input.request.schemaVersion, temporaryContext: context
            }, { signal: controller.signal })) : reply({ kind: 'live_web', status: 'unsupported',
              answerText: 'I cannot establish those details about the actual equipment. Please ask its scripted guide.', citations: [], retrievedAt: null });
            if (!plan.eligible) {
              result.headers.set('X-Guide-Failure-Stage', 'research_plan');
              result.headers.set('X-Guide-Failure-Reason', 'policy_rejected');
              result.headers.set('X-Guide-Upstream-Status', '200');
            }
          } else if (decision.outcome === 'matched') {
            failureStage = 'local_generation';
            const localRequest = new Request(new URL('/guide', request.url), { method: 'POST',
              headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(input.request), signal: controller.signal });
            const local = await handleRequest(localRequest, { ...decision, previousQuestion: input.previousQuestion });
            result = reply({ kind: 'approved_local', response: await local.json(), webSearchAvailable: false,
              ...(local.headers.get('X-Guide-Answer-Source') === 'verified-approved-extract' ? { answerSource: 'verified-approved-extract' } : {}) }, local.status);
            for (const h of ['X-Guide-Resolution', 'X-Guide-Generation', 'X-Guide-Verification', 'X-Guide-Answer-Source']) if (local.headers.has(h)) result.headers.set(h, local.headers.get(h));
          } else {
            const response = { schemaVersion: input.request.schemaVersion, requestId: input.request.requestId,
              outcome: decision.outcome === 'clarify' ? 'clarify' : 'unsupported', answerText: decision.outcome === 'clarify'
                ? 'Which machine or topic do you mean?' : 'I can help with Rutgers, this tour and related engineering, but cannot verify that request.',
              factReferences: [], topicId: null, specialistNpcId: null, destinationZoneId: null, canonicalDirections: null,
              knowledgeVersion: knowledge.knowledgeVersion, error: null,
              ...(input.request.schemaVersion !== '1.0' ? { specialistName: null, destinationZoneName: null } : {}) };
            result = reply({ kind: 'approved_local', response, webSearchAvailable: false });
          }
          result.headers.set('X-Guide-Research-Authorization', GUIDE_RESEARCH_AUTHORIZATION);
          result.headers.set('X-Guide-Decision', decision.outcome);
          return result;
        } finally { clearTimeout(timer); request.signal.removeEventListener('abort', abort); }
      }
      const plan = guideResearchPlan(knowledge, input.request);
      const decision = webSearchDecision({ question, consent: true, localOutcome: plan.localOutcome, plan });
      const research = () => searchPublicInformation({ question, consent: input.webConsent,
        requestId: input.request.requestId, schemaVersion: input.request.schemaVersion, temporaryContext: context }, { signal: request.signal });
      // Time-sensitive public claims must not silently reuse an old local fact.
      if (decision === 'search' && ((plan.policy === RUTGERS_RESEARCH_POLICY && isFreshPublicQuestion(question)) ||
          (plan.preferTechnical && input.webConsent))) {
        if (!searchPublicInformation) return reply({ kind: 'live_web', status: 'disabled',
          answerText: 'Live research is unavailable. Please use the approved tour information or authoritative sources.', citations: [], retrievedAt: null });
        return reply(await research());
      }
      const localRequest = new Request(new URL('/guide', request.url), { method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify(input.request), signal: request.signal });
      const local = await handleRequest(localRequest);
      const response = await local.json();
      // No web retry on provider errors, conflicts, clarification or routes.
      if (local.ok && response.outcome === 'unsupported' && decision === 'search' && searchPublicInformation && input.webConsent) {
        return reply(await research());
      }
      const result = reply({ kind: 'approved_local', response,
        webSearchAvailable: Boolean(local.ok && ['answered', 'unsupported'].includes(response.outcome) &&
          decision === 'search' && searchPublicInformation) }, local.status);
      for (const header of ['X-Guide-Resolution', 'X-Guide-Generation', 'X-Guide-Verification']) {
        if (local.headers.has(header)) result.headers.set(header, local.headers.get(header));
      }
      return result;
    } catch {
      const response = reply({ error: { code: 'guide_unavailable', message: 'The Guide is unavailable. Please try again later.' } }, 503);
      response.headers.set('X-Guide-Failure-Stage', failureStage);
      response.headers.set('X-Guide-Failure-Reason', 'unexpected_failure');
      if (failureStage === 'research_plan') response.headers.set('X-Guide-Upstream-Status', '200');
      return response;
    }
  };
}
