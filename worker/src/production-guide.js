import releasedKnowledge from '../knowledge/approved.v1.json' with { type: 'json' };
import releasedProfile from '../knowledge/approved.profile.v1.json' with { type: 'json' };
import { prepareApprovedKnowledge } from './approved-knowledge.js';
import { createGuideRuntime } from './guide-runtime.js';
import { readBoundedBytes } from './http-bounds.js';
import { SEARCH_MODEL } from './guide-search-profile.js';
export { GuideBudget } from './guide-budget.js';

export const PRODUCTION_TOUR_ORIGIN = 'https://jl42r.github.io';
const BUDGET_OBJECT_NAME = 'guide-budget-v1';

async function clientHash(ip, secret) {
  if (typeof ip !== 'string' || !ip || ip.length > 64 || typeof secret !== 'string' || secret.length < 32) throw new Error();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ip));
  return [...new Uint8Array(bytes)].map(v => v.toString(16).padStart(2, '0')).join('');
}

/** Approved release, with deployment disabled until the reviewed staging stage. */
export function createProductionGuideHandler({ knowledge = releasedKnowledge,
  retrievalProfile = knowledge === releasedKnowledge ? releasedProfile : undefined, fetchImpl = globalThis.fetch } = {}) {
  return async function fetchGuide(request, env) {
    const origin = request.headers.get('origin');
    const allowed = origin === PRODUCTION_TOUR_ORIGIN;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': PRODUCTION_TOUR_ORIGIN } : {}) };
    const error = (code, status) => new Response(JSON.stringify({ error: { code, message: 'The Guide is unavailable. Please use the scripted tour guides.' } }), { status, headers });
    if (!allowed) return error('origin_not_allowed', 403);
    const url = new URL(request.url);
    if (url.protocol !== 'https:' || !['/guide', '/guide-assist'].includes(url.pathname) || url.search) return error('not_found', 404);
    if (request.method === 'OPTIONS') {
      const requestedHeaders = request.headers.get('access-control-request-headers') ?? '';
      if (request.headers.get('access-control-request-method') !== 'POST' ||
          requestedHeaders.split(',').some(h => h.trim() && h.trim().toLowerCase() !== 'content-type')) return error('invalid_preflight', 403);
      return new Response(null, { status: 204, headers: { ...headers,
        'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
    }
    if (request.method !== 'POST') return error('method_not_allowed', 405);
    if (env.GUIDE_ENABLED !== '1') return error('guide_disabled', 503);
    try {
      const prepared = prepareApprovedKnowledge(knowledge, { retrievalProfile });
      if (knowledge.contentClassification !== 'production' || prepared.approved.facts.length === 0 ||
          ['sources', 'topics', 'facts', 'specialists', 'zones'].some(type => prepared.approved[type].length !== knowledge[type].length) ||
          env.GUIDE_RELEASE_KNOWLEDGE_VERSION !== prepared.knowledgeVersion) return error('knowledge_not_released', 503);
      const hash = await clientHash(request.headers.get('cf-connecting-ip'), env.GUIDE_CLIENT_HASH_SECRET);
      const stub = env.GUIDE_BUDGET.get(env.GUIDE_BUDGET.idFromName(BUDGET_OBJECT_NAME));
      const budget = async (path, data) => {
        const res = await stub.fetch(new Request('https://guide-budget.internal' + path, { method: 'POST',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }));
        const value = await res.json(); if (!res.ok || value.allowed !== true) throw new Error(); return value;
      };
      try { await budget('/admit', { client: hash }); } catch { return error('rate_limited', 429); }
      const runtime = createGuideRuntime({
        knowledge, retrievalProfile, allowedOrigins: [PRODUCTION_TOUR_ORIGIN], model: env.GUIDE_OPENAI_MODEL,
        getApiKey: () => env.OPENAI_API_KEY, answerMode: env.GUIDE_ANSWER_MODE ?? 'canonical',
        enableWebSearch: env.GUIDE_ENABLE_WEB_SEARCH === '1',
        requestTimeoutMs: 10000, maxOutputTokens: 600,
        async fetchImpl(endpoint, init) {
          if (init.signal.aborted || new TextEncoder().encode(init.body).length > 32768) throw new Error();
          const body = JSON.parse(init.body);
          const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
          if (endpoint !== 'https://api.openai.com/v1/responses' || body.model !== env.GUIDE_OPENAI_MODEL ||
              body.store !== false || body.max_output_tokens > 600 || body.service_tier !== 'default' ||
              (hasTools && (env.GUIDE_ENABLE_WEB_SEARCH !== '1' || body.model !== SEARCH_MODEL ||
                body.tools.length !== 1 || body.tools[0].type !== 'web_search' || body.max_tool_calls !== 1 ||
                body.tool_choice !== 'required' || body.tools[0].filters?.allowed_domains?.join(',') !== 'rutgers.edu'))) throw new Error();
          const reservation = await budget('/reserve', { client: hash, operation: hasTools ? 'web_search' : 'answer' });
          try {
            if (init.signal.aborted) throw new Error();
            const response = await fetchImpl(endpoint, init);
            if (!response.ok) { void response.body?.cancel().catch(() => {}); return new Response(null, { status: response.status }); }
            return new Response(await readBoundedBytes(response, 65536), { status: response.status });
          } finally {
            // Failure never refunds a charged reservation. Leases expire if release fails.
            try { await budget('/release', { leaseId: reservation.leaseId }); } catch { /* fail closed */ }
          }
        }
      });
      return await (url.pathname === '/guide-assist' ? runtime.handleAssistantRequest : runtime.handleRequest)(request);
    } catch { return error('guide_unavailable', 503); }
  };
}

export default { fetch: createProductionGuideHandler() };
