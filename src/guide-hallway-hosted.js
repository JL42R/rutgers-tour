import { createHostedGuideClient, renderApprovedGuideResult, GUIDE_DISABLED_MESSAGE } from './guide-hosted-client.js';
import { renderGuideWebResult, guideAnswerText } from './guide-web-result.js';
import { createGuideTurnstile } from './guide-turnstile.js';
import { TECHNICAL_RESEARCH_POLICY } from './guide-research-policy.js';
import { GUIDE_RESEARCH_DISCLOSURE } from './guide-research-authorization.js';

/** Adapts the validated hosted client to the existing hallway-only provider UI. */
export function createHostedHallwayQuestionProvider(config) {
  const wrongPublicOrigin = config.enabled === true && config.publicAccess === true &&
    (config.pageOrigin ?? globalThis.location?.origin) !== 'https://jl42r.github.io';
  const enabled = config.enabled === true && !wrongPublicOrigin;
  const challenge = enabled && config.publicAccess ? (config.challenge ?? createGuideTurnstile({ siteKey: config.turnstileSiteKey })) : null;
  const client = createHostedGuideClient({ ...config, enabled, ...(challenge ? { getChallengeToken: () => challenge.takeToken() } : {}) });
  const inactiveMessage = wrongPublicOrigin
    ? 'The public visitor check is restricted to jl42r.github.io. Use the local offline preview on localhost; no hosted request was made.'
    : GUIDE_DISABLED_MESSAGE;
  const errorMessage = 'The CORE Guide is unavailable. Please try again later or use the scripted guides.';
  return Object.freeze({
    npcId: 'hallway-guide', questionButtonLabel: 'Ask the CORE Guide', offerFromStart: true, supportsWebSearch: enabled,
    automaticResearch: enabled && config.automaticResearch === true,
    disclosure: enabled ? (config.automaticResearch ? GUIDE_RESEARCH_DISCLOSURE : 'Answers use approved tour knowledge. Questions are sent to the AI provider. Live web information is separate and requires your consent.') : inactiveMessage,
    prompt: 'What would you like to know about Rutgers ISE, this tour, or the engineering behind the equipment?',
    inputLabel: 'Question for the CORE Guide', inputPlaceholder: 'Ask about the tour, equipment or engineering',
    validationMessage: 'Enter a question of 1–300 characters.', pendingMessage: 'Your question is waiting or being checked. Keep this open; a busy Guide can take up to two minutes.', errorMessage,
    reset: () => { client.reset(); challenge?.clear(); },
    ...(challenge ? { mountQuestionForm: (form, button) => challenge.mount(form, button) } : {}),
    async ask(question, options) {
      if (!enabled) return { response: inactiveMessage, result: { kind: 'disabled', code: wrongPublicOrigin ? 'visitor_hostname_unavailable' : 'guide_disabled' } };
      const result = await client.ask(question, options);
      if (result.kind === 'cancelled') return { stale: true };
      let response = result.answerText ?? errorMessage;
      if (result.kind === 'approved_local') {
        const sources = [...new Set(result.response.factReferences.map(f => config.release.sources[f.sourceId]?.title).filter(Boolean))];
        response = `${result.response.outcome === 'answered' ? (result.answerSource === 'verified-approved-extract'
          ? 'Verified approved source extract. AI draft not accepted. ' : 'Approved local tour knowledge. ') : ''}${guideAnswerText(result.response.answerText, [])}` +
          (result.response.canonicalDirections ? ` Directions: ${result.response.canonicalDirections}` : '') +
          (sources.length ? ` Sources: ${sources.join('; ')}.` : '') +
          (result.webSearchAvailable && !config.automaticResearch ? ' You can enable live web research for an additional sourced explanation.' : '');
      } else if (result.kind === 'live_web' && result.status === 'answered') {
        const label = result.sourcePolicy === TECHNICAL_RESEARCH_POLICY
          ? 'Externally researched general engineering, separate from approved tour facts.'
          : 'Live web information, separate from approved tour facts.';
        response = (result.approvedLocal ? `Approved local tour knowledge. ${result.approvedLocal.answerText} ` : '') +
          `${label} ${guideAnswerText(result.answerText, result.citations, result.sourcePolicy)} Sources: ${result.citations.map(c => c.title).join('; ')}.`;
      }
      return { response, result };
    },
    renderResponse(container, outcome) {
      const result = outcome?.result;
      if (result?.kind === 'approved_local') {
        container.textContent = '';
        renderApprovedGuideResult(container, result.response, config.release, undefined, result.answerSource);
        if (result.webSearchAvailable && !config.automaticResearch) {
          const hint = document.createElement('p');
          hint.textContent = 'You can enable live web research for an additional sourced explanation.';
          container.appendChild(hint);
        }
      } else if (result?.kind === 'live_web' && result.status === 'answered') {
        container.textContent = '';
        if (result.approvedLocal) {
          renderApprovedGuideResult(container, result.approvedLocal, config.release);
          const external = document.createElement('section'); renderGuideWebResult(external, result); container.appendChild(external);
        } else renderGuideWebResult(container, result);
      }
    }
  });
}
