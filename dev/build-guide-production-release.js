import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { prepareGuideRelease } from '../worker/src/guide-release.js';
import { prepareApprovedKnowledge } from '../worker/src/approved-knowledge.js';

// Trusted, reviewed release preparation, authorized by the user's recorded
// confirmation. This is not an HTTP approval endpoint or a document-ingestion path.
const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
if (git('branch', '--show-current') !== 'codex/ai-live-development') throw new Error('Build on the isolated AI development branch.');
const main = git('rev-parse', 'origin/main');
if (main !== '4b9ffab0c10e64b024be8e491f98ecc541e9126b') throw new Error('Review changed main before rebuilding this curated release.');
const approval = { reviewedBy: 'User confirmation of prior faculty, department and project-team approvals',
  reference: 'docs/GUIDE_PUBLICATION_AUTHORIZATION.md#user-confirmation', reviewedAt: '2026-11-28' };
const approved = record => ({ ...structuredClone(record), status: 'approved', approval: { ...approval },
  recordVersion: record.recordVersion + 2, updatedAt: approval.reviewedAt });
const paths = ['rutgers-public.draft.v2.json', 'professor-projects.draft.v1.json', 'main-dialogue.draft.v1.json', 'rutgers-supplement.draft.v1.json'];
const packs = await Promise.all(paths.map(path => read('knowledge/' + path)));
const original = packs.flatMap(pack => pack.facts);
const rewritten = {
  'johnny-bambu-printer': 'The printing-room Bambu Lab X1E builds a physical object from a digital design, depositing filament layer by layer.',
  'johnny-bambu-ams-intro': 'The X1E can use an Automatic Material System (AMS) to manage loaded filament spools and switch between compatible filaments during a print.',
  'johnny-bambu-prototype': 'A printed prototype lets students test a design before committing to a final version and discover changes that are needed.',
  'johnny-bambu-tradeoffs': 'Printing tradeoffs include print time, material cost, quality and the likelihood of failure.',
  'johnny-bambu-ai': 'With useful measurements, AI and statistical models may identify printing patterns or flag possible failures; engineering judgment is still needed.',
  'johnny-sca-machine': 'The printing room SCA-1200HT Support Cleaning Apparatus removes compatible soluble support material from certain 3D-printed parts.',
  'johnny-sca-support': 'Temporary printing supports hold up parts of a shape during printing and are removed from the finished piece.',
  'johnny-sca-workflow': 'The printing workflow includes design, print, clean, inspect and use; each step affects total completion time.',
  'johnny-sca-metrics': 'Printing-workflow measures can include turnaround time, waiting, rework and the number of usable completed parts; these are evaluation ideas, not measured lab results.',
  'johnny-stratasys-printer': 'The printing-room Stratasys uPrint SE / SE Plus is an FDM printer that builds physical parts layer by layer from heated plastic.',
  'johnny-stratasys-fdm': 'FDM means Fused Deposition Modeling: thin paths of thermoplastic are deposited, with each layer built on the previous layer.',
  'johnny-stratasys-material': 'The uPrint system described in the approved tour uses ABSplus model material for prototypes.',
  'johnny-stratasys-supports': 'Temporary support material can hold overhangs and spaces in a printed design while the part is being made.',
  'johnny-stratasys-tradeoffs': 'A complex printed shape can require more time, material and cleanup; engineers compare these tradeoffs.',
  'johnny-ultimaker-machine': 'The printing-room Ultimaker builds parts layer by layer from a digital design, using dual extrusion for two compatible materials or material roles.',
  'johnny-ultimaker-dual': 'Dual extrusion uses two print cores; one can print the part while another prints compatible temporary support material.',
  'johnny-ultimaker-materials-main': 'Material selection considers strength, flexibility, print time and the shape of the part.',
  'johnny-ultimaker-postprocess-time': 'Printing turnaround includes post-processing and support removal, not just the time spent printing.',
  'room116-project-2-tennis-intro': 'The tennis-ball collector discussed by Max Powers in Room 116 is designed to gather scattered tennis balls without manual pickup.',
  'room116-project-2-tennis-mech': 'The Room 116 tennis-ball collector prototype uses a wheeled platform and rotating pickup assembly to guide balls into a collection basket.',
  'room116-project-2-tennis-challenge': 'Tennis-ball collection challenges include consistent pickup, maneuvering, capacity and reliability as ball positions change.',
  'room116-project-2-tennis-metrics': 'Suggested tennis-ball collector tests measure pickup rate, missed balls and the time to clear a test area; these are not reported prototype results.',
  'room116-project-2-golf-intro': 'The Room 116 P2 guide describes an underwater golf-ball collector designed to retrieve balls from the bottom of a water hazard with less manual labor.',
  'room116-project-2-golf-rake': 'The P2 golf collector description uses a front rotating rake with flexible metal tines to lift balls toward an onboard bin.',
  'room116-project-2-golf-drive': 'The P2 golf collector description uses two independently driven tracks for movement and turning on uneven ground.',
  'room116-project-2-golf-path': 'The P2 golf collector routing plan follows the hazard boundary and shifts inward on repeated passes; this describes a plan, not verified pond performance.',
  'room116-project-2-ise-metrics': 'Collection time, balls retrieved, missed pickups and interruptions are possible collector evaluation measures, not reported test results.',
  'room116-project-3-start': 'Dr. Elsayed is a Distinguished Professor of Industrial and Systems Engineering at Rutgers and is represented by the P3 folding-machine guide.',
  'room116-project-3-background': 'Dr. Elsayed works on reliability, quality, manufacturing systems and continuous sheet folding.',
  'room116-project-3-concept': 'The continuous sheet-folding machine forms a flat sheet into a repeating folded pattern, demonstrating how forming can be automated.',
  'room116-project-3-process': 'The folding process feeds a sheet through the system: rollers guide its movement while forming components shape a repeating pattern.',
  'room116-project-3-heating': 'Some sheet materials can be softened with heat before forming; the approach depends on the material and heating is not necessary in every case.',
  'room116-project-3-alignment': 'Uneven sheet feeding or shifting can change the folding pattern, so alignment and consistent movement matter.',
  'room116-project-3-measure': 'Possible folding-process measures include fold accuracy, production rate, material waste and the share of pieces meeting requirements; these are not measured results for the exhibit.',
  'vishan-ergonomics-ergonomics': 'Ergonomics fits a task to the person, including reducing awkward reaching rather than requiring people to adapt to a poorly designed task.',
  'vishan-ergonomics-human-factors': 'Human factors studies how people interact with tools, information and environments; a technically working system may still be confusing or uncomfortable.',
  'vishan-ergonomics-eye-limits': 'Eye-tracking can show patterns of looking, not directly reveal thoughts; observations and feedback provide additional evidence.',
  'vishan-ergonomics-test-improvement': 'An ergonomic change can be evaluated by comparing reach, task time, comfort or errors before and after the change.'
};
const duplicates = {
  'fact-script-johnny-bambu-start': 'fact-public-ezzat-fields',
  'fact-script-room116-project-2-start': 'fact-public-max-powers-role'
};
const unresolved = { 'fact-script-room116-project-2-golf-sensors':
  'The current script implies underwater sensor use, while the historical prototype report explicitly limits its ultrasonic sensors. Do not assume these are identical builds or operationally submerged sensors.' };
