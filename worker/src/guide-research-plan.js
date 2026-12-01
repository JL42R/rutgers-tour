import { RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY, researchQuestionPolicy,
  unsafeGuideResearchIntent, technicalDetailQuestion, contextualTechnicalQuestion, explicitResearchQuestion } from '../../src/guide-research-policy.js';

const ANCHOR_TOPICS = /^(?:continuous-sheet-folding|folding-(?:materials-quality|applications|elsayed-connection)|script-johnny-(?:bambu|stratasys|ultimaker|sca)|script-room116-project-2|rutgers-ise-overview|script-vishan-ergonomics)$/;

function approvedAnchor(knowledge, topicId, requestId, schemaVersion) {
  if (knowledge.approved.contentClassification !== 'production' || !ANCHOR_TOPICS.test(topicId ?? '')) return null;
  const topic = knowledge.getTopic(topicId); if (!topic) return null;
  let ids = topic.factIds.slice(0, 2);
  if (topicId.startsWith('folding-') || topicId === 'continuous-sheet-folding') {
    topicId = 'continuous-sheet-folding'; ids = ['fact-folding-room116-location', 'fact-script-room116-project-3-process'];
  }
  if (!ids.every(id => knowledge.getFact(id)?.topicId === topicId)) return null;
  const answerText = knowledge.createEvidenceBoundAnswer(ids);
  if (!answerText || answerText.length > 800) return null;
  const response = { schemaVersion, requestId, outcome: 'answered', answerText,
    factReferences: knowledge.createFactReferences(ids), topicId, specialistNpcId: null,
    destinationZoneId: null, canonicalDirections: null, knowledgeVersion: knowledge.knowledgeVersion, error: null };
  if (schemaVersion !== '1.0') Object.assign(response, { specialistName: null, destinationZoneName: null });
  return response;
}

export function automaticResearchPlan(knowledge, input, decision) {
  const question = input.question;
  const lexical = knowledge.retrieve(question);
  const topicId = decision.topicId;
  // Automatic research keeps the planner's bounded, validated evidence for ALL
  // subjects. Never substitute a topic's arbitrary first two records.
  let anchor = null;
  const ids = decision.factIds;
  let invalidEvidence = !Array.isArray(ids) || (topicId ? !knowledge.getTopic(topicId) || ids.length < 1 || ids.length > 4 ||
    new Set(ids).size !== ids.length || ids.some(id => knowledge.getFact(id)?.topicId !== topicId) : ids.length !== 0);
  if (!invalidEvidence && topicId) {
    const text = knowledge.createEvidenceBoundAnswer(ids);
    if (text && text.length <= 800) anchor = { schemaVersion: input.schemaVersion, requestId: input.requestId,
      outcome: 'answered', answerText: text, factReferences: knowledge.createFactReferences(ids), topicId,
      specialistNpcId: null, destinationZoneId: null, canonicalDirections: null, knowledgeVersion: knowledge.knowledgeVersion,
      error: null, ...(input.schemaVersion !== '1.0' ? { specialistName: null, destinationZoneName: null } : {}) };
    else invalidEvidence = true;
  }
  const actualUnit = /\b(?:room\s*116|this (?:machine|printer|unit)|our (?:machine|printer|unit)|installed)\b/i.test(question);
  const identity = /\b(?:manufacturer|serial|what model|which model|model number|voltage|power rating|build date|operating permission)\b/i.test(question);
  const blocked = invalidEvidence || unsafeGuideResearchIntent(question) || unsafeGuideResearchIntent(decision.researchQuestion) ||
    lexical.outcome === 'conflict' || /evidence_excluded|reviewed_ambiguous_terminology/.test(lexical.reason ?? '') ||
    (actualUnit && (!anchor || identity)) || (/\broom\s*116\b/i.test(question) &&
      !/^(?:continuous-sheet-folding|script-room116-project-2)$/.test(anchor?.topicId ?? ''));
  const policy = researchQuestionPolicy(question) === RUTGERS_RESEARCH_POLICY ? RUTGERS_RESEARCH_POLICY : decision.researchPolicy;
  return { policy, localOutcome: 'unsupported', eligible: !blocked, blocked, preferTechnical: true,
    approvedLocal: policy === TECHNICAL_RESEARCH_POLICY ? anchor : null,
    approvedFacts: anchor ? anchor.factReferences.map(f => ({ id: f.factId, text: knowledge.getFact(f.factId).content })) : [],
    automatic: true, originalQuestion: question, previousQuestion: input.previousQuestion ?? null };
}

export function guideResearchPlan(knowledge, input) {
  const question = typeof input.question === 'string' ? input.question : '', retrieval = knowledge.retrieve(question);
  let localOutcome = retrieval?.outcome;
  const blocked = unsafeGuideResearchIntent(question);
  const rememberedTopic = input.temporaryContext?.topicIds?.at(-1);
  const followUp = Boolean(rememberedTopic && ANCHOR_TOPICS.test(rememberedTopic) && contextualTechnicalQuestion(question) &&
    !/\b(?:gaussian|splatting|cad|additive manufacturing)\b/i.test(question));
  let topic = localOutcome === 'matched' ? retrieval.topicId : followUp ? rememberedTopic : null;
  // This resolves only a confirmed equipment class; never a visitor-supplied brand/model.
  if (!topic && /\bfold(?:ing|ed).{0,20}(?:machine|sheet)|sheet.{0,15}folding/i.test(question) &&
      /\broom\s*116\b/i.test(question)) topic = 'continuous-sheet-folding';
  const anchor = blocked ? null : approvedAnchor(knowledge, topic, input.requestId, input.schemaVersion);
  const explicitPolicy = researchQuestionPolicy(question);
  const policy = explicitPolicy === RUTGERS_RESEARCH_POLICY ? explicitPolicy : followUp ? TECHNICAL_RESEARCH_POLICY : explicitPolicy;
  // Several local printer topics must not block a clearly general material/CAD
  // question. Never use this exception to identify an ambiguous real machine.
  const independentTechnical = policy === TECHNICAL_RESEARCH_POLICY &&
    !/\b(?:room\s*116|this|our|your|that|it)\b/i.test(question) &&
    /\b(?:pla|petg|abs|gaussian splatting|cad|additive manufacturing|filaments?|3d[ -]printing)\b/i.test(question);
  if (independentTechnical && localOutcome === 'ambiguous') localOutcome = 'unsupported';
  const specificIdentity = /\b(?:which|what).{0,30}(?:manufacturer|brand|model|serial|installed|configured|project locations)|\b(?:where|who).{0,30}\broom\s*116\b/i.test(question);
  const unresolved = ['ambiguous', 'conflict', 'invalid'].includes(localOutcome);
  const eligible = !blocked && !unresolved && Boolean(policy) &&
    !(/\broom\s*116\b/i.test(question) && (!anchor || specificIdentity || !/^(?:continuous-sheet-folding|script-room116-project-2)$/.test(anchor.topicId)));
  const technical = policy === TECHNICAL_RESEARCH_POLICY;
  return { policy, localOutcome, blocked, eligible,
    preferTechnical: eligible && technical && (localOutcome === 'unsupported' || followUp || explicitResearchQuestion(question) ||
      (anchor && /\broom\s*116\b/i.test(question) && technicalDetailQuestion(question))),
    approvedLocal: technical && eligible ? anchor : null,
    approvedFacts: anchor ? anchor.factReferences.map(ref => ({ id: ref.factId, text: knowledge.getFact(ref.factId).content })) : [] };
}

export { RUTGERS_RESEARCH_POLICY, TECHNICAL_RESEARCH_POLICY };
