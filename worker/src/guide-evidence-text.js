// Bounded passive extraction; no script execution, HTML rendering or network I/O.
export function researchDocumentText(html, { paragraphs = false } = {}) {
  const lower = html.toLowerCase();
  let i = 0, output = '', mainSeen = false;
  while (i < html.length) {
    // Source-code line wrapping is not an article paragraph boundary.
    if (html[i] !== '<') { output += /[\r\n\t]/.test(html[i]) ? ' ' : html[i]; i++; continue; }
    if (lower.startsWith('<!--', i)) {
      const end = lower.indexOf('-->', i + 4); if (end < 0) break;
      i = end + 3; continue;
    }
    const end = html.indexOf('>', i + 1); if (end < 0) break;
    const tag = lower.slice(i + 1, end).match(/^\s*(script|style|noscript|svg|template|head|nav|header|footer)\b/);
    if (tag) {
      const closing = lower.indexOf('</' + tag[1], end + 1); if (closing < 0) break;
      const closeEnd = html.indexOf('>', closing); if (closeEnd < 0) break;
      i = closeEnd + 1;
    } else {
      const name = lower.slice(i + 1, end);
      // Find main only while parsing visible tags, never inside a comment/script.
      if (/^\s*main\b/.test(name) && !mainSeen) { output = ''; mainSeen = true; }
      if (/^\s*\/main\b/.test(name) && mainSeen) break;
      output += /^\s*\/?(?:p|div|section|article|main|h[1-6]|li|br|table|tr)\b/.test(lower.slice(i + 1, end)) ? '\n' : ' ';
      i = end + 1;
    }
  }
  output = output.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#x[0-9a-f]{1,6});/gi, entity => {
    const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' };
    if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
    const hex = entity[2]?.toLowerCase() === 'x', n = Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10);
    return n > 31 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
  }).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  return paragraphs ? output.split('\n').map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
    : output.replace(/\s+/g, ' ').trim();
}

const encoder = new TextEncoder();
// Select passages, not conclusions. The independent verifier still must find
// support for every claim; overlap is never a factual approval or relevance verdict.
export function researchExcerpt(text, { question = '', answerText = '' } = {}) {
  if (encoder.encode(text).length <= 2000) return text;
  const stop = new Set('the and that this with from into does how what why which their these those have are for can its'.split(' '));
  const terms = new Set((question + ' ' + answerText).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(t => !stop.has(t)) ?? []);
  const passages = [];
  for (const paragraph of text.split('\n')) {
    // Prefer whole paragraphs; never cut off a claim or qualification at a word
    // or byte boundary. Oversized paragraphs split only at sentence boundaries.
    const parts = encoder.encode(paragraph).length <= 2000 ? [paragraph] : paragraph.split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}])/u);
    for (const part of parts) {
      if (!part || encoder.encode(part).length > 2000) continue;
      const words = new Set(part.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
      passages.push({ text: part, index: passages.length, score: [...terms].filter(t => words.has(t)).length });
    }
  }
  const selected = []; let bytes = 0;
  for (const passage of passages.sort((a,b) => b.score - a.score || a.index - b.index)) {
    const size = encoder.encode(passage.text).length + (selected.length ? 7 : 0);
    if (bytes + size > 2000) continue;
    // A table row may be only a few words. Fill the SAME byte budget with whole
    // passages rather than arbitrarily stopping after three headings/rows.
    selected.push(passage); bytes += size;
  }
  return selected.sort((a,b) => a.index - b.index).map(p => p.text).join('\n[...]\n');
}
