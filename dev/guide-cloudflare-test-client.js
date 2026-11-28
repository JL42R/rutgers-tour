import { officialRutgersUrl, uniqueGuideCitations, guideAnswerText } from '../src/guide-web-result.js';
import { STAGING_GUIDE_HOST, STAGING_SEARCH_QUESTION } from '../worker/src/guide-staging-test.js';
import { readBoundedJson } from '../worker/src/http-bounds.js';
import { GuideHostedCheckError, safeHostedDiagnostic } from './guide-hosted-diagnostics.js';

export const GUIDE_STAGING_ENDPOINT = 'https://' + STAGING_GUIDE_HOST + '/guide-assist';
export async function probeGuideCloudflareAccess({ cookie, fetchImpl = globalThis.fetch }) {
  validateAccessCookie(cookie);
  const preflight = await fetchImpl(GUIDE_STAGING_ENDPOINT, { method: 'OPTIONS', redirect: 'manual',
    signal: AbortSignal.timeout(15000), headers: { Origin: 'https://jl42r.github.io', 'User-Agent': 'RutgersCOREStagingAcceptance/1.0',
      'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  // Authenticated staff HTTP request, not a claim of browser CORS support.
  const response = await fetchImpl(GUIDE_STAGING_ENDPOINT, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: headers(cookie), body: '{}' });
  const value = await readBoundedJson(response, 16384);
  if (response.status !== 503 || value.error?.code !== 'guide_disabled') throw new Error('Expected authenticated disabled Worker response.');
  return { authenticatedWorkerReached: true, paidRequests: 0, anonymousPreflightStatus: preflight.status,
    anonymousPreflightAllowOrigin: preflight.headers.get('access-control-allow-origin'),
    browserCorsReady: false, // A staff HTTP probe cannot establish actual browser cookie/CORS behavior.
    credentialedPreflightHeadersPresent: preflight.status === 204 && preflight.headers.get('access-control-allow-origin') === 'https://jl42r.github.io' &&
      preflight.headers.get('access-control-allow-credentials') === 'true',
    note: 'Staff HTTP authentication works independently of browser preflight/cookie support.' };
}
export function validateAccessCookie(cookie) {
  if (typeof cookie !== 'string' || cookie.length > 8192 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(cookie)) {
    throw new GuideHostedCheckError({ phase: 'input', category: 'input_invalid' });
  }
}
function headers(cookie) {
  return { Origin: 'https://jl42r.github.io', 'Content-Type': 'application/json',
    Cookie: 'CF_Authorization=' + cookie, 'User-Agent': 'RutgersCOREStagingAcceptance/1.0' };
}
export async function requestOneGuideCloudflareSearch({ cookie, fetchImpl = globalThis.fetch, onDiagnostic = () => {} }) {
  validateAccessCookie(cookie);
  const emit = input => { try { onDiagnostic(safeHostedDiagnostic({ ...input, httpRequestInvoked: true })); } catch {} };
  const fail = input => { const error = new GuideHostedCheckError({ ...input, httpRequestInvoked: true }); emit(error.diagnostic); throw error; };
  const signal = AbortSignal.timeout(25000);
  let response;
  try { const pending = fetchImpl(GUIDE_STAGING_ENDPOINT, { method: 'POST', redirect: 'manual',
    signal, headers: headers(cookie),
    body: JSON.stringify({ request: { schemaVersion: '1.1', requestId: 'cloudflare-spring2027-acceptance-v1',
      question: STAGING_SEARCH_QUESTION, temporaryContext: { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] } }, webConsent: true }) });
    emit({ phase: 'request', category: 'request_invoked' }); response = await pending;
  }
  catch { fail({ phase: 'request', category: signal.aborted ? 'transport_timeout' : 'transport_error' }); }
  const meta = { httpStatus: response.status };
  emit({ ...meta, phase: 'response', category: 'response_received' });
  if (response.status >= 300 && response.status < 400) {
    void response.body?.cancel().catch(() => {}); fail({ ...meta, phase: 'response', category: 'access_redirect' });
  }
  if (response.headers.get('content-type')?.includes('text/html')) {
    void response.body?.cancel().catch(() => {});
    fail({ ...meta, phase: 'response', category: [401, 403].includes(response.status) ? 'access_denied' : 'response_not_json' });
  }
  let result;
  try { result = await readBoundedJson(response, 16384); }
  catch { fail({ ...meta, phase: 'body', category: signal.aborted ? 'transport_timeout' : 'response_not_json' }); }
  if (!response.ok) fail({ ...meta, phase: 'worker', category: 'worker_rejected', workerCode: result?.error?.code });
  if (result?.kind === 'live_web' && result.status === 'unavailable') fail({ ...meta, phase: 'worker',
    category: 'worker_search_unavailable', webStatus: result.status, provider: result.diagnostic });
  if (result?.kind !== 'live_web' || result.status !== 'answered' ||
      typeof result.answerText !== 'string' || !result.answerText.trim() || result.answerText.length > 1600 ||
      !Number.isFinite(Date.parse(result.retrievedAt))) fail({ ...meta, phase: 'worker', category: 'response_invalid' });
  if (!Array.isArray(result.citations) || result.citations.length < 1 || result.citations.length > 6 ||
      result.citations.some(c => !officialRutgersUrl(c.url) || typeof c.title !== 'string' || !c.title.trim() || c.title.length > 160)) {
    fail({ ...meta, phase: 'citations', category: 'citations_invalid' });
  }
  // Persist only the public fields, never arbitrary remote fields, cookies or headers.
  const publicResult = { kind: 'live_web', status: 'answered', answerText: result.answerText, retrievedAt: result.retrievedAt,
    citations: uniqueGuideCitations(result.citations).map(c => ({ title: c.title, url: c.url })) };
  if (JSON.stringify(publicResult).includes(cookie)) fail({ ...meta, phase: 'body', category: 'private_data_rejected' });
  emit({ ...meta, phase: 'complete', category: 'answered', webStatus: 'answered' });
  return publicResult;
}
export function guideCloudflareSearchHtml(result) {
  const escape = text => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return '<!doctype html><meta charset="utf-8"><title>Cloudflare Rutgers search acceptance</title><h1>Hosted Rutgers search result</h1>' +
    '<p>Live web information; human source-accuracy review remains required.</p><p style="white-space:pre-line">' + escape(guideAnswerText(result.answerText, result.citations)) + '</p><ul>' +
    uniqueGuideCitations(result.citations).map(c => {
      const url = officialRutgersUrl(c.url); if (!url) throw new Error('Invalid citation.');
      return '<li><a target="_blank" rel="noopener noreferrer" href="' + escape(url) + '">' + escape(c.title) + '</a></li>';
    }).join('') + '</ul>';
}
