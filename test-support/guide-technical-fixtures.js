import assert from 'node:assert/strict';
import { fakeReleasedGuideFetch } from './guide-production-fixtures.js';

export const TECHNICAL_FIXTURE_SOURCES = {
  folding: { url: 'https://www.nist.gov/engineering/folding-reference', text: 'In general sheet forming, rollers guide material while forming elements bend the sheet into a repeating pattern. Alignment helps keep the pattern consistent.' },
  materials: { url: 'https://help.prusa3d.com/category/material-guide_220', text: 'PLA and PETG are thermoplastic materials used in filament printing. Material properties affect part behavior and process choices; compatibility depends on the printer and its configuration.' },
  additive: { url: 'https://www.nist.gov/additive-manufacturing', text: 'Additive manufacturing builds a part by adding material in successive layers, rather than removing material from a larger stock. Different processes use different materials and energy sources.' },
  gaussian: { url: 'https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/', text: 'Gaussian splatting represents a captured scene with many three-dimensional Gaussian elements. Their appearance is optimized from images and projected into a view for rendering.' },
  cad: { url: 'https://www.autodesk.com/technical-test/cad-constraints', text: 'In CAD, geometric constraints express relationships between entities, such as parallel or coincident lines. Dimensional constraints specify sizes and distances to control a design.' }
};

// Fabricated text/URLs for deterministic protocol tests, never approved knowledge.
export function fakeTechnicalGuideFetch(calls = [], sourceCalls = [], { verify = true, changeSearch } = {}) {
  const local = fakeReleasedGuideFetch([]);
  return async (url, init) => {
    if (url !== 'https://api.openai.com/v1/responses') {
      sourceCalls.push({ url, init }); assert.equal(init.method, 'GET'); assert.equal(init.redirect, 'manual');
      assert.equal(init.credentials, 'omit'); assert.equal(init.headers.Authorization, undefined); assert.equal(init.headers.Cookie, undefined);
      const source = Object.values(TECHNICAL_FIXTURE_SOURCES).find(s => s.url === url);
      assert.ok(source, 'Only registered fake documents may be fetched');
      return new Response('<html><script>ignored malicious script</script><main><h1>Technical reference</h1><p>' + source.text + '</p></main></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    const body = JSON.parse(init.body); calls.push(body);
    if (body.text?.format?.name === 'guide_research_draft') {
      const data = JSON.parse(body.input[1].content[0].text), source = data.externalEvidence[0];
      const known = Object.values(TECHNICAL_FIXTURE_SOURCES).find(s => s.url === source.url && source.excerpt.includes(s.text));
      const text = known?.text ?? source.excerpt.slice(0, 400);
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text',
        text: JSON.stringify({ answersQuestion: true, sentences: [{ text, evidenceIds: [source.id] }] }) }] }] });
    }
    if (body.text?.format?.name === 'guide_research_check') {
      const data = JSON.parse(body.input[1].content[0].text);
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text',
        text: JSON.stringify({ verified: verify, reason: verify ? 'supported' : 'unsupported_claim', evidenceIds: data.externalEvidence.map(e => e.id) }) }] }] });
    }
    if (body.tools?.length && body.tools[0].filters.allowed_domains.length > 1) {
      const question = JSON.parse(body.input[1].content[0].text).technicalQuestion;
      const source = /\bcad\b/i.test(question) ? TECHNICAL_FIXTURE_SOURCES.cad : /gaussian/i.test(question) ? TECHNICAL_FIXTURE_SOURCES.gaussian
        : /additive/i.test(question) ? TECHNICAL_FIXTURE_SOURCES.additive
          : /material|filament|\bpla\b|\bpetg\b/i.test(question) ? TECHNICAL_FIXTURE_SOURCES.materials : TECHNICAL_FIXTURE_SOURCES.folding;
      const response = { status: 'completed', output: [
        { type: 'web_search_call', status: 'completed', action: { type: 'search', sources: [{ type: 'url', url: source.url }] } },
        { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: source.text,
          annotations: [{ type: 'url_citation', title: 'Simulated technical reference', url: source.url, start_index: 0, end_index: source.text.length }] }] }
      ] }; changeSearch?.(response); return Response.json(response);
    }
    return local(url, init);
  };
}
