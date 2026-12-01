import { fakeAssistantFetch } from './guide-assistant-fixtures.js';

// Offline HTTP only: echoes selected approved evidence, never invents model prose.
export function fakeReleasedGuideFetch(calls = []) {
  const search = fakeAssistantFetch(calls);
  return async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.tools?.[0]?.type === 'web_search') return search(url, init);
    calls.push(body);
    if (body.text?.format?.name === 'guide_grounding_choice') {
      const data = JSON.parse(body.input[1].content[0].text);
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text',
        text: JSON.stringify({ selection: 'generated', rejection: 'none', generatedGrounded: true, generatedComplete: true,
          extractGrounded: true, extractComplete: true, usedFactIds: data.evidence.map(f => f.id) }) }] }] });
    }
    if (body.text?.format?.name === 'guide_evidence_selection') return Response.json({ status: 'completed', output: [
      { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify({ outcome: 'unsupported', topicId: null, factIds: [] }) }] }
    ] });
    const check = body.text?.format?.name === 'guide_grounding_check';
    const input = body.input[1].content[0].text;
    const data = JSON.parse(check ? input : input.slice('Use this JSON data only:\n'.length));
    const selected = [];
    const facts = data.approvedFacts ?? [];
    // Keep the paired demonstrated/projected scaffold qualifications together in
    // this fabricated transport, rather than truncating away the caveat.
    const paired = facts.filter(f => ['fact-scaffold-writer-2015-05', 'fact-scaffold-writer-2015-06'].includes(f.id));
    const ordered = paired.length === 2 ? [...paired, ...facts.filter(f => !paired.includes(f))] : facts;
    for (const fact of ordered) {
      if ([...selected, fact].map(f => f.text).join(' ').length <= 580) selected.push(fact);
    }
    const value = check ? { grounded: true, answersQuestion: true, usedFactIds: data.evidence.map(f => f.id) }
      : { supported: true, topicId: data.topicId, usedFactIds: selected.map(f => f.id),
        answerText: selected.map(f => f.text).join(' ') };
    return new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message', role: 'assistant',
      status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(value) }] }] }));
  };
}
