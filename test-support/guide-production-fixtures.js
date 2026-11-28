import { fakeAssistantFetch } from './guide-assistant-fixtures.js';

// Offline HTTP only: echoes selected approved evidence, never invents model prose.
export function fakeReleasedGuideFetch(calls = []) {
  const search = fakeAssistantFetch(calls);
  return async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.tools?.[0]?.type === 'web_search') return search(url, init);
    calls.push(body);
    const check = body.text?.format?.name === 'guide_grounding_check';
    const input = body.input[1].content[0].text;
    const data = JSON.parse(check ? input : input.slice('Use this JSON data only:\n'.length));
    const value = check ? { grounded: true, answersQuestion: true, usedFactIds: data.evidence.map(f => f.id) }
      : { supported: true, topicId: data.topicId, usedFactIds: data.allowedFactIds,
        answerText: data.approvedFacts.map(f => f.text).join(' ') };
    return new Response(JSON.stringify({ status: 'completed', output: [{ type: 'message', role: 'assistant',
      status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(value) }] }] }));
  };
}
