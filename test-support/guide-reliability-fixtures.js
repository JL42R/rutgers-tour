import assert from 'node:assert/strict';
import { fakeAutomaticGuideFetch } from './guide-automatic-fixtures.js';

// Synthetic claims/documents, never approved knowledge or a real semantic oracle.
// Unlike an always-true verifier, this exact-entailment fixture examines the ACTUAL
// extracted input and native citation associations, and rejects missing support.
export function reliabilityTransport(scenario, calls, sources, checks) {
  const policy = scenario.policy ?? 'engineering-references-v1';
  const local = fakeAutomaticGuideFetch([], [], { planFor: () => ({ outcome: 'research', topicId: null, factIds: [], answerText: null,
    researchPolicy: policy, researchQuestion: scenario.query ?? 'Explain a general engineering concept.' }) });
  let text = '', annotations = [];
  for (const claim of scenario.claims) {
    if (text) text += ' ';
    const start = text.length; text += claim.text;
    if (scenario.markers) {
      text += ' '; const markerStart = text.length;
      text += '[Reference](' + claim.url + ')';
      annotations.push({ type: 'url_citation', title: 'Synthetic primary source', url: claim.url, start_index: markerStart, end_index: text.length });
    } else annotations.push({ type: 'url_citation', title: 'Synthetic primary source', url: claim.url, start_index: start, end_index: text.length });
  }
  for (const url of scenario.extraCitations ?? []) annotations.push({ type: 'url_citation', title: 'Synthetic extra source', url, start_index: 0, end_index: text.length });
  if (scenario.paragraphCitations) annotations = annotations.map(a => ({ ...a, start_index: 0, end_index: text.length }));
  if (scenario.swapCitations) annotations = annotations.map((a,i) => ({ ...a, url: annotations[(i+1)%annotations.length].url }));
  return async (url, init) => {
    if (url !== 'https://api.openai.com/v1/responses') {
      sources.push(url); assert.equal(init.redirect, 'manual'); assert.equal(init.credentials, 'omit');
      assert.equal(init.headers.Authorization, undefined);
      const doc = scenario.documents.find(d => d.url === url); assert.ok(doc);
      return new Response(doc.html, { status: doc.status ?? 200, headers: { 'Content-Type': doc.type ?? 'text/html' } });
    }
    const body = JSON.parse(init.body); calls.push(body);
    if (body.tools?.length) return Response.json({ status: 'completed', output: [
      { type: 'web_search_call', status: 'completed', action: { type: 'search', sources: scenario.documents.map(d => ({ type: 'url', url: d.url })) } },
      { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations }] }
    ] });
    if (body.text?.format?.name !== 'guide_research_check') return local(url, init);
    const data = JSON.parse(body.input[1].content[0].text); checks.push(data);
    let reason = 'supported'; const selected = new Set();
    for (const [i,claim] of scenario.claims.entries()) {
      const start = data.citationText.indexOf(claim.text), end = start + claim.text.length;
      const next = scenario.claims[i+1] ? data.citationText.indexOf(scenario.claims[i+1].text) : data.citationText.length + 1;
      const supporting = data.externalEvidence.filter(e => e.excerpt.includes(claim.text));
      if (!data.answerText.includes(claim.text)) { reason = 'normalization_changed'; break; }
      if (!supporting.length) { reason = data.externalEvidence.some(e => /unrelated|navigation only/i.test(e.excerpt)) ? 'irrelevant_evidence' : 'unsupported_claim'; break; }
      const source = supporting.find(e => data.citations.some(c => c.url === e.url &&
        ((c.startIndex <= start && c.endIndex >= end) || (c.startIndex >= end && c.startIndex < next))));
      if (!source) { reason = 'citation_mismatch'; break; }
      selected.add(source.id);
    }
    let verdict = { verified: reason === 'supported', reason, evidenceIds: [...selected] };
    if (scenario.verdict) verdict = scenario.verdict(data, verdict);
    if (scenario.verifierStatus) return new Response(null, { status: scenario.verifierStatus });
    return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed',
      content: [{ type: 'output_text', text: typeof verdict === 'string' ? verdict : JSON.stringify(verdict) }] }] });
  };
}
