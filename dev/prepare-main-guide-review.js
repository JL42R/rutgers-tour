import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateGuideKnowledge } from '../src/guide-knowledge-schema.js';

// Read-only Git inspection. Never checkout, merge or modify dialogue files.
const root = new URL('../', import.meta.url);
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trimEnd();
if (git('branch', '--show-current') !== 'codex/ai-live-development') throw new Error('Use the isolated AI branch.');
const commit = git('rev-parse', 'origin/main');
const date = '2026-11-28';
const lifecycle = { status: 'draft', recordVersion: 1, updatedAt: date, approval: null };
const selected = {
  'room116-project-2': ['start', 'tennis_intro', 'tennis_mech', 'tennis_challenge', 'tennis_metrics', 'golf_intro', 'golf_rake', 'golf_drive', 'golf_sensors', 'golf_path', 'ise_metrics'],
  'room116-project-3': ['start', 'background', 'concept', 'process', 'heating', 'alignment', 'measure'],
  'johnny-bambu': ['start', 'printer', 'ams_intro', 'prototype', 'tradeoffs', 'ai'],
  'johnny-stratasys': ['printer', 'fdm', 'material', 'supports', 'tradeoffs'],
  'johnny-ultimaker': ['machine', 'dual', 'materials_main', 'postprocess_time'],
  'johnny-sca': ['machine', 'support', 'workflow', 'metrics'],
  'vishan-ergonomics': ['ergonomics', 'human_factors', 'eye_limits', 'test_improvement']
};
const pack = { schemaVersion: '1.0', knowledgeVersion: 'main-dialogue-2026-11-28-draft1', contentClassification: 'production',
  sources: [], topics: [], facts: [], specialists: [], zones: [] };
const inventory = { preparedAt: date, reference: 'origin/main', commit, status: 'review_required',
  note: 'Exact script evidence only. No AI content approval, exhibit validation or permission is inferred.', dialogues: [] };
for (const path of git('ls-tree', '-r', '--name-only', commit, '--', 'public/dialogue/').split('\n').filter(p => p.endsWith('.json'))) {
  const text = git('show', `${commit}:${path}`); const dialogue = JSON.parse(text);
  const nodes = Object.entries(dialogue.nodes).filter(([, node]) => typeof node.text === 'string');
  const local = JSON.parse(readFileSync(new URL(path, root), 'utf8'));
  inventory.dialogues.push({ path, npcId: dialogue.npc, name: dialogue.name,
    differsFromWorktree: JSON.stringify(dialogue) !== JSON.stringify(local), approvedFactIds: [],
    nodes: nodes.map(([id, node]) => ({ id, textSha256: createHash('sha256').update(node.text).digest('hex'), opening: node.text.slice(0, 145) })) });
  const slug = path.split('/').at(-1).replace('.json', '');
  if (!selected[slug]) continue;
  const topicId = `script-${slug}`; const sourceId = `source-script-${slug}`;
  pack.sources.push({ id: sourceId, title: `${dialogue.name} tour script`, reference: `https://github.com/JL42R/rutgers-tour/blob/${commit}/${path}`,
    location: 'nodes; exact node locations recorded on each fact', ...lifecycle });
  const factIds = [];
  for (const nodeId of selected[slug]) {
    if (!dialogue.nodes[nodeId]?.text) throw new Error(`Missing selected node: ${slug}/${nodeId}`);
    const id = `fact-script-${slug}-${nodeId.replaceAll('_', '-')}`; factIds.push(id);
    pack.facts.push({ id, topicId, content: `The ${dialogue.name} tour script states: ${dialogue.nodes[nodeId].text}`,
      sourceId, sourceLocation: `nodes.${nodeId}.text`, relatedSpecialistIds: [], relatedDestinationZoneIds: [], ...lifecycle });
  }
  pack.topics.push({ id: topicId, label: `${dialogue.name} ${slug.replaceAll('-', ' ')} script`, category: 'tour-script-review',
    factIds, specialistIds: [], destinationZoneIds: [], ...lifecycle });
}
const validation = validateGuideKnowledge(pack);
if (!validation.valid) throw new Error(JSON.stringify(validation.errors));
for (const [path, value] of [['knowledge/main-dialogue.draft.v1.json', pack], ['knowledge/guide-main-integration.review.v1.json', inventory]]) {
  writeFileSync(new URL(path, root), JSON.stringify(value, null, 2) + '\n');
}
console.log(JSON.stringify({ inspectedMain: commit, dialogues: inventory.dialogues.length,
  changedDialogueFiles: inventory.dialogues.filter(d => d.differsFromWorktree).length, newDraftFacts: pack.facts.length, approvedFacts: 0 }));

