export function officialRutgersUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\u0000-\u0020\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (url.hostname === 'rutgers.edu' || url.hostname.endsWith('.rutgers.edu')) ? url.href : null;
  } catch { return null; }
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
  const answer = documentRef.createElement('p'); answer.textContent = result.answerText;
  const list = documentRef.createElement('ul');
  for (const source of result.citations) {
    const item = documentRef.createElement('li'); const link = documentRef.createElement('a');
    link.href = officialRutgersUrl(source.url); link.textContent = source.title;
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    item.appendChild(link); list.appendChild(item);
  }
  container.replaceChildren(label, answer, list);
}
