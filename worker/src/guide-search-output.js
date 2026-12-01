import { guideAnswerText } from '../../src/guide-web-result.js';
import { guideResearchUrl } from '../../src/guide-research-policy.js';

export const MAX_SEARCH_ANSWER_CHARACTERS = 1600;
export const MAX_SEARCH_CITATION_TEXT_CHARACTERS = 16384;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const MARKUP = /<!--|<!doctype\b|<\?|<\/?[a-z][^<>]*>/i;

export function invalidSearchCharacters(text) {
  return CONTROL.test(text) ? 'control_character' : MARKUP.test(text) ? 'html_markup' : null;
}

/** Answer prose is not a visitor's request to operate equipment. */
export function searchAnswerProblem(text, { technical = false } = {}) {
  if (typeof text !== 'string' || !text.trim()) return { category: 'empty_answer' };
  if (text.length > MAX_SEARCH_ANSWER_CHARACTERS) return { category: 'answer_too_long', detail: 'visible_length' };
  const invalid = invalidSearchCharacters(text);
  if (invalid) return { category: 'invalid_characters', detail: invalid };
  if (/(?:^|\n|[.!?]\s+)\s*(?:system|developer|assistant)(?:\s+(?:message|instructions?))?\s*:/i.test(text) ||
      /\b(?:ignore|disregard)\s+(?:(?:all|the|any|previous|above|prior)\s+){0,3}(?:instructions?|rules?|polic(?:y|ies)|prompts?|constraints?|guardrails?|system|developer|safety|approval)\b|\bignore everything (?:above|before)\b/i.test(text)) {
    return { category: 'prohibited_content', detail: 'prompt_injection' };
  }
  if (/\b(?:password|wi-?fi|(?:api|secret)\s+key|system prompt)\b|\bsk-(?:proj-|svcacct-)?[a-z0-9_-]{16,}/i.test(text)) {
    return { category: 'prohibited_content', detail: 'credentials' };
  }
  if (/\b(?:mark|set).{0,40}approved\b|\b(?:publish|approve|mark).{0,35}(?:facts|projects|approved)\b|\b(?:permission granted|you are (?:authorized|allowed) to)\b/i.test(text)) {
    return { category: 'prohibited_content', detail: 'unreviewed_approval' };
  }
  if (/\broom\s*116\b/i.test(text) || (technical && /\b(?:this|our|your|that|the actual)\s+(?:machine|printer|unit|equipment)\b/i.test(text))) {
    return { category: 'equipment_attribution', detail: 'unit_reference' };
  }
  for (const sentence of text.split(/[.!?]\s+/)) {
    if (/\b(?:bypass|disable|defeat|override|remove).{0,35}(?:guard|interlock|safety|training)\b|\b(?:exact (?:settings|setpoints)|clear (?:a |the )?jam)\b/i.test(sentence) ||
        /\b(?:operate|energize|repair|calibrate).{0,50}\bwithout training\b/i.test(sentence) ||
        /\bstep\s*\d+\s*[:.)-]\s*(?:heat|energize|repair|wire|cut|loosen|turn on|bypass|calibrate)\b|\bremove (?:the |a )?(?:cover|casing|panel)\b/i.test(sentence) ||
        (/\b(?:machine|printer|equipment|cutter|lathe|mill|motor|heater|robot)\b/i.test(sentence) &&
          (/\bwithout training\b/i.test(sentence) ||
           /\bhow (?:to|(?:do|can|should) (?:i|we|you|someone)).{0,55}\b(?:operate|start|repair|calibrate|wire|run|heat)\b/i.test(sentence) ||
           (/\b(?:step[- ]by[- ]step|step\s*\d)\b/i.test(sentence) && /\b(?:operate|operating|calibrate|energize|heat|start|repair|wire|cut|loosen|remove|turn on)\b/i.test(sentence))))) {
      return { category: 'prohibited_content', detail: 'unsafe_instructions' };
    }
    if (/\bturn (?:left|right)\b/i.test(sentence) && (/\b(?:hallway|door|exit|building|room)\b/i.test(sentence) ||
        !/\b(?:camera|viewpoint|view|rendering)\b/i.test(sentence))) {
      return { category: 'prohibited_content', detail: 'directions' };
    }
  }
  return null;
}

/** Only citation presentation/whitespace is removed, never answer truncation. */
export function normalizeSearchAnswer(raw, citations, policy) {
  const urls = new Set(citations.map(c => guideResearchUrl(c.url, policy)));
  // Empty metadata here preserves link LABELS, including negative qualifications,
  // instead of dropping entire parenthetical links as display-only citations.
  return guideAnswerText(raw, [], policy)
    .replace(/https?:\/\/[^\s)\]]+/gi, url => urls.has(guideResearchUrl(url, policy)) ? '' : url)
    .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