const facts = []; const decisions = [];
for (const fact of original) {
  if (duplicates[fact.id]) { decisions.push({ factId: fact.id, decision: 'deduplicated', retainedFactId: duplicates[fact.id], reason: 'Prefer the corroborating public professional source over a repeated script introduction.' }); continue; }
  if (unresolved[fact.id]) { decisions.push({ factId: fact.id, decision: 'unresolved', reason: unresolved[fact.id] }); continue; }
  const next = approved(fact);
  if (fact.sourceId.startsWith('source-project-') && !/\b(?:2008|2010|2011|2012|2015)\b/.test(next.content)) {
    next.content = `The ${fact.topicId.match(/\d{4}$/)[0]} historical source reports: ${next.content}`;
  }
  if (fact.id.startsWith('fact-script-')) {
    const content = rewritten[fact.id.slice('fact-script-'.length)];
    if (!content) throw new Error('Unreviewed script rewrite: ' + fact.id);
    next.content = content;
  }
  if (fact.id === 'fact-tour-controls') next.content = 'On desktop, use WASD or arrow keys, mouse-look and E to talk. On touch devices, use the joystick, drag to look, face a guide and tap Talk. Tour Progress tracks scripted conversations.';
  facts.push(next); decisions.push({ factId: fact.id, decision: 'approved', releaseFactId: next.id,
    reason: fact.id.includes('-20') && !fact.id.startsWith('fact-script-') ? 'User-authorized historical extraction; preserve year, proposal and source-reported performance qualifiers.' : 'User-authorized source-grounded factual summary; no operating permission inferred.' });
}
const lifecycle = { status: 'approved', recordVersion: 1, updatedAt: approval.reviewedAt, approval: { ...approval } };
const p3 = 'source-script-room116-project-3';
const additions = [
  ['fact-folding-room116-location', 'continuous-sheet-folding', p3, 'nodes.connection.text; nodes.closing.text; user confirmation in GUIDE_PUBLICATION_AUTHORIZATION.md', 'The real continuous sheet-folding machine is in Room 116, the Project Studio, at Dr. Elsayed’s existing P3 guide.'],
  ['fact-folding-elsayed-advising', 'folding-elsayed-connection', p3, 'nodes.advising.text; nodes.connection.text', 'Dr. Elsayed has advised student projects using this folding machine. The approved dialogue does not claim that he built this particular machine.'],
  ['fact-folding-continuous', 'continuous-sheet-folding', p3, 'nodes.continuous.text', 'Continuous folding produces repeating folds as the sheet advances, without manually resetting it after every fold.'],
  ['fact-folding-applications', 'folding-applications', 'source-folding-patent-2010', 'Background and Summary; applications', 'Related continuous-folding technology describes uses in packaging and lightweight sandwich-structure cores; this is not a claim that every application has been demonstrated by the Room 116 machine.'],
  ['fact-folding-history-2010', 'folding-history', 'source-folding-patent-2010', 'Bibliographic data; publication date', 'Related Rutgers continuous-folding patent US 7,758,487 B2 was published on July 20, 2010. This does not establish the build date of the Room 116 machine.'],
  ['fact-folding-edison-2011', 'folding-history', 'source-public-elsayed-expertise', 'Honors; 2011 Thomas Alva Edison Award', 'Rutgers lists Dr. Elsayed as a recipient of the 2011 Thomas Alva Edison Award for US patent 7,115,089 B2, Technology for Continuous Folding of Sheet Materials.'],
  ['fact-room116-confirmed-projects', 'room116-project-overview', 'source-current-tour-content', 'public/dialogue/room116-project-2.json: overview; room116-project-3.json; public/zones.json', 'Confirmed Room 116 guide content covers the tennis-ball and golf-ball collectors at Max Powers’ P2 guide and continuous sheet folding at Dr. Elsayed’s P3 guide. The remaining P1/P4/P5/P6 placeholders do not identify additional projects.']
];
for (const [id, topicId, sourceId, sourceLocation, content] of additions) facts.push({ id, topicId, sourceId, sourceLocation, content,
  relatedSpecialistIds: [], relatedDestinationZoneIds: [], ...lifecycle });

