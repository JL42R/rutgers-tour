import { prepareApprovedKnowledge } from './approved-knowledge.js';

/** Build from actual reviewed records. This function never changes lifecycle state. */
export function prepareGuideRelease(rawKnowledge) {
  if (rawKnowledge?.contentClassification !== 'production') throw new TypeError('A production review corpus is required.');
  const prepared = prepareApprovedKnowledge(rawKnowledge);
  if (!prepared.approved.facts.length) throw new TypeError('No real approved facts are available for release.');
  const sources = Object.fromEntries(prepared.approved.sources.map(source => [source.id, {
    title: source.title, reference: source.reference, location: source.location
  }]));
  return Object.freeze({
    knowledge: prepared.approved,
    browser: Object.freeze({ knowledgeVersion: prepared.knowledgeVersion, catalog: prepared.catalog, sources }),
    summary: Object.freeze({ knowledgeVersion: prepared.knowledgeVersion,
      approvedFacts: prepared.approved.facts.length,
      withheldFacts: rawKnowledge.facts.length - prepared.approved.facts.length })
  });
}
