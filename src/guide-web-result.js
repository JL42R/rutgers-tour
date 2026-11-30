import { guideResearchUrl, RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY } from './guide-research-policy.js';
export const officialRutgersUrl = value => guideResearchUrl(value, RUTGERS_RESEARCH_POLICY);

/** One entry per actual URL; retain every validated annotation span. */
export function uniqueGuideCitations(citations, policy = RUTGERS_RESEARCH_POLICY) {
  const byUrl = new Map();
  for (const citation of citations) {
    const url = guideResearchUrl(citation.url, policy);
    if (!url || typeof citation.title !== 'string' || !citation.title.trim() || citation.title.length > 160) throw new TypeError('Invalid Guide citation.');
    if (!byUrl.has(url)) byUrl.set(url, { ...citation, url, spans: [] });
    const spans = Array.isArray(citation.spans) ? citation.spans : [citation];
    for (const span of spans) if (Number.isInteger(span.startIndex) && Number.isInteger(span.endIndex) && span.endIndex > span.startIndex) {
      byUrl.get(url).spans.push({ startIndex: span.startIndex, endIndex: span.endIndex });
    }
  }
  return [...byUrl.values()];
}

/** Deliberately plain prose, with attribution in the separate vetted source list. */
export function guideAnswerText(text, citations, policy = RUTGERS_RESEARCH_POLICY) {
  const urls = new Set(uniqueGuideCitations(citations, policy).map(c => c.url));
  return text.replace(/\(\s*\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)\s*\)/g,
    (whole, label, url) => urls.has(guideResearchUrl(url, policy)) ? '' : label)
    .replace(/\[([^\]\n]+)\]\(([^\s)]+)\)?/g, '$1')
    .replace(/\*\*|__|`{1,3}/g, '').replace(/^#{1,6}\s+/gm, '')
    .replace(/\(\s*\)/g, '').replace(/[ \t]+\n/g, '\n').trim();
}

/** Plain DOM text and validated links only; never render provider HTML/Markdown. */
export function renderGuideWebResult(container, result, documentRef = document) {
  const policy = result?.sourcePolicy ?? RUTGERS_RESEARCH_POLICY;
  if (!(result?.kind === 'live_web' && result.status === 'answered' &&
    typeof result.answerText === 'string' && result.answerText.length <= 1600 &&
    Array.isArray(result.citations) && result.citations.length > 0 && result.citations.length <= 6 &&
    result.citations.every(c => guideResearchUrl(c.url, policy) && typeof c.title === 'string' && c.title.length <= 160) &&
    (policy !== TECHNICAL_RESEARCH_POLICY || result.verification === 'external-evidence-v1'))) {
    throw new TypeError('Invalid live Guide result.');
  }
  const label = documentRef.createElement('p');
  label.textContent = policy === TECHNICAL_RESEARCH_POLICY
    ? 'Externally researched general engineering explanation — not locally approved facts or confirmation of this unit’s features, configuration or operating permission.'
    : 'Live web information — not locally approved tour knowledge. Check the linked sources.';
  const answer = documentRef.createElement('p'); answer.textContent = guideAnswerText(result.answerText, result.citations, policy);
  if (answer.style) answer.style.whiteSpace = 'pre-line';
  const list = documentRef.createElement('ul');
  for (const source of uniqueGuideCitations(result.citations, policy)) {
    const item = documentRef.createElement('li'); const link = documentRef.createElement('a');
    link.href = guideResearchUrl(source.url, policy); link.textContent = source.title;
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    if (link.style) { link.style.color = '#8fcaff'; link.style.textDecoration = 'underline'; }
    item.appendChild(link); list.appendChild(item);
  }
  container.replaceChildren(label, answer, list);
}