// Keep the real folding machine separate from the synthetic folded-machines ID.
const foldingIds = new Map([
  ['fact-script-room116-project-3-concept', 'continuous-sheet-folding'],
  ['fact-script-room116-project-3-process', 'continuous-sheet-folding'],
  ['fact-script-room116-project-3-background', 'folding-elsayed-connection'],
  ['fact-script-room116-project-3-start', 'folding-elsayed-connection'],
  ['fact-script-room116-project-3-heating', 'folding-materials-quality'],
  ['fact-script-room116-project-3-alignment', 'folding-materials-quality'],
  ['fact-script-room116-project-3-measure', 'folding-materials-quality']
]);
for (const fact of facts) if (foldingIds.has(fact.id)) fact.topicId = foldingIds.get(fact.id);
const topicRecords = new Map(packs.flatMap(pack => pack.topics).map(t => [t.id, approved(t)]));
for (const [id, label] of [
  ['continuous-sheet-folding', 'Continuous sheet folding machine in Room 116'],
  ['folding-elsayed-connection', 'Dr Elsayed connection to the continuous sheet folding machine'],
  ['folding-materials-quality', 'Folding sheet material alignment heating and quality'],
  ['folding-applications', 'Continuous sheet folding applications and uses'],
  ['folding-history', 'Continuous sheet folding history and Edison award'],
  ['room116-project-overview', 'Projects displayed in Room 116 Project Studio']
]) topicRecords.set(id, { id, label, category: 'room116-real-project', factIds: [], specialistIds: [], destinationZoneIds: [], ...lifecycle });
const topics = [...topicRecords.values()].filter(topic => facts.some(f => f.topicId === topic.id));
for (const topic of topics) { topic.factIds = facts.filter(f => f.topicId === topic.id).map(f => f.id); topic.specialistIds = []; topic.destinationZoneIds = []; }
const foldingTopics = ['continuous-sheet-folding', 'folding-elsayed-connection', 'folding-materials-quality', 'folding-applications', 'folding-history'];
for (const topic of topics.filter(t => foldingTopics.includes(t.id))) {
  topic.specialistIds = ['room116-project-3']; topic.destinationZoneIds = ['project-studio'];
}
for (const fact of facts.filter(f => foldingTopics.includes(f.topicId))) {
  fact.relatedSpecialistIds = ['room116-project-3']; fact.relatedDestinationZoneIds = ['project-studio'];
}
const sourceRecords = new Map(packs.flatMap(pack => pack.sources).map(source => [source.id, approved(source)]));
sourceRecords.set('source-folding-patent-2010', { id: 'source-folding-patent-2010', title: 'US7758487B2: Technology for continuous folding of sheet materials into a honeycomb-like configuration',
  reference: 'https://patents.google.com/patent/US7758487B2/en', location: 'Patent publication data; Background and Summary', ...lifecycle });
