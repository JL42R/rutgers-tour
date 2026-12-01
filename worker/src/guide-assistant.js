import { validateGuideRequest } from '../../src/guide-api-contract.js';
import { readBoundedJson } from './http-bounds.js';
import { webSearchDecision, isFreshPublicQuestion } from './guide-web-search.js';
import { guideResearchPlan, RUTGERS_RESEARCH_POLICY } from './guide-research-plan.js';

/** One visitor flow; local evidence and live web results keep separate envelopes. */
export function createGuideAssistantHandler({ loadKnowledge, handleRequest, searchPublicInformation, allowedOrigins }) {
  return async request => {
    const origin = request.headers.get('origin');
    const allowed = allowedOrigins.includes(origin);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}) };
    const reply = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });
    const error = status => reply({ error: { code: 'invalid_request', message: 'Please ask a new question.' } }, status);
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
    if (!input || Object.keys(input).sort().join(',') !== 'request,webConsent' || typeof input.webConsent !== 'boolean') return error(400);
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
      return reply({ error: { code: 'guide_unavailable', message: 'The Guide is unavailable. Please try again later.' } }, 503);
    }
  };
}
