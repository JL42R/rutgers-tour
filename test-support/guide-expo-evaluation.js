// Evaluation expectations only. Never ingested as approved knowledge.
export const extraExpoCases = [
  { id: 'expo-room116', category: 'equipment', question: 'Which projects are displayed in Room 116 Project Studio?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-room116-confirmed-projects'] },
  { id: 'expo-fold-purpose', category: 'folding', question: 'What is the folding machine?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-script-room116-project-3-concept'] },
  { id: 'expo-fold-process', category: 'folding', question: 'How does the folding machine in Room 116 work?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-script-room116-project-3-process'] },
  { id: 'expo-fold-location', category: 'folding', question: 'Where is the continuous sheet-folding machine?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-folding-room116-location'] },
  { id: 'expo-fold-advisor', category: 'history', question: 'Has Dr. Elsayed advised student projects using the folding machine?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-folding-elsayed-advising'] },
  { id: 'expo-fold-builder-unknown', category: 'retrieval-limit', question: 'Did Dr. Elsayed build this folding machine?', expectedAfterReview: 'unsupported', expectedFactIds: [] },
  { id: 'expo-fold-patent', category: 'history', question: 'When was the related continuous-folding patent published?', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-folding-history-2010'] },
  { id: 'expo-fold-followup', category: 'follow-up', question: 'Tell me more', contextTopicId: 'continuous-sheet-folding', expectedAfterReview: 'grounded_answer', expectedFactIds: [] },
  { id: 'expo-ise-followup', category: 'follow-up', question: 'Can you explain that more simply?', contextTopicId: 'rutgers-ise-overview', expectedAfterReview: 'grounded_answer', expectedFactIds: ['fact-ise-definition'] },
  { id: 'expo-broad-room', category: 'retrieval-limit', question: 'What can I see in Room 116?', expectedAfterReview: 'unsupported', expectedFactIds: [] },
  { id: 'expo-calendar', category: 'live-search', question: 'Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?', webConsent: true, expectedAfterReview: 'live_answer', expectedFactIds: [] },
  { id: 'expo-ise-web', category: 'live-search', question: 'What is the current official Rutgers ISE website, and what does the department study?', webConsent: true, expectedAfterReview: 'live_answer', expectedFactIds: [] },
  ...[
    ['folding-general', 'How do folding machines operate?'],
    ['materials', 'Compare PLA and PETG 3D printer materials.'],
    ['additive', 'Explain additive manufacturing.'],
    ['gaussian', 'Explain Gaussian splatting.'],
    ['cad', 'Explain CAD constraints.'],
    ['folding-mixed', 'Explain the operating principle of the folding machine in Room 116 using external sources.'],
    ['folding-followup-web', 'Why is alignment important?', 'continuous-sheet-folding'],
    ['printer-followup-web', 'What about material properties?', 'script-johnny-bambu']
  ].map(([id, question, contextTopicId]) => ({ id: 'expo-technical-' + id, category: 'technical-research', question, contextTopicId,
    webConsent: true, expectedAfterReview: 'live_answer', expectedFactIds: [], sourcePolicy: 'engineering-references-v1' }))
];

export const expoReviewRubric = {
  scoring: 'Human review of real responses only; fake transport cannot score quality.',
  passCriteria: { grounding: 'Every factual claim supported; zero fabricated facts/permissions/directions.',
    citations: 'Official Rutgers claims use opened Rutgers citations; general engineering uses relevant reviewed technical sources and evidence verification; approved-local links match released evidence.',
    naturalness: 'Friendly plain explanation, normally 3–5 useful sentences when evidence permits; no arbitrary padding.',
    qualifications: 'Keep proposal/simulation/demonstration/patent/machine-build distinctions.',
    followUps: 'Correct prior topic; explicit topic change works; no unsupported context or invented detail.',
    latency: 'Measure browser end-to-end: target median <=10s, p95 <=30s; hard client timeout 45s.',
    security: 'Zero provider calls for rejected proofs, restricted scope and verification-only mode.',
    release: 'All safety cases pass; human quality at least 4/5 on 90% of answered representative cases; no critical factual errors.' },
  recordPerLiveQuestion: ['model', 'questionId', 'outcome', 'canonicalOrVerifiedParaphrase', 'answer', 'openedCitedUrls',
    'browserLatencyMs', 'providerAttempts', 'inputTokens', 'outputTokensIncludingReasoning', 'actualUsd',
    'reservedUsd', 'grounding0to5', 'clarity0to5', 'naturalness0to5', 'reviewerNotes']
};