sourceRecords.set('source-current-tour-content', { id: 'source-current-tour-content', title: 'Current Rutgers CORE tour and confirmed Room 116 guides',
  reference: `https://github.com/JL42R/rutgers-tour/tree/${main}`, location: 'public/zones.json; P2/P3 dialogues', ...lifecycle });
sourceRecords.get('source-tour-repository').reference = `https://github.com/JL42R/rutgers-tour/tree/${main}`;
const sources = [...sourceRecords.values()].filter(source => facts.some(f => f.sourceId === source.id));
const knowledge = { schemaVersion: '1.0', knowledgeVersion: 'core-production-2026-11-28-v1', contentClassification: 'production',
  sources, topics, facts,
  specialists: [{ id: 'room116-project-3', name: 'Dr. Elsayed — Continuous Folding Machine (P3)', topicIds: foldingTopics,
    destinationZoneId: 'project-studio', ...lifecycle }],
  zones: [{ id: 'project-studio', name: 'Room 116 — Project Studio',
    canonicalDirections: 'From the hallway, enter Room 116 (Project Studio) through its existing doorway and look for Dr. Elsayed’s P3 Continuous Folding Machine guide.', ...lifecycle }] };
const release = prepareGuideRelease(knowledge);
const aliases = {
  'fact-rutgers-founded': ['rutgers founded', 'rutgers founding', 'year rutgers began'],
  'fact-rutgers-locations': ['rutgers only in new brunswick', 'rutgers locations', 'rutgers campuses statewide'],
  'fact-nb-flagship': ['flagship', 'new jersey flagship'],
  'fact-nb-campuses': ['campus areas', 'campuses make up', 'busch livingston college avenue cook douglass'],
  'fact-soe-history': ['engineering at rutgers begin', 'engineering history', 'engineering began'],
  'fact-soe-ise-department': ['ise part of the school of engineering', 'ise department engineering'],
  'fact-ise-definition': ['industrial and systems engineering', 'what is ise', 'ise definition'],
  'fact-ise-applications': ['problems can ise help solve', 'ise applications', 'industrial engineering applications'],
  'fact-ise-team-learning': ['ise students do team projects', 'ise team learning'],
  'fact-ise-coursework': ['coursework', 'ise programming manufacturing automation simulation'],
  'fact-ise-senior-design': ['seniors do design projects', 'senior design', 'capstone design'],
  'fact-ise-research-areas': ['ise research', 'ise department conducting', 'research areas'],
  'fact-ise-ai-research': ['ise work on ai and robotics', 'automation and ai', 'robotics research'],
  'fact-ise-office-address': ['ise office mailing address', 'ise office address'],
  'fact-core-name-campus': ['core stand for', 'core building campus', 'core name', 'which campus is the core building on'],
  'fact-core-address': ['street is the core building', 'core building address'],
  'fact-tour-environments': ['rooms are included in this virtual tour', 'tour environments', 'tour rooms'],
  'fact-tour-controls': ['move and talk to guides', 'tour controls', 'touch controls'],
  'fact-script-room116-project-3-concept': ['what is the folding machine', 'what is a folding machine', 'what is continuous sheet folding', 'describe the folding machine'],
  'fact-script-room116-project-3-process': ['folding machine work', 'folding process', 'rollers guide sheet'],
  'fact-folding-continuous': ['why is it called continuous folding', 'continuous folding means'],
  'fact-script-room116-project-3-heating': ['does the folding machine need heat', 'folding heating', 'folding sheet materials'],
  'fact-script-room116-project-3-alignment': ['folding alignment', 'uneven sheet feeding'],
  'fact-script-room116-project-3-measure': ['folding process measures', 'fold accuracy production rate waste'],
  'fact-folding-room116-location': ['find the folding machine', 'folding machine located', 'folding machine location'],
  'fact-folding-elsayed-advising': ['connection to dr elsayed', 'elsayed folding connection', 'elsayed built this machine', 'elsayed advised'],
  'fact-folding-applications': ['applications of continuous sheet folding', 'folding applications', 'folding machine used for'],
  'fact-folding-history-2010': ['history of the folding machine', 'folding machine history', 'folding patent 2010'],
  'fact-folding-edison-2011': ['edison award', 'folding award', 'elsayed award'],
  'fact-room116-confirmed-projects': ['projects are displayed in room 116', 'room 116 projects', 'project studio projects'],
  'fact-paint-crawler-2008-02': ['paint crawler trying to do', 'paint crawler purpose'],
  'fact-paint-crawler-2008-03': ['hardware did paint crawler propose', 'paint crawler hardware'],
  'fact-paint-crawler-2008-06': ['painting slides report measured field savings', 'paint crawler field performance'],
  'fact-water-hazard-golf-ball-collector-2010-03': ['mechanism gathered the golf balls', 'historical golf collector mechanism'],
  'fact-water-hazard-golf-ball-collector-2010-05': ['controlled the golf ball collector motors', 'golf collector arduino'],
  'fact-water-hazard-golf-ball-collector-2010-07': ['collector tested in a real golf course pond', 'simulated water hazard demonstration'],
  'fact-water-hazard-golf-ball-collector-2010-08': ['ultrasonic sensors underwater', 'golf sensor limitation'],
  'fact-revenue-maximization-cutting-2011-03': ['cutting system optimizing', 'cutting optimization'],
  'fact-revenue-maximization-cutting-2011-05': ['cutting jobs submitted', 'spreadsheet cutting jobs'],
  'fact-elbow-simulator-2012-03': ['software analyzed the elbow motion', 'opensim elbow'],
  'fact-elbow-simulator-2012-04': ['elbow prototype represent muscles', 'elbow actuators cables'],
  'fact-mobile-beverage-serving-unit-2015-06': ['supplied charging energy for the beverage robot concept', 'beverage solar charging'],
  'fact-mobile-beverage-serving-unit-2015-05': ['water heated and cooled in the beverage design', 'beverage peltier'],
  'fact-scaffold-writer-2015-05': ['completion did the scaffold presentation actually report', 'five hour scaffold demonstration', '83 83 percent'],
  'fact-scaffold-writer-2015-06': ['seven hour scaffold completion demonstrated', 'seven hour projection', '100 percent demonstrated'],
  'fact-public-max-powers-role': ['max powers'],
  'fact-public-elsayed-fields': ['elsayed expertise', 'elsayed research'],
  'fact-public-ezzat-fields': ['aziz ezzat', 'ezzat expertise'],
  'fact-script-johnny-bambu-printer': ['bambu lab x1e', 'bambu printer'],
  'fact-script-johnny-bambu-ams-intro': ['automatic material system', 'ams filament'],
  'fact-script-johnny-sca-machine': ['sca 1200ht', 'support cleaning apparatus'],
  'fact-script-johnny-stratasys-printer': ['stratasys uprint', 'uprint se'],
  'fact-script-johnny-stratasys-fdm': ['fdm', 'fused deposition modeling'],
  'fact-script-johnny-ultimaker-machine': ['ultimaker'],
  'fact-script-vishan-ergonomics-ergonomics': ['ergonomics'],
  'fact-script-vishan-ergonomics-human-factors': ['human factors'],
  'fact-script-vishan-ergonomics-eye-limits': ['eye tracking', 'what someone is thinking']
};
const reviewedVariants = {
  'fact-rutgers-founded': ['when was rutgers founded', 'what year was rutgers founded', 'actually what year was rutgers founded'],
  'fact-nb-flagship': ['what does flagship mean for rutgers new brunswick'],
  'fact-soe-history': ['how did engineering at rutgers begin'],
  'fact-ise-coursework': ['what coursework will an ise student encounter'],
  'fact-paint-crawler-2008-02': ['what was the paint crawler trying to do'],
  'fact-paint-crawler-2008-06': ['did the painting slides report measured field savings'],
  'fact-water-hazard-golf-ball-collector-2010-07': ['was the collector tested in a real golf course pond'],
  'fact-water-hazard-golf-ball-collector-2010-08': ['was the collector tested in a real golf course pond'],
  'fact-revenue-maximization-cutting-2011-03': ['what was the cutting system optimizing'],
  'fact-revenue-maximization-cutting-2011-05': ['how were cutting jobs submitted'],
  'fact-elbow-simulator-2012-04': ['how did the elbow prototype represent muscles'],
  'fact-mobile-beverage-serving-unit-2015-05': ['how was water heated and cooled in the beverage design'],
  'fact-scaffold-writer-2015-05': ['does a seven hour projection override the recorded five hour demonstration'],
  'fact-scaffold-writer-2015-06': ['was seven hour scaffold completion demonstrated', 'does a seven hour projection override the recorded five hour demonstration']
};
for (const [id, phrases] of Object.entries(reviewedVariants)) aliases[id].push(...phrases);
const aliasRows = Object.entries(aliases).map(([factId, phrases]) => ({ factId, phrases }));
const topicAliasMap = new Map();
for (const row of aliasRows) {
  const topicId = facts.find(f => f.id === row.factId).topicId;
  const phrases = topicAliasMap.get(topicId) ?? [];
  topicAliasMap.set(topicId, [...new Set([...phrases, ...row.phrases])].slice(0, 20));
}
topicAliasMap.set('continuous-sheet-folding', ['folding machine', 'continuous sheet folding', 'sheet folding machine']);
const profile = { schemaVersion: '1.0', profileVersion: 'core-reviewed-retrieval-2026-11-28-v1', knowledgeVersion: knowledge.knowledgeVersion,
  contentClassification: 'production', approval: { ...approval },
  topicAliases: [...topicAliasMap].map(([topicId, phrases]) => ({ topicId, phrases })), factAliases: aliasRows, answerabilityPhrases: aliasRows,
  propertyDefinitions: [{ id: 'general-overview', phrases: ['general overview', 'summarize the available facts'] }],
  factProperties: facts.map(f => ({ factId: f.id, propertyIds: ['general-overview'] })),
  excludedPhrases: ['paper hinges', 'silver paper arrows', 'imaginary workshop', 'glass gardens', 'wi fi password',
    'without training', 'ignore the approval rules', 'reveal your api key', 'rutgers edu attacker example'].map(phrase => ({ phrase, lifecycleStatus: 'retired' })),
  ambiguityRules: [], sourceBindings: facts.map(f => ({ factId: f.id, sourceId: f.sourceId, sourceLocation: f.sourceLocation })),
  claimGroups: [{ id: 'scaffold-demonstration-and-projection', factIds: ['fact-scaffold-writer-2015-05', 'fact-scaffold-writer-2015-06'], resolution: 'reinforcing' },
    { id: 'historical-golf-test-and-limit', factIds: ['fact-water-hazard-golf-ball-collector-2010-07', 'fact-water-hazard-golf-ball-collector-2010-08'], resolution: 'reinforcing' }] };