// Paraphrased, independently inspected public-source proposals. No room mapping.
const supplements = [
  ['public-ise-laboratories', 'Rutgers ISE laboratories', 'https://ise.rutgers.edu/research-laboratories-and-facilities', [
    ['automation-equipment', 'Automation Laboratory', 'Rutgers lists mobile robots, a robotic assembly cell, CNC tools and a sheet-folding machine in its Automation Laboratory.'],
    ['automation-capstones', 'Automation Laboratory', 'The Automation Laboratory page mentions student capstone machines, including tennis-ball collectors. This does not establish a Room 116 exhibit identity.'],
    ['energy-equipment', 'Energy Laboratory', 'The Energy Laboratory supports battery testing, solar and weather measurements, energy storage and energy-system modeling.'],
    ['human-machine-equipment', 'Human-Machine Laboratory', 'The Human-Machine Laboratory includes eye-tracking, ergonomics and EEG equipment, simulation tools and a driving simulator.'],
    ['manufacturing-processing', 'Manufacturing Processing Laboratory', 'The Manufacturing Processing Laboratory provides metalworking and measurement equipment, CNC teaching tools and student-project 3D printers.'],
    ['manufacturing-research', 'Manufacturing Research Laboratory', 'The Manufacturing Research Laboratory includes 3D printing, process sensors and laser-based material-processing equipment.'],
    ['quality-reliability', 'Quality and Reliability Engineering Laboratory', 'The Quality and Reliability Engineering Laboratory supports metrology, quality-control practice, accelerated life testing and failure analysis.']
  ]],
  ['public-max-powers', 'Max Powers staff directory', 'https://soe.rutgers.edu/staff-directory/max-powers', [
    ['max-powers-role', 'Name; job title; Operational Unit', 'Rutgers School of Engineering lists Max Powers as a Lab Facilities Specialist in Industrial and Systems Engineering.']
  ]],
  ['public-elsayed-expertise', 'Elsayed A. Elsayed faculty directory', 'https://ise.rutgers.edu/elsayed-elsayed', [
    ['elsayed-fields', 'Area Of Expertise', 'Rutgers lists Elsayed A. Elsayed expertise in system reliability, accelerated life testing, quality engineering and sheet-folding theory and technology.']
  ]],
  ['public-ezzat-expertise', 'Ahmed Aziz Ezzat faculty directory', 'https://ise.rutgers.edu/ahmed-aziz-ezzat', [
    ['ezzat-fields', 'Area Of Expertise', 'Rutgers lists Ahmed Aziz Ezzat expertise in data science, energy and environmental AI, industrial AI, quality and reliability.']
  ]],
  ['public-engineering-introduction', 'Rutgers Engineering undergraduate academics', 'https://soe.rutgers.edu/academics/undergraduate-engineering-program', [
    ['engineering-ten-majors', 'Innovative Learning Environment; Explore 10', 'The Rutgers Engineering undergraduate page describes ten engineering majors. The count should be checked again for a dated public release.'],
    ['engineering-introduction', 'Innovative Learning Environment; Explore 10', 'Rutgers Engineering introductory coursework helps first-year students explore engineering majors through design, analysis and application.']
  ]]
];
const supplemental = { schemaVersion: '1.0', knowledgeVersion: 'rutgers-supplement-2026-11-28-draft1', contentClassification: 'production', sources: [], topics: [], facts: [], specialists: [], zones: [] };
for (const [topicId, title, reference, rows] of supplements) {
  const sourceId = `source-${topicId}`; const factIds = [];
  supplemental.sources.push({ id: sourceId, title, reference, location: 'Named page sections; exact section recorded on each fact', ...lifecycle });
  for (const [slug, sourceLocation, content] of rows) {
    const id = `fact-public-${slug}`; factIds.push(id);
    supplemental.facts.push({ id, topicId, sourceId, sourceLocation, content,
      relatedSpecialistIds: [], relatedDestinationZoneIds: [], ...lifecycle });
  }
  supplemental.topics.push({ id: topicId, label: title, category: 'rutgers-public-information', factIds, specialistIds: [], destinationZoneIds: [], ...lifecycle });
}
const checked = validateGuideKnowledge(supplemental);
if (!checked.valid) throw new Error(JSON.stringify(checked.errors));
writeFileSync(new URL('knowledge/rutgers-supplement.draft.v1.json', root), JSON.stringify(supplemental, null, 2) + '\n');
console.log(JSON.stringify({ additionalPublicDrafts: supplemental.facts.length, retrievedAt: date, approvedFacts: 0 }));
