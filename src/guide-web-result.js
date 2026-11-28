export function officialRutgersUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (url.hostname === 'rutgers.edu' || url.hostname.endsWith('.rutgers.edu')) ? url.href : null;
  } catch { return null; }
}

/** One entry per actual URL; retain every validated annotation span. */
export function uniqueGuideCitations(citations) {
  const byUrl = new Map();
  for (const citation of citations) {
    const url = officialRutgersUrl(citation.url);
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
export function guideAnswerText(text, citations) {
  const urls = new Set(uniqueGuideCitations(citations).map(c => c.url));
  return text.replace(/\(\s*\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)\s*\)/g,
    (whole, label, url) => urls.has(officialRutgersUrl(url)) ? '' : label)
    .replace(/\[([^\]\n]+)\]\(([^\s)]+)\)?/g, '$1')
    .replace(/\*\*|__|`{1,3}/g, '').replace(/^#{1,6}\s+/gm, '')
    .replace(/\(\s*\)/g, '').replace(/[ \t]+\n/g, '\n').trim();
}

/** Plain DOM text and validated links only; never render provider HTML/Markdown. */
export function renderGuideWebResult(container, result, documentRef = document) {
  if (!(result?.kind === 'live_web' && result.status === 'answered' &&
    typeof result.answerText === 'string' && result.answerText.length <= 1600 &&
    Array.isArray(result.citations) && result.citations.length > 0 && result.citations.length <= 6 &&
    result.citations.every(c => officialRutgersUrl(c.url) && typeof c.title === 'string' && c.title.length <= 160))) {
    throw new TypeError('Invalid live Guide result.');
  }
  const label = documentRef.createElement('p');
  label.textContent = 'Live web information — not locally approved tour knowledge. Check the linked sources.';
  const answer = documentRef.createElement('p'); answer.textContent = guideAnswerText(result.answerText, result.citations);
  if (answer.style) answer.style.whiteSpace = 'pre-line';
  const list = documentRef.createElement('ul');
  for (const source of uniqueGuideCitations(result.citations)) {
    const item = documentRef.createElement('li'); const link = documentRef.createElement('a');
    link.href = officialRutgersUrl(source.url); link.textContent = source.title;
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    if (link.style) { link.style.color = '#8fcaff'; link.style.textDecoration = 'underline'; }
    item.appendChild(link); list.appendChild(item);
  }
  container.replaceChildren(label, answer, list);
}
