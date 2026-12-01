import releasedKnowledge from '../knowledge/approved.v1.json' with { type: 'json' };
import releasedProfile from '../knowledge/approved.profile.v1.json' with { type: 'json' };
import { prepareApprovedKnowledge } from './approved-knowledge.js';
import { createGuideRuntime } from './guide-runtime.js';
import { readBoundedBytes, readBoundedJson } from './http-bounds.js';
import { SEARCH_MODEL } from './guide-search-profile.js';
import { checkStagingSearchTest, matchesStagingSearchRequest, STAGING_GUIDE_HOST } from './guide-staging-test.js';
import { GuideProviderTransportError, applyGuideDiagnosticHeaders } from './guide-provider-diagnostics.js';
import { PUBLIC_GUIDE_HOST, PUBLIC_CHALLENGE_HEADER, verifyGuideChallenge, guideChallengeHash } from './guide-public-access.js';
import { guideDeploymentPolicy } from './guide-deployment-policy.js';
import { validGuideSearchTool } from '../../src/guide-research-policy.js';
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
  retrievalProfile = knowledge === releasedKnowledge ? releasedProfile : undefined, fetchImpl = globalThis.fetch,
  publicAccess = false, challengeFetchImpl = globalThis.fetch, sourceFetchImpl = fetchImpl } = {}) {
  return async function fetchGuide(request, env) {
    const requestStarted = performance.now();
    const origin = request.headers.get('origin');
    const allowed = origin === PRODUCTION_TOUR_ORIGIN;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': PRODUCTION_TOUR_ORIGIN } : {}) };
    const error = (code, status) => new Response(JSON.stringify({ error: { code, message: 'The Guide is unavailable. Please use the scripted tour guides.' } }), { status, headers });
    if (!allowed) return error('origin_not_allowed', 403);
    const url = new URL(request.url);
    if (publicAccess && (url.hostname !== PUBLIC_GUIDE_HOST || url.pathname !== '/guide-assist')) return error('not_found', 404);
    if (url.protocol !== 'https:' || !['/guide', '/guide-assist'].includes(url.pathname) || url.search) return error('not_found', 404);
    if (request.method === 'OPTIONS') {
      const requestedHeaders = request.headers.get('access-control-request-headers') ?? '';
      if (request.headers.get('access-control-request-method') !== 'POST' ||
          requestedHeaders.split(',').some(h => h.trim() && !['content-type', ...(publicAccess ? [PUBLIC_CHALLENGE_HEADER] : [])].includes(h.trim().toLowerCase()))) return error('invalid_preflight', 403);
      return new Response(null, { status: 204, headers: { ...headers,
        'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' + (publicAccess ? ', X-Guide-Turnstile' : '') } });
    }
    if (request.method !== 'POST') return error('method_not_allowed', 405);
    const verificationOnly = publicAccess && env.GUIDE_VERIFICATION_ONLY === '1';
    if (env.GUIDE_ENABLED !== '1' && !verificationOnly) return error('guide_disabled', 503);
    if (env.GUIDE_VERIFICATION_ONLY !== undefined && !['0', '1'].includes(env.GUIDE_VERIFICATION_ONLY)) return error('guide_unavailable', 503);
    if (verificationOnly && env.GUIDE_ENABLE_WEB_SEARCH !== '0') return error('guide_unavailable', 503);
    if (publicAccess && (env.GUIDE_PUBLIC_MODE !== 'turnstile-v1' || env.GUIDE_STAGING_TEST_MODE !== undefined)) return error('guide_unavailable', 503);
    try {
      const policy = guideDeploymentPolicy(env);
      if (publicAccess) {
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return error('invalid_request', 415);
        try { await readBoundedJson(request.clone(), 4096); } catch { return error('invalid_request', 400); }
      }
      if (checkStagingSearchTest(env)) {
        if (url.hostname !== STAGING_GUIDE_HOST || url.pathname !== '/guide-assist') return error('test_request_not_allowed', 403);
        let input;
        try { input = await readBoundedJson(request.clone(), 4096); } catch { return error('invalid_request', 400); }
        if (!matchesStagingSearchRequest(input)) return error('test_request_not_allowed', 400);
      }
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
      if (publicAccess) {
        const token = request.headers.get(PUBLIC_CHALLENGE_HEADER);
        if (!await verifyGuideChallenge(token, env, request.headers.get('cf-connecting-ip'), challengeFetchImpl)) return error('challenge_required', 403);
        try { await budget('/consume-proof', { client: hash, tokenHash: await guideChallengeHash(token) }); }
        catch { return error('challenge_required', 403); }
      }
      if (verificationOnly) return error('guide_verification_only', 503);
      let providerDiagnostic = null;
      let providerCalls = 0;
      const runtime = createGuideRuntime({
        knowledge, retrievalProfile, allowedOrigins: [PRODUCTION_TOUR_ORIGIN], model: env.GUIDE_OPENAI_MODEL,
        searchModel: policy.searchModel,
        sourceFetchImpl,
        getApiKey: () => env.OPENAI_API_KEY, answerMode: env.GUIDE_ANSWER_MODE ?? 'canonical',
        enableWebSearch: env.GUIDE_ENABLE_WEB_SEARCH === '1',
        semanticResolution: policy.expo,
        onProviderDiagnostic: record => { providerDiagnostic = record; },
        requestTimeoutMs: policy.requestTimeoutMs, maxOutputTokens: 600,
        async fetchImpl(endpoint, init) {
          try { checkStagingSearchTest(env); } catch { throw new GuideProviderTransportError('staging_test_unavailable'); }
          if (init.signal.aborted || new TextEncoder().encode(init.body).length > 32768) throw new Error();
          const body = JSON.parse(init.body);
          const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
          if (endpoint !== 'https://api.openai.com/v1/responses' || body.model !== (hasTools ? policy.searchModel : env.GUIDE_OPENAI_MODEL) ||
              body.store !== false || body.max_output_tokens > 600 || body.service_tier !== 'default' ||
              (hasTools && (env.GUIDE_ENABLE_WEB_SEARCH !== '1' || body.model !== SEARCH_MODEL ||
                body.tools.length !== 1 || !validGuideSearchTool(body.tools[0]) || body.max_tool_calls !== 1 ||
                body.tool_choice !== 'required'))) throw new Error();
          let reservation;
          try { reservation = await budget('/reserve', { client: hash, operation: hasTools ? 'web_search' : 'answer' }); }
          catch { throw new GuideProviderTransportError('durable_limit'); }
          try {
            if (init.signal.aborted) throw new Error();
            providerCalls++;
            const response = await fetchImpl(endpoint, init);
            if (!response.ok) { void response.body?.cancel().catch(() => {}); return new Response(null, { status: response.status }); }
            let bytes;
            try { bytes = await readBoundedBytes(response, 65536); }
            catch (error) { if (error instanceof RangeError) throw new GuideProviderTransportError('invalid_response'); throw error; }
            return new Response(bytes, { status: response.status });
          } finally {
            // Failure never refunds a charged reservation. Leases expire if release fails.
            try { await budget('/release', { leaseId: reservation.leaseId }); } catch { /* fail closed */ }
          }
        }
      });
      const response = await (url.pathname === '/guide-assist' ? runtime.handleAssistantRequest : runtime.handleRequest)(request);
      response.headers.set('X-Guide-Provider-Calls', String(providerCalls));
      response.headers.set('X-Guide-Local-Model', env.GUIDE_OPENAI_MODEL);
      response.headers.set('X-Guide-Elapsed-Ms', String(Math.round(performance.now() - requestStarted)));
      applyGuideDiagnosticHeaders(response, providerDiagnostic);
      if (env.GUIDE_STAGING_TEST_MODE && providerDiagnostic) {
        return new Response(JSON.stringify({ ...await response.json(), diagnostic: providerDiagnostic }), { status: response.status, headers: response.headers });
      }
      return response;
    } catch { return error('guide_unavailable', 503); }
  };
}

export default { fetch: createProductionGuideHandler() };