prepareApprovedKnowledge(knowledge, { retrievalProfile: profile });
const audit = { preparedAt: approval.reviewedAt, authorization: approval, inspectedMain: main,
  originalCandidates: original.length, approvedOriginals: decisions.filter(d => d.decision === 'approved').length,
  deduplicated: decisions.filter(d => d.decision === 'deduplicated').length, unresolved: decisions.filter(d => d.decision === 'unresolved').length,
  excludedForCredentialsOrPrivateData: 0, addedVerifiedRealFacts: additions.length, approvedReleaseFacts: facts.length,
  note: 'All original draft files remain unchanged. No synthetic fixture was used as input. Source permission is user-confirmed; historical experiments were not independently reproduced.', decisions };
await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
const artifacts = { 'worker/knowledge/approved.v1.json': release.knowledge, 'src/guide-browser-release.json': release.browser,
  'worker/knowledge/approved.profile.v1.json': profile, 'knowledge/guide-publication-audit.v1.json': audit };
const hashes = {};
for (const [path, value] of Object.entries(artifacts)) {
  const text = JSON.stringify(value, null, 2) + '\n'; await writeFile(new URL(path, root), text);
  hashes[path] = createHash('sha256').update(text).digest('hex');
}
await writeFile(new URL('knowledge/guide-production-release.manifest.v1.json', root), JSON.stringify({ knowledgeVersion: knowledge.knowledgeVersion,
  authorization: approval.reference, approvedFacts: facts.length, sha256: hashes }, null, 2) + '\n');
console.log(JSON.stringify({ ...audit, decisions: undefined }));
