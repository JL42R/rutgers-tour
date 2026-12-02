import { fakeTechnicalGuideFetch } from './guide-technical-fixtures.js';
import { CALENDAR_FIXTURE_URL } from './guide-assistant-fixtures.js';

// Fabricated selections/text for protocol tests; never a model-quality oracle.
export function fakeAutomaticGuideFetch(calls = [], sources = [], { planFor, verify = true, verifyLocal = true, sourceFetch, changeSearch } = {}) {
  const technical = fakeTechnicalGuideFetch([], [], { verify, changeSearch });
  return async (url, init) => {
    if (url !== 'https://api.openai.com/v1/responses') {
      sources.push(url);
      if (sourceFetch) return sourceFetch(url, init);
      if (url === CALENDAR_FIXTURE_URL) return new Response('<main>Official Rutgers academic calendar. This simulated excerpt refers visitors to the published Rutgers semester calendar.</main>', { headers: { 'Content-Type': 'text/html' } });
      return technical(url, init);
    }
    const body = JSON.parse(init.body); calls.push(body);
    if (body.text?.format?.name === 'guide_grounding_choice' && !verifyLocal) {
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text',
        text: JSON.stringify({ selection: 'neither', rejection: 'unsupported_claim', generatedGrounded: false, generatedComplete: false,
          extractGrounded: false, extractComplete: false, usedFactIds: [] }) }] }] });
    }
    if (body.text?.format?.name === 'guide_grounding_check' && !verifyLocal) {
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed',
        content: [{ type: 'output_text', text: JSON.stringify({ grounded: false, answersQuestion: false, usedFactIds: [] }) }] }] });
    }
    if (body.text?.format?.name === 'guide_question_plan') {
      const data = JSON.parse(body.input[1].content[0].text);
      let plan = planFor?.(data);
      if (!plan) {
        const combined = /^(?:tell me more|explain that|why is that|and why)/i.test(data.question)
          ? data.question + ' ' + (data.previousQuestion ?? '') : data.question;
        const research = /calendar|gaussian|splatting|materials|PLA|PETG|external sources|general technical explanation/i.test(combined);
        const topicId = /folding|machine|Tell me more/i.test(combined) ? 'continuous-sheet-folding' : null;
        const fact = data.catalog.flatMap(t => t.facts).find(f => f.id === 'fact-script-room116-project-3-process');
        plan = research ? { outcome: 'research', topicId: /folding/i.test(combined) ? topicId : null,
          // Automatic research now preserves SELECTED facts, so this simulated
          // planner must select its location evidence instead of relying on the
          // old server substitution of a topic's first two records.
          factIds: /folding/i.test(combined) ? ['fact-folding-room116-location', fact.id] : [], answerText: null,
          researchPolicy: /calendar/i.test(combined) ? 'rutgers-official-v1' : 'engineering-references-v1',
          researchQuestion: /Tell me more/i.test(data.question) ? combined : data.question }
          : topicId ? { outcome: 'matched', topicId, factIds: [fact.id], answerText: fact.text, researchPolicy: null, researchQuestion: null }
            : { outcome: 'unsupported', topicId: null, factIds: [], answerText: null, researchPolicy: null, researchQuestion: null };
      }
      // Tests may choose flat internal decisions; the actual provider wire shape
      // represents absent approved evidence with one null, never a topic label.
      if (!Object.hasOwn(plan, 'decision') && !Object.hasOwn(plan, 'evidence')) {
        const { topicId, factIds, ...decision } = plan;
        plan = { ...decision, evidence: topicId === null && factIds?.length === 0 ? null : { topicId, factIds } };
      }
      if (!Object.hasOwn(plan, 'decision')) {
        const decision = { ...plan };
        if (decision.outcome === 'research' && decision.answerText === null) delete decision.answerText;
        if (decision.outcome === 'matched' && decision.researchPolicy === null && decision.researchQuestion === null) {
          delete decision.researchPolicy; delete decision.researchQuestion;
        }
        if (['clarify', 'unsupported'].includes(decision.outcome) && decision.evidence === null &&
            decision.answerText === null && decision.researchPolicy === null && decision.researchQuestion === null) {
          delete decision.evidence; delete decision.answerText; delete decision.researchPolicy; delete decision.researchQuestion;
        }
        plan = { decision };
      }
      return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(plan) }] }] });
    }
    return technical(url, init);
  };
}
