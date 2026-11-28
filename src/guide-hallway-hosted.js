import { createHostedGuideClient, renderApprovedGuideResult } from './guide-hosted-client.js';
import { renderGuideWebResult, guideAnswerText } from './guide-web-result.js';
import { createGuideTurnstile } from './guide-turnstile.js';

/** Adapts the validated hosted client to the existing hallway-only provider UI. */
export function createHostedHallwayQuestionProvider(config) {
  const challenge = config.publicAccess ? (config.challenge ?? createGuideTurnstile({ siteKey: config.turnstileSiteKey })) : null;
  const client = createHostedGuideClient({ ...config, ...(challenge ? { getChallengeToken: () => challenge.takeToken() } : {}) });
  const errorMessage = 'The CORE Guide is unavailable. Please try again later or use the scripted guides.';
  return Object.freeze({
    npcId: 'hallway-guide', questionButtonLabel: 'Ask the CORE Guide', supportsWebSearch: true,
    disclosure: 'Answers use approved tour knowledge. Questions are sent to the AI provider. Live web information is separate and requires your consent.',
    prompt: 'What would you like to know about Rutgers ISE or this tour?',
    inputLabel: 'Question for the CORE Guide', inputPlaceholder: 'Ask about Rutgers ISE or the tour',
    validationMessage: 'Enter a question of 1–300 characters.', pendingMessage: 'Checking the CORE Guide…', errorMessage,
    reset: () => { client.reset(); challenge?.clear(); },
    ...(challenge ? { mountQuestionForm: (form, button) => challenge.mount(form, button) } : {}),
    async ask(question, options) {
      const result = await client.ask(question, options);
      if (result.kind === 'cancelled') return { stale: true };
      let response = result.answerText ?? errorMessage;
      if (result.kind === 'approved_local') {
        const sources = [...new Set(result.response.factReferences.map(f => config.release.sources[f.sourceId]?.title).filter(Boolean))];
        response = `${result.response.outcome === 'answered' ? 'Approved local tour knowledge. ' : ''}${guideAnswerText(result.response.answerText, [])}` +
          (result.response.canonicalDirections ? ` Directions: ${result.response.canonicalDirections}` : '') +
          (sources.length ? ` Sources: ${sources.join('; ')}.` : '') +
          (result.webSearchAvailable ? ' You can enable live Rutgers web search when asking this question again.' : '');
      } else if (result.kind === 'live_web' && result.status === 'answered') {
        response = `Live Rutgers web information. ${guideAnswerText(result.answerText, result.citations)} Sources: ${result.citations.map(c => c.title).join('; ')}.`;
      }
      return { response, result };
    },
    renderResponse(container, outcome) {
      const result = outcome?.result;
      if (result?.kind === 'approved_local') {
        container.textContent = '';
        renderApprovedGuideResult(container, result.response, config.release);
        if (result.webSearchAvailable) {
          const hint = document.createElement('p');
          hint.textContent = 'You can enable live Rutgers web search when asking this question again.';
          container.appendChild(hint);
        }
      } else if (result?.kind === 'live_web' && result.status === 'answered') {
        container.textContent = '';
        renderGuideWebResult(container, result);
      }
    }
  });
}
