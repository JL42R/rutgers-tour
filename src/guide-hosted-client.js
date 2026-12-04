import { GUIDE_API_SCHEMA_VERSION, validateGuideResponse } from './guide-api-contract.js';
import { uniqueGuideCitations, guideAnswerText } from './guide-web-result.js';
import { guideResearchUrl, guideResearchFollowUp, researchQuestionPolicy, RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY } from './guide-research-policy.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from './guide-research-authorization.js';

const emptyContext = () => ({ topicIds: [], specialistNpcIds: [], destinationZoneIds: [] });
export const GUIDE_DISABLED_MESSAGE = 'Live AI responses are intentionally disabled. The chat interface is working, but no paid request was made. Please use the scripted tour guides.';
const unavailable = () => ({ kind: 'client_error', answerText: 'The Guide is unavailable. Please try again later or use the scripted guides.' });
function untilAbort(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error('Guide request cancelled.'));
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

export function safeGuideSourceUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (url.hostname === 'rutgers.edu' || url.hostname.endsWith('.rutgers.edu') || url.hostname === 'github.com' || url.hostname === 'patents.google.com') ? url.href : null;
  } catch { return null; }
}

/** Trusted build configuration only; UI availability never activates this transport. */
export function createHostedGuideClient({ enabled = false, endpoint, release, fetchImpl = globalThis.fetch,
  pageOrigin = globalThis.location?.origin, timeoutMs = 25000, development = false,
  publicAccess = false, ownerAccess = false, getChallengeToken, expoProfile, automaticResearch = false } = {}) {
  let url;
  try { url = new URL(endpoint); } catch { if (enabled) throw new TypeError('Invalid Guide endpoint.'); }
  const allowedTransport = url && ((url.protocol === 'https:' && !url.port && pageOrigin === 'https://jl42r.github.io') ||
    (development === true && pageOrigin === 'http://127.0.0.1:4179' && url.origin === 'http://127.0.0.1:4189'));
  if (enabled && (!release?.catalog || release.catalog.knowledgeVersions?.length !== 1 ||
      release.catalog.knowledgeVersions[0] !== release.knowledgeVersion || !release.sources ||
      !url || url.pathname !== '/guide-assist' || url.search || url.hash || url.username || url.password || !allowedTransport)) {
    throw new TypeError('Invalid Guide activation configuration.');
  }
  if (enabled && publicAccess && (url.href !== 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist' ||
      typeof getChallengeToken !== 'function')) throw new TypeError('Invalid public Guide configuration.');
  if (typeof ownerAccess !== 'boolean' || (ownerAccess && enabled && publicAccess && (
      url?.href !== 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist' || pageOrigin !== 'https://jl42r.github.io')))
    throw new TypeError('Invalid owner Access transport.');
  if ((expoProfile !== undefined && expoProfile !== 'core-expo-2026-v1') ||
      !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > (expoProfile ? 115000 : 30000) ||
      typeof fetchImpl !== 'function' || typeof automaticResearch !== 'boolean') throw new TypeError('Invalid Guide transport.');
  let context = emptyContext();
  let publicQuestion = null;
  // Signed opaque rate bucket, memory only. Every question still uses Turnstile.
  let visitorSession = null;
  let active;
  let sequence = 0;
  const cancel = () => { active?.abort(); active = null; };
  return Object.freeze({
    cancel,
    reset() { cancel(); context = emptyContext(); publicQuestion = null; },
    async ask(question, { webConsent = false } = {}) {
      cancel();
      if (!enabled) return { kind: 'disabled', code: 'guide_disabled', answerText: GUIDE_DISABLED_MESSAGE };
      if (typeof question !== 'string' || !question.trim() || question.length > 300 || typeof webConsent !== 'boolean') return unavailable();
      // Keep the named subject through consecutive pronoun-only turns. A named
      // new subject replaces it only after a valid answer; failures clear it.
      const continuesSubject = publicQuestion && guideResearchFollowUp(question) && researchQuestionPolicy(question) === null;
      const publicFollowUp = !automaticResearch && publicQuestion && guideResearchFollowUp(question) &&
        researchQuestionPolicy(question) !== RUTGERS_RESEARCH_POLICY &&
        !/\b(?:gaussian|splatting|cad|additive manufacturing)\b/i.test(question);
      const submittedQuestion = publicFollowUp ? `${publicQuestion} — ${question}` : question;
      if (submittedQuestion.length > 300) return { kind: 'client_error', answerText: 'Please include the public topic in a shorter question.' };
      const controller = new AbortController(); active = controller;
      const requestId = `hosted-${++sequence}`;
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
      try {
        const proofHeaders = {};
        if (publicAccess) {
          const token = await untilAbort(Promise.resolve().then(() => getChallengeToken()), controller.signal);
          if (typeof token !== 'string' || !/^[\x21-\x7e]{1,2048}$/.test(token)) throw new Error();
          proofHeaders['X-Guide-Turnstile'] = token;
          if (visitorSession) proofHeaders['X-Guide-Visitor'] = visitorSession;
        }
        const response = await untilAbort(fetchImpl(url.href, { method: 'POST', credentials: ownerAccess && publicAccess ? 'include' : 'omit', redirect: 'error', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', ...proofHeaders }, signal: controller.signal,
          body: JSON.stringify({ request: { schemaVersion: GUIDE_API_SCHEMA_VERSION, requestId, question: submittedQuestion, temporaryContext: context }, webConsent: automaticResearch || webConsent,
            ...(automaticResearch ? { researchAuthorization: GUIDE_RESEARCH_AUTHORIZATION, previousQuestion: publicQuestion } : {}) }) }), controller.signal);
        const returnedSession = response.headers.get('X-Guide-Visitor');
        if (publicAccess && returnedSession && /^[a-f0-9]{32}\.\d{10}\.[a-f0-9]{64}$/.test(returnedSession)) visitorSession = returnedSession;
        // Limit streaming bytes; never trust Content-Length alone.
        const reader = response.body?.getReader();
        if (!reader) throw new Error();
        let total = 0; const chunks = [];
        try {
          while (true) {
            const { done, value } = await untilAbort(reader.read(), controller.signal); if (done) break;
            total += value.byteLength; if (total > 16384) throw new Error(); chunks.push(value);
          }
        } catch { void reader.cancel().catch(() => {}); throw new Error(); }
        finally { reader.releaseLock(); }
        if (active !== controller || controller.signal.aborted) return { kind: 'cancelled' };
        const bytes = new Uint8Array(total); let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
        const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        const capacityMessages = {
          guide_busy:'The Guide is helping several visitors. Please try again shortly or use the scripted tour guides.',
          guide_scheduled:'CORE Guide opens December 4 at 9:30 AM Eastern. You can use the scripted tour guides now.',
          guide_event_ended:'The live AI event has ended. You can continue exploring with the scripted tour guides.',
          guide_capacity_exhausted:'The AI event’s available capacity has been used. Please continue with the scripted tour guides.',
          verified_answer_pending:'That verified answer is still being prepared. Please try again shortly or use the scripted tour guides.'
        };
        if([429,503].includes(response.status)&&Object.hasOwn(capacityMessages,value.error?.code)){
          context = emptyContext(); publicQuestion = null;
          const retry=Number(response.headers.get('Retry-After'));
          return {kind:'client_error',...(response.status===429?{retryable:true}:{}),
            ...(Number.isInteger(retry)&&retry>0&&retry<=120?{retryAfterSeconds:retry}:{}),
            answerText:value.error.code==='guide_busy'&&Number.isInteger(retry)&&retry>0&&retry<=120
              ?`The Guide is busy. Please wait about ${retry} seconds and send your question again.`:capacityMessages[value.error.code]};
        }
        if (response.status === 503 && value.error?.code === 'guide_disabled') {
          context = emptyContext(); publicQuestion = null;
          return { kind: 'disabled', code: 'guide_disabled', answerText: GUIDE_DISABLED_MESSAGE };
        }
        if (value.kind === 'live_web') {
          const policy = value.sourcePolicy ?? RUTGERS_RESEARCH_POLICY;
          if (![RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY].includes(policy)) throw new Error();
          if (!response.ok || !['answered', 'consent_required', 'disabled', 'not_needed', 'unsupported', 'unavailable'].includes(value.status) ||
              typeof value.answerText !== 'string' || value.answerText.length > 1600 || !Array.isArray(value.citations) ||
              (value.status === 'answered' ? value.citations.length < 1 || value.citations.length > 6 ||
                value.citations.some(c => !guideResearchUrl(c.url, policy) || typeof c.title !== 'string' || !c.title.trim() || c.title.length > 160)
                : value.citations.length !== 0)) throw new Error();
          const approvedLocal = value.approvedLocal ?? null;
          if (policy === TECHNICAL_RESEARCH_POLICY && value.status === 'answered' &&
              (value.verification !== 'external-evidence-v1' || (approvedLocal &&
                !validateGuideResponse(approvedLocal, { catalog: release.catalog, expectedRequestId: requestId }).valid))) throw new Error();
          if (automaticResearch && value.status === 'answered' && value.researchVerification !== 'retrieved-evidence-v1') throw new Error();
          if (policy !== TECHNICAL_RESEARCH_POLICY && approvedLocal) throw new Error();
          // Live web answers never create approved context IDs or update the catalog.
          if (value.status === 'answered') {
            context = approvedLocal ? { topicIds: [approvedLocal.topicId], specialistNpcIds: [], destinationZoneIds: [] } : emptyContext();
            if (!publicFollowUp && !continuesSubject) publicQuestion = question;
          } else if (automaticResearch) { context = emptyContext(); publicQuestion = null; }
          return { kind: 'live_web', status: value.status, answerText: value.answerText, retrievedAt: value.retrievedAt,
            sourcePolicy: policy, ...(policy === TECHNICAL_RESEARCH_POLICY ? { approvedLocal, verification: value.verification } : {}),
            citations: uniqueGuideCitations(value.citations, policy) };
        }
        if (value.kind !== 'approved_local' || value.response?.requestId !== requestId ||
            !validateGuideResponse(value.response, { catalog: release.catalog }).valid) {
          context = emptyContext(); throw new Error();
        }
        if (!response.ok) { context = emptyContext(); publicQuestion = null; return unavailable(); }
        const answer = value.response;
        if (answer.outcome === 'answered') { publicQuestion = automaticResearch ? (continuesSubject ? publicQuestion : question) : null; context = {
          topicIds: answer.topicId ? [answer.topicId] : [],
          specialistNpcIds: answer.specialistNpcId ? [answer.specialistNpcId] : [],
          destinationZoneIds: answer.destinationZoneId ? [answer.destinationZoneId] : []
        }; } else if (automaticResearch) { context = emptyContext(); publicQuestion = null; }
        return value;
      } catch {
        if (active !== controller) return { kind: 'cancelled' };
        context = emptyContext(); publicQuestion = null;
        return timedOut ? { kind: 'client_error', answerText: 'The Guide took too long to reply. The request may already have used AI capacity. It will not retry automatically. Wait a moment before asking again, or use the scripted guides.' } : unavailable();
      }
      finally { clearTimeout(timer); if (active === controller) active = null; }
    }
  });
}

export function renderApprovedGuideResult(container, envelope, release, documentRef = document, answerSource = null) {
  if (!validateGuideResponse(envelope, { catalog: release.catalog }).valid) throw new TypeError('Invalid approved Guide result.');
  const label = documentRef.createElement('p'); label.textContent = envelope.outcome === 'answered'
    ? (answerSource === 'verified-approved-extract' ? 'Verified approved source extract (AI draft not accepted)' : 'Approved local tour knowledge') : 'Local Guide response';
  const answer = documentRef.createElement('p'); answer.textContent = guideAnswerText(envelope.answerText, []);
  const list = documentRef.createElement('ul');
  for (const sourceId of new Set(envelope.factReferences.map(ref => ref.sourceId))) {
    const source = release.sources[sourceId]; if (!source) throw new TypeError('Missing released source.');
    const item = documentRef.createElement('li'); const href = safeGuideSourceUrl(source.reference);
    const text = `${source.title} — ${source.location}`;
    if (href) {
      const link = documentRef.createElement('a'); link.textContent = text; link.href = href;
      link.target = '_blank'; link.rel = 'noopener noreferrer'; item.appendChild(link);
      if (link.style) { link.style.color = '#8fcaff'; link.style.textDecoration = 'underline'; }
    } else item.textContent = text;
    list.appendChild(item);
  }
  const directions = [];
  if (envelope.canonicalDirections) {
    const route = documentRef.createElement('p');
    route.textContent = envelope.canonicalDirections;
    directions.push(route);
  }
  container.replaceChildren(label, answer, list, ...directions);
}
