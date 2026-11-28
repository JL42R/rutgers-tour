import { validateGuideRequest } from '../../src/guide-api-contract.js';
import { readBoundedJson } from './http-bounds.js';
import { webSearchDecision, isFreshPublicQuestion } from './guide-web-search.js';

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
      const localOutcome = knowledge.retrieve(question)?.outcome;
      const decision = webSearchDecision({ question, consent: true, localOutcome });
      // Time-sensitive public claims must not silently reuse an old local fact.
      if (decision === 'search' && isFreshPublicQuestion(question)) {
        if (!searchPublicInformation) return reply({ kind: 'live_web', status: 'disabled',
          answerText: 'Current information needs live search, which is unavailable. Please check an official Rutgers website.', citations: [], retrievedAt: null });
        return reply(await searchPublicInformation({ question, consent: input.webConsent }, { signal: request.signal }));
      }
      const localRequest = new Request(new URL('/guide', request.url), { method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify(input.request), signal: request.signal });
      const local = await handleRequest(localRequest);
      const response = await local.json();
      // No web retry on provider errors, conflicts, clarification or routes.
      if (local.ok && response.outcome === 'unsupported' && decision === 'search' && searchPublicInformation && input.webConsent) {
        return reply(await searchPublicInformation({ question, consent: true }, { signal: request.signal }));
      }
      return reply({ kind: 'approved_local', response,
        webSearchAvailable: Boolean(local.ok && response.outcome === 'unsupported' && decision === 'search' && searchPublicInformation) }, local.status);
    } catch {
      return reply({ error: { code: 'guide_unavailable', message: 'The Guide is unavailable. Please try again later.' } }, 503);
    }
  };
}
