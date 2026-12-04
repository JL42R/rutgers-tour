import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Dialogue } from '../src/dialogue.js';
import { createHostedHallwayQuestionProvider } from '../src/guide-hallway-hosted.js';
import { HOSTED_GUIDE_CONFIG } from '../src/guide-hosted-config.js';
import { GUIDE_RESEARCH_DISCLOSURE } from '../src/guide-research-authorization.js';
import { createOfflineHallwayQuestionProvider } from '../src/guide-hallway-offline.js';
import vm from 'node:vm';
import { createHallwayLocalQuestionProvider, GUIDE_LIVE_DISCLOSURE } from '../src/guide-hallway-local.js';
import { createGuideRuntime } from '../worker/src/guide-runtime.js';
import { fakeReleasedGuideFetch } from '../test-support/guide-production-fixtures.js';
import releasedKnowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import retrievalProfile from '../worker/knowledge/approved.profile.v1.json' with { type: 'json' };
import browserRelease from '../src/guide-browser-release.json' with { type: 'json' };
import { fixtureBrowserRelease } from '../test-support/guide-assistant-fixtures.js';
import { NPCManager } from '../src/npc.js';
import { InteractionTracker, TOUR_PROGRESS_STORAGE_KEY } from '../src/interaction-tracker.js';
import { RoomNavigation, RoomRoute } from '../src/room-navigation.js';
import { TourCompletion, TOUR_COMPLETION_ACK_KEY } from '../src/tour-completion.js';
import { npcGuidance } from '../src/npc-guidance.js';
import { room116NpcApproaches } from '../test-support/room116-npc-approaches.js';
import { installRoom116NPCEditor } from '../src/room116-npc-editor.js';
import { createRoom116Boundary, isRoom116PositionAllowed, resolveRoom116Movement } from '../src/room116-boundary.js';

const hallway = JSON.parse(readFileSync(new URL('../public/dialogue/hallway-guide.json', import.meta.url)));
const tourConfig = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
const guide = { id: 'hallway-guide', name: hallway.name, dialogueFile: '/hallway.json' };
const ordinary = { id: 'ordinary-guide', name: 'Ordinary', dialogueFile: '/ordinary.json' };
const ordinaryScript = { name: 'Ordinary', nodes: {
  start: { text: 'Scripted choice', choices: [{ label: 'Ask Johnny', action: 'ask-ai' }, { label: 'Finish', next: 'done' }] },
  done: { text: 'Scripted ending' }
} };
const tick = () => new Promise(resolve => setImmediate(resolve));
const lookAt = (point, position) => {
  const dx = position[0] - point.x, dz = position[2] - point.z;
  return [Math.atan2(-dx, -dz), Math.atan2(position[1] - (point.y ?? 1.65), Math.hypot(dx, dz))];
};

test('tour completion waits for the last dialogue, handles natural and explicit endings, and resets', async t => {
  const { dialogue, doc, storage } = setup(t);
  const config = { zones: [{ id: 'room', npcs: [{ id: 'one' }, { id: 'two' }, { id: 'future', availability: 'coming-soon' }] }] };
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  const dialog = doc.createElement('dialog'), button = doc.createElement('button'); dialog.open = false;
  doc.body.appendChild(dialog); dialog.appendChild(button);
  const controls = { enabled: true, keys: new Set(), unlock() {} }; const roomNavigation = { isOpen: false };
  const screen = new TourCompletion({ tracker, controls, dialogue, roomNavigation, dialog, button, storage: window.localStorage });
  dialogue.onComplete = id => tracker.complete(id); tracker.onReset = () => { dialogue.completedNpcIds.clear(); screen.reset(); };
  const npc = { id: 'one', dialogueFile: '/completion-test' };
  dialogue.cache.set(npc.dialogueFile, { nodes: { start: { text: 'Hello', choices: [{ label: 'Finish', next: 'done' }, { label: 'Keep exploring', next: 'bye' }] },
    done: { text: 'Finished', completion: true }, bye: { text: 'Goodbye', completion: true } } });
  await dialogue.start(npc); dialogue.choicesEl.children[0].click(); screen.update(); assert.equal(dialog.open, false);
  dialogue.choicesEl.firstElementChild.click(); screen.update(); assert.equal(dialog.open, false); assert.equal(tracker.completedNpcIds.size, 1);
  const second = { ...npc, id: 'two' }; await dialogue.start(second); dialogue.choicesEl.children[1].click();
  screen.update(); assert.equal(dialog.open, false); dialogue.choicesEl.firstElementChild.click();
  assert.equal(dialogue.isOpen, false); assert.equal(tracker.isComplete, true); screen.update(); assert.equal(dialog.open, true);
  assert.equal(controls.enabled, false); button.click(); assert.equal(controls.enabled, true); assert.equal(storage.get(TOUR_COMPLETION_ACK_KEY), '1');
  screen.update(); assert.equal(dialog.open, false); tracker.reset(); assert.equal(storage.has(TOUR_COMPLETION_ACK_KEY), false);
  assert.equal(tracker.isComplete, false);
});

test('printing-room exit choices record progress once; premature closure does not', async t => {
  const { dialogue, doc, storage } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const printing = config.zones.find(zone => zone.id === 'printing-room');
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  const reported = [];
  dialogue.onComplete = id => { reported.push(id); tracker.complete(id); };
  tracker.onReset = () => dialogue.completedNpcIds.clear();
  for (const npc of printing.npcs) {
    const script = JSON.parse(readFileSync(new URL('../public/' + npc.dialogueFile.slice(2), import.meta.url)));
    dialogue.cache.set(npc.dialogueFile, script);
    const exit = npc.id === 'johnny-stratasys' ? 'early_exit' : 'bye';
    await dialogue.start(npc);
    assert.equal(tracker.completedNpcIds.has(npc.id), false);
    dialogue.close();
    assert.equal(tracker.completedNpcIds.has(npc.id), false);
    await dialogue.start(npc);
    doc.emitKey({ key: 'Escape', code: 'Escape' });
    assert.equal(tracker.completedNpcIds.has(npc.id), false);
    await dialogue.start(npc);
    const choiceIndex = script.nodes.start.choices.findIndex(choice => choice.next === exit);
    assert.notEqual(choiceIndex, -1);
    dialogue.choicesEl.children[choiceIndex].click();
    assert.equal(dialogue.currentNodeId, exit);
    dialogue.choicesEl.firstElementChild.click();
    assert.equal(tracker.completedNpcIds.has(npc.id), true);
    await dialogue.start(npc);
    dialogue.choicesEl.children[choiceIndex].click();
    dialogue.choicesEl.firstElementChild.click();
    assert.equal(reported.filter(id => id === npc.id).length, 1);
  }
  const restored = new InteractionTracker(); restored.setConfig(config);
  assert.deepEqual([...restored.completedNpcIds], printing.npcs.map(npc => npc.id));
  tracker.reset();
  assert.equal(storage.has(TOUR_PROGRESS_STORAGE_KEY), false);
  assert.equal(dialogue.completedNpcIds.size, 0);
  const first = printing.npcs[0];
  await dialogue.start(first);
  const exitIndex = dialogue.data.nodes.start.choices.findIndex(choice => choice.next === 'bye');
  dialogue.choicesEl.children[exitIndex].click();
  dialogue.choicesEl.firstElementChild.click();
  assert.equal(tracker.completedNpcIds.has(first.id), true);
  assert.equal(reported.filter(id => id === first.id).length, 2);
});

test('Ergonomics dialogue supports independent exploration and completion', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(zone => zone.id === 'printing-room').npcs.find(npc => npc.id === 'vishan-ergonomics');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/vishan-ergonomics.json', import.meta.url)));
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(npc.name, 'Vishan Budhan');
  assert.equal(npc.trackerLabel, 'Ergonomics & Human Factors');
  assert.equal(script.npc, 'vishan_ergonomics');
  assert.equal(script.name, npc.name);
  assert.equal(script.nodes.bye.completion, true);
  assert.equal(script.nodes.finish.completion, true);
  const seen = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    const node = script.nodes[id];
    assert(node, `missing node ${id}`);
    seen.add(id);
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) queue.push(choice.next);
  }
  assert.equal(seen.size, Object.keys(script.nodes).length);
  assert(seen.has('finish'));
  await dialogue.start(npc);
  assert.equal(dialogue.currentNodeId, 'start');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc);
  dialogue.showNode('finish');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('UltiMaker dialogue supports independent exploration and completion', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(zone => zone.id === 'printing-room').npcs.find(npc => npc.id === 'johnny-ultimaker');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/johnny-ultimaker.json', import.meta.url)));
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(npc.name, 'Hamza Eskombaji');
  assert.equal(npc.trackerLabel, 'UltiMaker S-Series');
  assert.equal(script.npc, 'johnny_ultimaker');
  assert.equal(script.name, npc.name);
  assert.equal(Object.keys(script.nodes).length, 25);
  assert.equal(script.nodes.bye.completion, true);
  assert.equal(script.nodes.finish.completion, true);
  const seen = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    const node = script.nodes[id];
    assert(node, `missing node ${id}`);
    seen.add(id);
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) queue.push(choice.next);
  }
  assert.equal(seen.size, Object.keys(script.nodes).length);
  assert(seen.has('finish'));
  await dialogue.start(npc);
  assert.equal(dialogue.currentNodeId, 'start');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc);
  dialogue.showNode('finish');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('SCA dialogue supports independent exploration and completion', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(zone => zone.id === 'printing-room').npcs.find(npc => npc.id === 'johnny-sca');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/johnny-sca.json', import.meta.url)));
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(script.npc, 'johnny_sca');
  assert.equal(script.name, 'Rhea Sridhar');
  assert.equal(script.nodes.bye.completion, true);
  assert.equal(script.nodes.closing.completion, true);
  const seen = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    const node = script.nodes[id];
    assert(node, `missing node ${id}`);
    seen.add(id);
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) queue.push(choice.next);
  }
  assert.equal(seen.size, Object.keys(script.nodes).length);
  assert(seen.has('closing'));
  await dialogue.start(npc);
  assert.equal(dialogue.currentNodeId, 'start');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc);
  dialogue.showNode('closing');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('Stratasys dialogue supports independent exploration and completion', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(zone => zone.id === 'printing-room').npcs.find(npc => npc.id === 'johnny-stratasys');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/johnny-stratasys.json', import.meta.url)));
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(script.npc, 'johnny_stratasys');
  assert.equal(script.name, 'Johnny Lago');
  assert.equal(Object.keys(script.nodes).length, 26);
  assert.deepEqual(script.nodes.start.choices.find(choice => choice.label === 'Nice to meet you!'),
    { label: 'Nice to meet you!', next: 'intro_rfr' });
  assert.equal(script.nodes.early_exit.completion, true);
  assert.equal(script.nodes.finish.completion, true);
  const seen = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    const node = script.nodes[id];
    assert(node, `missing node ${id}`);
    seen.add(id);
    assert.doesNotMatch(node.text, /station\s+(?:\d+|one|two|three|four|five)/i);
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'early_exit'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) queue.push(choice.next);
  }
  assert.equal(seen.size, Object.keys(script.nodes).length);
  assert(seen.has('finish'));
  await dialogue.start(npc);
  assert.equal(dialogue.currentNodeId, 'start');
  dialogue.choicesEl.firstElementChild.click(); assert.equal(dialogue.currentNodeId, 'intro_rfr');
  dialogue.choicesEl.firstElementChild.click(); assert.equal(dialogue.currentNodeId, 'rfr');
  dialogue.choicesEl.children[0].click(); assert.equal(dialogue.currentNodeId, 'rfr_roles');
  dialogue.choicesEl.children[1].click(); assert.equal(dialogue.currentNodeId, 'rfr_join');
  dialogue.choicesEl.children[0].click(); assert.equal(dialogue.currentNodeId, 'rfr_encourage');
  dialogue.choicesEl.children[0].click(); assert.equal(dialogue.currentNodeId, 'printer');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('early_exit');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc);
  dialogue.showNode('finish');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('Bambu dialogue is independently accessible and its endings complete it', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(zone => zone.id === 'printing-room').npcs.find(npc => npc.id === 'johnny-bambu');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/johnny-bambu.json', import.meta.url)));
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(script.npc, 'johnny_bambu');
  assert.equal(script.name, 'Dr. Ahmed Aziz Ezzat');
  assert.equal(script.nodes.bye.completion, true);
  assert.equal(script.nodes.finish.completion, true);
  const seen = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    const node = script.nodes[id];
    assert(node, `missing node ${id}`);
    seen.add(id);
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) queue.push(choice.next);
  }
  assert.equal(seen.size, Object.keys(script.nodes).length);
  assert(seen.has('finish'));
  await dialogue.start(npc);
  assert.equal(dialogue.currentNodeId, 'start');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc);
  dialogue.showNode('finish');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('Room 116 display order preserves stable identities, saved progress, and guidance', t => {
  const { storage } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npcs = config.zones.find(z => z.id === 'project-studio').npcs;
  const expected = [
    ['room116-project-2', 'Max Powers', 'max.jpg'],
    ['room116-project-3', 'Dr. Elsayed', 'Elsayed.jpg'],
    ['room116-project-4', 'Dr. Hoang Pham', 'pham.jpg'],
    ['room116-project-1', 'Dr. Zhimin Xi', 'zhimin.jpg'],
    ['room116-project-5', 'Yulin Li', 'yulin.jpeg'],
    ['room116-project-6', 'Dr. Tuğrul Özel', 'ozel.jpg'],
  ];
  assert.equal(new Set(npcs.map(n => n.id)).size, 6);
  npcs.forEach((npc, index) => {
    const [id, name, image] = expected[index];
    assert.equal(npc.id, id); assert.equal(npc.name, name); assert.equal(npc.markerLabel, `P${index + 1}`);
    assert.equal(npc.dialogueFile, `./dialogue/${id}.json`);
    assert.equal(npc.portrait, `./portraits/room116/${image}`); assert.equal(npc.markerImage, npc.portrait);
    const script = JSON.parse(readFileSync(new URL('../public/' + npc.dialogueFile.slice(2), import.meta.url)));
    assert.equal(script.npc, id); assert.equal(script.name, name);
  });
  storage.set(TOUR_PROGRESS_STORAGE_KEY, JSON.stringify(['room116-project-1', 'room116-project-3']));
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  assert.deepEqual([...tracker.completedNpcIds].sort(), ['room116-project-1', 'room116-project-3']);
  const room = tracker.zones.find(z => z.id === 'project-studio');
  assert.deepEqual(room.npcs.map(n => n.id), expected.map(([id]) => id));
  for (const [id] of expected.filter(([id]) => !tracker.completedNpcIds.has(id))) {
    assert.equal(tracker.getNextUnfinishedNpcInZone('project-studio').npcId, id);
    assert.equal(tracker.complete(id), true); assert.equal(tracker.complete(id), false);
  }
  assert.equal(tracker.getNextUnfinishedNpcInZone('project-studio'), null);
  tracker.reset(); assert.equal(tracker.getNextUnfinishedNpcInZone('project-studio').npcId, expected[0][0]);
});

test('Dr. Xi Spot dialogue has a complete reachable graph and both endings award completion', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(z => z.id === 'project-studio').npcs.find(n => n.id === 'room116-project-1');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-1.json', import.meta.url)));
  assert.equal(npc.id, 'room116-project-1'); assert.equal(npc.name, 'Dr. Zhimin Xi');
  assert.equal(npc.promptName, 'Dr. Xi'); assert.equal(npc.trackerLabel, 'Boston Dynamics Spot');
  assert.equal(script.npc, npc.id); assert.equal(script.name, npc.name);
  assert.equal(Object.keys(script.nodes).length, 19);
  const visited = new Set(), queue = ['start'];
  while (queue.length) {
    const id = queue.shift(); if (visited.has(id)) continue;
    assert.ok(script.nodes[id], id); visited.add(id);
    for (const choice of script.nodes[id].choices ?? []) { assert.ok(script.nodes[choice.next], choice.next); queue.push(choice.next); }
  }
  assert.equal(visited.size, 19);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (['bye', 'end'].includes(id)) { assert.equal(node.completion, true); continue; }
    assert.equal(node.choices.length, 3); assert.equal(node.choices[2].next, 'bye');
    assert.equal(node.choices[2].label, "Thanks, Professor. I'll keep exploring.");
  }
  const completed = []; dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  await dialogue.start(npc); doc.emitKey({ key: 'Escape', code: 'Escape' }); assert.deepEqual(completed, []);
  await dialogue.start(npc); dialogue.showNode('bye'); dialogue.choicesEl.firstElementChild.click(); assert.deepEqual(completed, [npc.id]);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc); dialogue.showNode('end'); dialogue.choicesEl.firstElementChild.click(); assert.deepEqual(completed, [npc.id]);
});

test('Dr. Pham driving simulator dialogue is reachable and both exits complete P3', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(z => z.id === 'project-studio').npcs.find(n => n.id === 'room116-project-4');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-4.json', import.meta.url)));
  assert.equal(npc.name, 'Dr. Hoang Pham'); assert.equal(npc.promptName, 'Dr. Pham');
  assert.equal(npc.trackerLabel, 'Driving Simulation Platform'); assert.equal(script.npc, npc.id); assert.equal(script.name, npc.name);
  assert.equal(Object.keys(script.nodes).length, 24);
  const seen = new Set(), queue = ['start'];
  while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; assert.ok(script.nodes[id], id); seen.add(id);
    for (const choice of script.nodes[id].choices ?? []) { assert.ok(script.nodes[choice.next], choice.next); queue.push(choice.next); } }
  assert.equal(seen.size, 24);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (['bye', 'end'].includes(id)) { assert.equal(node.completion, true); continue; }
    assert.equal(node.choices.length, 3); assert.equal(node.choices[2].next, 'bye');
    assert.equal(node.choices[2].label, "Thanks, Professor. I'll keep exploring.");
  }
  const tracker = new InteractionTracker(); tracker.setConfig(config); const completed = [];
  dialogue.onComplete = id => { completed.push(id); tracker.complete(id); }; dialogue.cache.set(npc.dialogueFile, script);
  await dialogue.start(npc); doc.emitKey({ key: 'Escape', code: 'Escape' }); assert.deepEqual(completed, []);
  await dialogue.start(npc); dialogue.choicesEl.children[2].click(); dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]); assert.equal(tracker.completedNpcIds.has(npc.id), true);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc); dialogue.showNode('end'); dialogue.choicesEl.firstElementChild.click(); assert.deepEqual(completed, [npc.id]);
});

test('Yulin MEshape dialogue is reachable and both exits complete P5', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(z => z.id === 'project-studio').npcs.find(n => n.id === 'room116-project-5');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-5.json', import.meta.url)));
  assert.equal(npc.name, 'Yulin Li'); assert.equal(npc.promptName, 'Yulin Li');
  assert.equal(npc.trackerLabel, 'MEshape 3D Scanner'); assert.equal(script.npc, npc.id); assert.equal(script.name, npc.name);
  assert.equal(Object.keys(script.nodes).length, 26);
  const seen = new Set(), queue = ['start'];
  while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; assert.ok(script.nodes[id], id); seen.add(id);
    for (const choice of script.nodes[id].choices ?? []) { assert.ok(script.nodes[choice.next], choice.next); queue.push(choice.next); } }
  assert.equal(seen.size, 26);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (['bye', 'end'].includes(id)) { assert.equal(node.completion, true); continue; }
    assert.equal(node.choices.length, 3); assert.equal(node.choices[2].next, 'bye');
    assert.equal(node.choices[2].label, "Thanks, Yulin! I'll keep exploring.");
  }
  const tracker = new InteractionTracker(); tracker.setConfig(config); const completed = [];
  dialogue.onComplete = id => { completed.push(id); tracker.complete(id); }; dialogue.cache.set(npc.dialogueFile, script);
  await dialogue.start(npc); doc.emitKey({ key: 'Escape', code: 'Escape' }); assert.deepEqual(completed, []);
  await dialogue.start(npc); dialogue.choicesEl.children[2].click(); dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]); assert.equal(tracker.completedNpcIds.has(npc.id), true);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc); dialogue.showNode('end'); dialogue.choicesEl.firstElementChild.click(); assert.deepEqual(completed, [npc.id]);
});

test('all Room 116 dialogue nodes and choices are reachable with completing endings', () => {
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  for (const npc of config.zones.find(z => z.id === 'project-studio').npcs) {
    const script = JSON.parse(readFileSync(new URL('../public/' + npc.dialogueFile.slice(2), import.meta.url)));
    assert.equal(script.npc, npc.id); const seen = new Set(), queue = ['start'];
    while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; assert.ok(script.nodes[id], `${npc.id}: ${id}`); seen.add(id);
      const node = script.nodes[id]; if (node.next) queue.push(node.next);
      for (const choice of node.choices ?? []) if (choice.next) queue.push(choice.next); }
    assert.equal(seen.size, Object.keys(script.nodes).length, npc.id);
    if (npc.id !== 'room116-project-6') assert.equal(script.nodes.end.completion, true, npc.id);
    assert.equal(script.nodes.bye.completion, true, npc.id);
  }
});

test('Dr. Özel collaborative robotics graph and completion routes are valid', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const npc = config.zones.find(z => z.id === 'project-studio').npcs.find(n => n.id === 'room116-project-6');
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-6.json', import.meta.url)));
  assert.equal(npc.name, 'Dr. Tuğrul Özel'); assert.equal(npc.promptName, 'Dr. Özel');
  assert.equal(npc.trackerLabel, 'Dr. Tuğrul Özel'); assert.equal(npc.dialogueFile, './dialogue/room116-project-6.json');
  assert.equal(script.npc, npc.id); assert.equal(script.name, npc.name);
  assert.equal(Object.keys(script.nodes).length, 28);
  const reachable = (start, target) => {
    const seen = new Set(), queue = [start];
    while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; seen.add(id);
      for (const choice of script.nodes[id].choices ?? []) { assert.ok(script.nodes[choice.next], `${id} -> ${choice.next}`); queue.push(choice.next); }
    }
    return target ? seen.has(target) : seen;
  };
  assert.equal(reachable('start').size, 28);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (id === 'bye') { assert.equal(node.completion, true); continue; }
    assert.ok(node.choices.some(choice => choice.next === 'bye' && /keep exploring/i.test(choice.label)), id);
    assert.ok(node.choices.filter(choice => choice.next !== 'bye').length >= 2, id);
    assert.ok(reachable(id, 'main'), `${id} cannot return to main discussion`);
  }
  const tracker = new InteractionTracker(); tracker.setConfig(config); const completed = [];
  dialogue.onComplete = id => { completed.push(id); tracker.complete(id); }; dialogue.cache.set(npc.dialogueFile, script);
  await dialogue.start(npc); doc.emitKey({ key: 'Escape', code: 'Escape' }); assert.deepEqual(completed, []);
  await dialogue.start(npc); dialogue.choicesEl.children[2].click(); dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]); assert.equal(tracker.completedNpcIds.has(npc.id), true);
  dialogue.completedNpcIds.clear(); completed.length = 0;
  await dialogue.start(npc); dialogue.showNode('encourage'); dialogue.choicesEl.children[2].click();
  assert.deepEqual(completed, []); dialogue.choicesEl.firstElementChild.click(); assert.deepEqual(completed, [npc.id]);
  assert.equal(tracker.complete(npc.id), false);
});

test('Project 2 collector branches and completion preserve early exits', async t => {
  const { dialogue, doc } = setup(t);
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-2.json', import.meta.url)));
  const npc = { id: 'room116-project-2', dialogueFile: '/p2.json' };
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(script.npc, npc.id);
  assert.equal(script.name, 'Max Powers');
  assert.equal(script.nodes.end.completion, true);
  assert.equal(script.nodes.bye.completion, true);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) assert(script.nodes[choice.next], `${id}: missing ${choice.next}`);
  }
  const reachable = start => {
    const seen = new Set(), queue = [start];
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      for (const choice of script.nodes[id].choices ?? []) queue.push(choice.next);
    }
    return seen;
  };
  assert.equal(reachable('start').size, Object.keys(script.nodes).length);
  for (const start of ['tennis_intro', 'golf_intro']) assert(reachable(start).has('end'));
  await dialogue.start(npc);
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  await dialogue.start(npc);
  dialogue.showNode('end');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('Project 3 graph supports completion through exits and final ending', async t => {
  const { dialogue, doc } = setup(t);
  const script = JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-3.json', import.meta.url)));
  const npc = { id: 'room116-project-3', dialogueFile: '/p3.json' };
  const completed = [];
  dialogue.onComplete = id => completed.push(id);
  dialogue.cache.set(npc.dialogueFile, script);
  assert.equal(script.npc, npc.id);
  assert.equal(script.name, 'Dr. Elsayed');
  assert.equal(script.nodes.end.completion, true);
  assert.equal(script.nodes.bye.completion, true);
  for (const [id, node] of Object.entries(script.nodes)) {
    if (node.choices?.length) assert(node.choices.some(choice => choice.next === 'bye'), `${id} needs an exit`);
    for (const choice of node.choices ?? []) assert(script.nodes[choice.next], `${id}: missing ${choice.next}`);
  }
  await dialogue.start(npc);
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, []);
  await dialogue.start(npc);
  dialogue.showNode('bye');
  assert.match(dialogue.choicesEl.firstElementChild.textContent, /Close/);
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
  await dialogue.start(npc);
  dialogue.showNode('end');
  assert.match(dialogue.choicesEl.firstElementChild.textContent, /Close/);
  dialogue.showNode('bye');
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.deepEqual(completed, [npc.id]);
  await dialogue.start(npc);
  dialogue.showNode('end');
  dialogue.choicesEl.firstElementChild.click();
  assert.deepEqual(completed, [npc.id]);
});

test('Room 116 projects share terminal completion, ordered guidance, persistence and reset', async t => {
  const { dialogue, doc, storage } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const studio = config.zones.find(z => z.id === 'project-studio');
  const boundary = createRoom116Boundary(studio);
  const approaches = room116NpcApproaches(studio);
  assert.equal(approaches.size, 6);
  assert.equal(studio.npcs.length, 6);
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  const reported = [];
  dialogue.onComplete = id => { reported.push(id); tracker.complete(id); };
  tracker.onReset = () => dialogue.completedNpcIds.clear();
  const manager = new NPCManager(new THREE.Scene(), dialogue, {
    getGuidance: () => npcGuidance(tracker.getNextUnfinishedNpcInZone(studio.id), studio),
  });
  manager.setNPCs(studio.npcs, studio.id);
  assert.equal(manager.group.children.length, 6);
  assert.equal(manager.group.parent, manager.scene);
  const expectedText = "Hi! I'll be showing you one of the student projects in Room 116. More information about this project is coming soon!";
  for (const [i, npc] of studio.npcs.filter(npc => npc.position).entries()) {
    assert.equal(npc.id, ['room116-project-2', 'room116-project-3', 'room116-project-4', 'room116-project-1', 'room116-project-5', 'room116-project-6'][i]);
    assert.equal(npc.markerLabel, `P${i + 1}`);
    assert.equal(npc.availability, undefined);
    assert.equal(npc.portrait, npc.markerImage);
    assert.match(npc.portrait, /^\.\/portraits\/room116\//);
    const { point, distance } = approaches.get(npc.id);
    assert(isRoom116PositionAllowed(point, boundary));
    assert(distance < npc.radius, npc.id + ' must be reachable within its strict radius');
    const script = JSON.parse(readFileSync(new URL('../public/' + npc.dialogueFile.slice(2), import.meta.url)));
    dialogue.cache.set(npc.dialogueFile, script);
    manager.update(point, ...lookAt(point, npc.position));
    const sprite = manager.npcs[i].sprite;
    assert.equal(sprite.parent, manager.group);
    assert.equal(sprite.material.map.colorSpace, THREE.SRGBColorSpace);
    assert.equal(sprite.material.depthTest, true);
    assert.equal(sprite.material.depthWrite, true);
    assert.equal(sprite.material.alphaTest, 0);
    assert.equal(manager.directionEl.hidden, true);
    doc.emitKey({ code: 'KeyE' }); await tick();
    assert.equal(dialogue.activeNpcId, npc.id);
    assert.equal(dialogue.textEl.textContent, [ 'room116-project-1', 'room116-project-2', 'room116-project-3', 'room116-project-4', 'room116-project-5', 'room116-project-6' ].includes(npc.id) ? script.nodes.start.text : expectedText);
    assert.equal(dialogue.isOpen, true);
    if ([ 'room116-project-1', 'room116-project-2', 'room116-project-3', 'room116-project-4', 'room116-project-5', 'room116-project-6' ].includes(npc.id)) dialogue.showNode(npc.id === 'room116-project-6' ? 'bye' : 'end');
    if (i % 2 && !script.nodes.start.completionOnClose) doc.emitKey({ key: 'Escape', code: 'Escape' });
    else dialogue.choicesEl.firstElementChild.click();
    assert.equal(dialogue.isOpen, false);
    assert.equal(dialogue.completedNpcIds.has(npc.id), true);
    assert.equal(tracker.complete(npc.id), false);
    assert.equal(npcGuidance({ zoneId: studio.id, npcId: npc.id }, studio).id, npc.id);
    await dialogue.start(npc); dialogue.close(); // Replay cannot report or count twice.
    assert.equal(reported.length, i + 1);
    assert.equal(tracker.completedNpcIds.size, i + 1);
    assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id)?.npcId, studio.npcs[i + 1]?.id);
  }
  assert.equal(tracker.npcIds.size, 12);
  assert.equal(tracker.completedNpcIds.size, 6);
  assert.equal(tracker.completionMessageEl.hidden, true);
  const section = tracker.zonesEl.children[2];
  assert.match(section.children[0].textContent, /6\/6/);
  assert.equal(section.children[1].children.length, 6);
  for (const item of section.children[1].children) {
    assert.equal(item.children[2].textContent, 'Completed');
    assert.equal(item.children[0].textContent, '✓');
  }
  manager.update({ x: 100, z: 100 });
  assert.equal(manager.directionEl.hidden, true);
  const restored = new InteractionTracker(); restored.setConfig(config);
  assert.equal(restored.completedNpcIds.size, 6);
  assert.equal(restored.getNextUnfinishedNpcInZone(studio.id), null);
  assert.equal(restored.getNextUnfinishedNpcInZone('printing-room').npcId, 'johnny-bambu');
  assert.equal(restored.getNextUnfinishedNpcInZone('hallway').npcId, 'hallway-guide');
  for (const id of tracker.npcIds) tracker.complete(id);
  assert.equal(tracker.completedNpcIds.size, 12);
  assert.equal(tracker.completionMessageEl.hidden, false);
  tracker.reset();
  assert.equal(storage.has(TOUR_PROGRESS_STORAGE_KEY), false);
  assert.equal(dialogue.completedNpcIds.size, 0);
  assert.equal(tracker.completedNpcIds.size, 0);
  assert.equal(tracker.compactCountEl.textContent, '0/12');
  assert.match(tracker.zonesEl.children[2].children[0].textContent, /0\/6/);
  for (const item of tracker.zonesEl.children[2].children[1].children) {
    assert.equal(item.children[2].textContent, 'Remaining');
  }
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id).npcId, studio.npcs[0].id);
  await dialogue.start(studio.npcs[0]);
  assert.equal(tracker.completedNpcIds.size, 0); // Reaching the terminal alone is insufficient.
  dialogue.showNode('bye'); dialogue.choicesEl.firstElementChild.click();
  assert.equal(tracker.completedNpcIds.size, 1);

});

test('Room 116 out-of-order completion survives room changes and refresh; early Escape earns no credit', async t => {
  const { dialogue, doc, storage } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const studio = config.zones.find(z => z.id === 'project-studio');
  let tracker = new InteractionTracker(); tracker.setConfig(config);
  dialogue.onComplete = id => tracker.complete(id);
  assert.equal(tracker.compactCountEl.textContent, '0/12');
  assert.match(tracker.zonesEl.children[2].children[0].textContent, /0\/6/);
  const third = studio.npcs[2];
  dialogue.cache.set(third.dialogueFile, JSON.parse(readFileSync(new URL('../public/' + third.dialogueFile.slice(2), import.meta.url))));
  await dialogue.start(third);
  assert.equal(tracker.completedNpcIds.size, 0);
  dialogue.showNode('end');
  dialogue.choicesEl.firstElementChild.click();
  assert.match(tracker.zonesEl.children[2].children[0].textContent, /1\/6/);
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id).npcId, studio.npcs[0].id);
  const manager = new NPCManager(new THREE.Scene(), dialogue, {
    getGuidance: () => npcGuidance(tracker.getNextUnfinishedNpcInZone(manager.zoneId), config.zones.find(z => z.id === manager.zoneId)),
  });
  const distant = { x: 100, z: 100 };
  manager.setNPCs(studio.npcs, studio.id); manager.update(distant);
  assert.equal(manager.directionTargetId, studio.npcs[0].id);
  const hallwayZone = config.zones.find(z => z.id === 'hallway');
  t.mock.method(THREE.TextureLoader.prototype, 'load', (url, loaded) => loaded(new THREE.Texture()));
  manager.setNPCs(hallwayZone.npcs, hallwayZone.id); manager.update(distant);
  assert.equal(manager.directionEl.hidden, true);
  manager.setNPCs(studio.npcs, studio.id); manager.update(distant);
  assert.equal(manager.directionTargetId, studio.npcs[0].id);
  assert(tracker.completedNpcIds.has(third.id));
  tracker = new InteractionTracker(); tracker.setConfig(config);
  assert.deepEqual([...tracker.completedNpcIds], [third.id]);
  assert.deepEqual(JSON.parse(storage.get(TOUR_PROGRESS_STORAGE_KEY)), [third.id]);
  manager.update(distant); assert.equal(manager.directionTargetId, studio.npcs[0].id);
  // Use the shipped one-node script to verify immediate dismissal earns no credit.
  const first = studio.npcs[0];
  dialogue.cache.set(first.dialogueFile, JSON.parse(readFileSync(new URL('../public/' + first.dialogueFile.slice(2), import.meta.url))));
  await dialogue.start(first);
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.equal(tracker.completedNpcIds.has(first.id), false);
  assert.equal(tracker.completedNpcIds.size, 1);
});

test('all Room 116 NPCs require an explicit ending or exit, including with universal AI', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const studio = config.zones.find(zone => zone.id === 'project-studio');
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  const reports = []; dialogue.onComplete = id => { reports.push(id); tracker.complete(id); };
  tracker.onReset = () => dialogue.completedNpcIds.clear();
  const shared = { ...provider(), offerFromStart: true, questionButtonLabel: 'Ask the CORE Guide' };
  dialogue.registerTourQuestionProvider(shared, config.zones);
  for (const [index, npc] of studio.npcs.entries()) {
    const script = JSON.parse(readFileSync(new URL('../public/' + npc.dialogueFile.slice(2), import.meta.url)));
    dialogue.cache.set(npc.dialogueFile, script);
    await dialogue.start(npc);
    doc.emitKey({ key: 'Escape', code: 'Escape' });
    assert.equal(tracker.completedNpcIds.has(npc.id), false, npc.id);
    await dialogue.start(npc);
    const ai = dialogue.choicesEl.children.find(button => button.textContent.includes('Ask the CORE Guide'));
    assert.ok(ai, npc.id); ai.click();
    doc.emitKey({ key: 'Escape', code: 'Escape' });
    assert.equal(dialogue.aiMode, false); dialogue.close();
    assert.equal(tracker.completedNpcIds.has(npc.id), false, npc.id);
    await dialogue.start(npc);
    if (script.nodes.bye) {
      const exit = dialogue.choicesEl.children.find(button => /keep exploring/i.test(button.textContent));
      assert.ok(exit, npc.id); exit.click();
      dialogue.choicesEl.children.find(button => /Close/.test(button.textContent)).click();
    } else {
      dialogue.choicesEl.children.find(button => /Close/.test(button.textContent)).click();
    }
    assert.equal(tracker.completedNpcIds.has(npc.id), true, npc.id);
    assert.equal(tracker.completedNpcIds.size, index + 1);
    assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id)?.npcId, studio.npcs[index + 1]?.id);
    await dialogue.start(npc); dialogue.close();
    assert.equal(reports.length, index + 1);
  }
  const restored = new InteractionTracker(); restored.setConfig(config);
  assert.equal(restored.completedNpcIds.size, 6);
  tracker.reset(); assert.equal(dialogue.completedNpcIds.size, 0);
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id).npcId, studio.npcs[0].id);
});

test('coming-soon NPCs remain unavailable to tracker completion', async t => {
  const { dialogue } = setup(t);
  const config = { zones: [{ id: 'project-studio', npcs: [{ id: 'future', availability: 'coming-soon' }] }] };
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  const npc = { ...config.zones[0].npcs[0], dialogueFile: '/future.json' };
  dialogue.cache.set(npc.dialogueFile, { nodes: { start: { text: 'Coming soon', completion: false, completionOnClose: true } } });
  dialogue.onComplete = id => tracker.complete(id);
  await dialogue.start(npc); dialogue.choicesEl.firstElementChild.click();
  assert.equal(tracker.npcIds.has(npc.id), false); assert.equal(tracker.completedNpcIds.has(npc.id), false);
  assert.equal(tracker.getNextUnfinishedNpcInZone('project-studio'), null);
});

test('Project 6 stays unplaced until measured and shares completion, persistence, reset and final guidance', async t => {
  const { dialogue, storage } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const studio = config.zones.find(z => z.id === 'project-studio');
  const sixth = studio.npcs[5];
  assert.equal(sixth.id, 'room116-project-6');
  sixth.position = null; // Explicit unplaced fixture; production P6 now has a saved position.
  const tracker = new InteractionTracker(); tracker.setConfig(config);
  dialogue.onComplete = id => tracker.complete(id);
  tracker.onReset = () => dialogue.completedNpcIds.clear();
  const manager = new NPCManager(new THREE.Scene(), dialogue, {
    getGuidance: () => npcGuidance(tracker.getNextUnfinishedNpcInZone(studio.id), studio),
  });
  manager.setNPCs(studio.npcs, studio.id);
  assert.equal(manager.npcs.some(npc => npc.data.id === sixth.id), false);
  for (const npc of studio.npcs.slice(0, 5)) tracker.complete(npc.id);
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id).npcId, sixth.id);
  manager.update({ x: 0, z: 0 }); assert.equal(manager.directionEl.hidden, true);
  // Synthetic test fixture only, never a proposed equipment coordinate.
  sixth.position = [0, 1.65, -5];
  manager.setNPCs(studio.npcs, studio.id);
  manager.update({ x: 0, z: 0 });
  assert.equal(manager.directionTargetId, sixth.id);
  assert.equal(manager.directionEl.hidden, false);
  dialogue.cache.set(sixth.dialogueFile, JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-6.json', import.meta.url))));
  await dialogue.start(sixth);
  assert.equal(tracker.completedNpcIds.has(sixth.id), false);
  dialogue.showNode('bye'); dialogue.choicesEl.firstElementChild.click();
  assert.equal(tracker.complete(sixth.id), false);
  assert.match(tracker.zonesEl.children[2].children[0].textContent, /6\/6/);
  assert.equal(tracker.zonesEl.children[2].children[1].children[5].children[2].textContent, 'Completed');
  manager.update({ x: 0, z: 0 }); assert.equal(manager.directionEl.hidden, true);
  const restored = new InteractionTracker(); restored.setConfig(config);
  assert(restored.completedNpcIds.has(sixth.id));
  assert.equal(restored.completedNpcIds.size, 6);
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id), null);
  tracker.resetButton.click();
  assert.equal(storage.has(TOUR_PROGRESS_STORAGE_KEY), false);
  assert.equal(dialogue.completedNpcIds.size, 0);
  assert.match(tracker.zonesEl.children[2].children[0].textContent, /0\/6/);
  assert.equal(tracker.getNextUnfinishedNpcInZone(studio.id).npcId, studio.npcs[0].id);
});

test('live Room 116 editor places actual P6, nudges P1, exports originals and preserves dialogue/zone state', async t => {
  const { dialogue, doc } = setup(t);
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const studio = config.zones.find(z => z.id === 'project-studio');
  const originals = structuredClone(studio.npcs);
  const camera = { position: { x: 5, y: 1.65, z: 19 } };
  const controls = { enabled: true, yaw: Math.PI / 2, keys: new Set(['KeyW']), unlock() { this.unlocked = true; } };
  const zones = { current: studio };
  const manager = new NPCManager(new THREE.Scene(), dialogue);
  manager.setNPCs(studio.npcs, studio.id);
  const editor = installRoom116NPCEditor({ camera, controls, zones, dialogue, npcs: manager });
  const panel = doc.body.children.find(el => el.tagName === 'DIALOG');
  const select = panel.querySelectorAll('select')[0];
  const click = text => panel.querySelectorAll('button').find(el => el.textContent === text).click();
  editor.update(); doc.emitKey({ code: 'KeyO' });
  assert(panel.open); assert.equal(controls.enabled, false); assert.equal(controls.keys.size, 0);
  assert.equal(controls.unlocked, true);
  assert.equal(select.children.length, 6);
  assert.deepEqual(select.children.map(option => option.value), studio.npcs.map(npc => npc.id));
  assert.deepEqual(select.children.map(option => option.textContent), studio.npcs.map(npc => `${npc.markerLabel} - ${npc.trackerLabel ?? npc.name}`));
  const firstSprite = manager.npcs[0].sprite;
  click('Place 1 m Ahead'); click('Higher'); click('Right');
  assert.equal(manager.npcs[0].sprite, firstSprite);
  assert.deepEqual(studio.npcs[0].position, [4, 1.75, 18.9]);
  assert.deepEqual(firstSprite.position.toArray(), studio.npcs[0].position);
  assert.equal(manager.npcs[0].baseY, 1.75);
  select.value = 'room116-project-6'; select.emit('change');
  click('Place Here'); click('Lower');
  assert.deepEqual(studio.npcs[5].position, [5, 1.5499999999999998, 19]);
  assert(manager.npcs.some(npc => npc.data.id === select.value));
  click('Save Positions');
  const saved = JSON.parse(panel.querySelectorAll('textarea')[0].value);
  assert.equal(saved.npcs.length, 6);
  assert.deepEqual(saved.npcs[5].originalPosition, originals[5].position);
  assert.deepEqual(saved.npcs[0].originalPosition, originals[0].position);
  assert.deepEqual(saved.npcs[5].position, studio.npcs[5].position);
  click('Walk / Close (Esc)');
  assert.equal(controls.enabled, true);
  assert.equal(panel.open, false);
  zones.current = config.zones.find(z => z.id === 'hallway'); editor.update();
  doc.emitKey({ code: 'KeyO' }); assert.equal(panel.open, false);
  zones.current = studio; manager.setNPCs(studio.npcs, studio.id); editor.update();
  assert.deepEqual(manager.npcs[5].sprite.position.toArray(), saved.npcs[5].position);
  dialogue.cache.set(studio.npcs[5].dialogueFile, JSON.parse(readFileSync(new URL('../public/dialogue/room116-project-6.json', import.meta.url))));
  manager.update({ x: 5, z: 19 }, ...lookAt({ x: 5, z: 19 }, studio.npcs[5].position));
  doc.emitKey({ code: 'KeyE' }); await tick();
  assert.equal(dialogue.activeNpcId, 'room116-project-6'); dialogue.close();
  doc.emitKey({ code: 'KeyO' }); click('Restore Selected');
  assert.deepEqual(studio.npcs[5].position, originals[5].position);
  assert.equal(manager.npcs.length, 6);
  click('Restore All'); assert.deepEqual(studio.npcs, originals);
  editor.dispose(); assert.equal(controls.enabled, true);
});

function setup(t) {
  t.mock.method(THREE.TextureLoader.prototype, 'load', (url, loaded) => loaded(new THREE.Texture()));
  const previous = { document: globalThis.document, window: globalThis.window,
    HTMLElement: globalThis.HTMLElement, fetch: globalThis.fetch };
  let doc;
  class Element {
    constructor(tag) {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null;
      this.style = {}; this.attributes = new Map(); this.handlers = new Map();
      this.hidden = false; this.disabled = false; this.value = ''; this._text = '';
      const classes = new Set();
      this.classList = { add: x => classes.add(x), remove: x => classes.delete(x),
        contains: x => classes.has(x), toggle(x, force) {
          const selected = force ?? !classes.has(x); if (selected) classes.add(x); else classes.delete(x);
          return selected;
        } };
    }
    get parentElement() { return this.parentNode; }
    get isConnected() { return this === doc.documentElement || Boolean(this.parentNode?.isConnected); }
    get firstElementChild() { return this.children[0] ?? null; }
    set textContent(value) { this._text = String(value ?? ''); this.replaceChildren(); }
    get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
    set innerHTML(value) { assert.equal(value, '', 'Only clearing existing static containers may use innerHTML'); this._text = ''; this.replaceChildren(); }
    get innerHTML() { return ''; }
    appendChild(child) {
      if (child.parentNode) child.parentNode.children.splice(child.parentNode.children.indexOf(child), 1);
      child.parentNode = this; this.children.push(child); return child;
    }
    append(...children) { children.forEach(c => this.appendChild(c)); }
    replaceChildren(...children) {
      this.children.forEach(c => { c.parentNode = null; }); this.children = [];
      children.forEach(c => this.appendChild(c));
    }
    contains(child) { return child === this || this.children.some(c => c.contains(child)); }
    setAttribute(k, v) { this.attributes.set(k, String(v)); }
    getAttribute(k) { return this.attributes.get(k) ?? null; }
    hasAttribute(k) { return this.attributes.has(k); }
    matches(selector) {
      if (selector === ':disabled') return this.disabled;
      return selector.split(',').some(part => {
        const s = part.trim();
        if (s.startsWith('[tabindex')) return this.hasAttribute('tabindex') && this.getAttribute('tabindex') !== '-1';
        if (s === '[href]') return this.hasAttribute('href');
        if (s.endsWith('[href]')) return this.tagName === s.split('[')[0].toUpperCase() && this.hasAttribute('href');
        return this.tagName === s.toUpperCase();
      });
    }
    querySelectorAll(selector) {
      return this.children.flatMap(c => [...(c.matches(selector) ? [c] : []), ...c.querySelectorAll(selector)]);
    }
    addEventListener(type, fn) { if (!this.handlers.has(type)) this.handlers.set(type, []); this.handlers.get(type).push(fn); }
    emit(type, values = {}) { const event = { type, preventDefault() { this.prevented = true; }, ...values };
      for (const fn of this.handlers.get(type) ?? []) fn(event); return event; }
    click() { if (!this.disabled) this.emit('click'); }
    showModal() { this.open = true; }
    close() { this.open = false; this.emit('close'); }
    remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
    focus() { if (!this.disabled && this.isConnected) doc.activeElement = this; }
    getClientRects() { return this.hidden || !this.isConnected ? [] : [{}]; }
    setCustomValidity(text) { this.validationMessage = text; }
    reportValidity() { this.reported = true; }
    getContext() { return { beginPath() {}, arc() {}, fill() {}, stroke() {}, fillText() {} }; }
  }
  doc = { handlers: new Map(), createElement: tag => new Element(tag) };
  doc.documentElement = new Element('html'); doc.documentElement.lang = 'en';
  doc.body = new Element('body'); doc.documentElement.appendChild(doc.body);
  doc.getElementById = id => {
    const find = el => el.id === id ? el : el.children.map(find).find(Boolean);
    return find(doc.documentElement) ?? null;
  };
  doc.addEventListener = (type, fn) => {
    if (!doc.handlers.has(type)) doc.handlers.set(type, []); doc.handlers.get(type).push(fn);
  };
  doc.removeEventListener = (type, fn) => doc.handlers.set(type, (doc.handlers.get(type) ?? []).filter(handler => handler !== fn));
  doc.emitKey = values => {
    const event = { preventDefault() { this.prevented = true; }, ...values };
    for (const fn of doc.handlers.get('keydown') ?? []) fn(event);
    return event;
  };
  function add(id, tag = 'div', parent = doc.body) {
    const el = doc.createElement(tag); el.id = id; parent.appendChild(el); return el;
  }
  const app = add('app'); app.setAttribute('tabindex', '0');
  const el = add('dialogue');
  for (const id of ['dlg-name', 'dlg-text', 'dlg-choices', 'dlg-portrait', 'dlg-narration-state', 'dlg-guide-context']) add(id, 'div', el);
  add('dlg-narration', 'button', el);
  add('dlg-touch-close', 'button', el).hidden = true;
  for (const id of ['interact-prompt', 'interact-prompt-name', 'guide-direction', 'guide-direction-arrow', 'guide-direction-name',
    'guide-direction-distance', 'tour-progress', 'tour-progress-toggle-icon', 'tour-progress-compact-count',
    'tour-progress-announcement', 'tour-progress-body', 'tour-progress-summary', 'tour-progress-zones', 'tour-progress-complete']) add(id);
  for (const id of ['tour-progress-toggle', 'tour-progress-reset']) add(id, 'button');
  add('tour-progress-bar', 'div', add('progress-wrapper'));
  const storage = new Map(), spoken = [], speech = { cancels: 0, cancel() { this.cancels++; }, speak(u) { spoken.push(u.text); } };
  globalThis.document = doc; globalThis.HTMLElement = Element;
  globalThis.window = { getComputedStyle: el => ({ display: el.style.display ?? 'block', visibility: 'visible' }),
    speechSynthesis: speech, SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) } };
  globalThis.fetch = () => { throw new Error('Tests preload script data; no HTTP expected'); };
  t.after(() => Object.assign(globalThis, previous));
  const dialogue = new Dialogue();
  dialogue.cache.set(guide.dialogueFile, hallway); dialogue.cache.set(ordinary.dialogueFile, ordinaryScript);
  app.focus();
  return { dialogue, doc, app, storage, spoken, speech };
}

function provider(ask = async () => ({ stale: false, response: 'Canonical fictional answer.' })) {
  const value = { npcId: guide.id, resets: 0, disclosure: 'DEVELOPMENT PREVIEW — fictional only.',
    prompt: 'Ask a fictional question.', inputLabel: 'Development question', inputPlaceholder: 'Fictional question',
    validationMessage: 'Use 1–300 characters.', pendingMessage: 'Pending localhost request…',
    errorMessage: 'The local preview is unavailable.', ask, reset() { value.resets++; },
    getState() { return { topicIds: [], specialistNpcIds: [], destinationZoneIds: [] }; } };
  return value;
}
function beginQuestion(dialogue, question = 'A fictional question?') {
  dialogue.showAIQuestionForm();
  const form = dialogue.choicesEl.children[0], input = form.children[0];
  const [ask, cancel] = form.children[1].children;
  input.value = question;
  return { input, pending: dialogue.submitAIQuestion(input, ask, cancel) };
}
function finishScript(dialogue) { while (true) { const node = dialogue.data.nodes[dialogue.currentNodeId]; const next = node.next ?? node.choices?.[0]?.next; if (!next) break; dialogue.showNode(next); } }

function hostedSetup(t, overrides = {}) {
  const ui = setup(t); const calls = [];
  const runtime = createGuideRuntime({ knowledge: releasedKnowledge, retrievalProfile, model: 'offline-test',
    answerMode: 'grounded', enableWebSearch: true, allowedOrigins: ['https://jl42r.github.io'],
    getApiKey: () => 'fake-only', fetchImpl: fakeReleasedGuideFetch(calls) });
  const p = createHostedHallwayQuestionProvider({ enabled: true, endpoint: 'https://guide.example.test/guide-assist',
    pageOrigin: 'https://jl42r.github.io', release: fixtureBrowserRelease(releasedKnowledge),
    fetchImpl: (url, init) => runtime.handleAssistantRequest(new Request(url, {
      ...init, headers: { ...init.headers, Origin: 'https://jl42r.github.io' } })), ...overrides });
  ui.dialogue.registerQuestionProvider(guide.id, p);
  return { ...ui, calls, p };
}
function hostedQuestion(dialogue, question, consent = false) {
  dialogue.showAIQuestionForm();
  const form = dialogue.choicesEl.firstElementChild;
  const input = form.children[0], [ask, cancel] = form.children[1].children;
  const checkbox = form.children[2].firstElementChild;
  assert.equal(checkbox.type, 'checkbox'); assert.equal(checkbox.checked, false);
  checkbox.checked = consent; input.value = question;
  return { checkbox, pending: dialogue.submitAIQuestion(input, ask, cancel, checkbox) };
}

test('Hosted hallway: automatic welcome stays scripted and later terminal offers CORE Guide', async t => {
  const s = hostedSetup(t);
  await s.dialogue.start(guide, { allowQuestionProvider: false, initialWelcome: true });
  assert.equal(s.dialogue.activeQuestionProvider, null); finishScript(s.dialogue);
  assert.doesNotMatch(s.dialogue.choicesEl.textContent, /Ask the CORE Guide/);
  s.dialogue.close(); await s.dialogue.start(guide); finishScript(s.dialogue);
  assert.match(s.dialogue.choicesEl.textContent, /Ask the CORE Guide/);
  assert.equal(s.calls.length, 0);
});

test('actual main registers a paid-off chat configuration; first interaction offers input without Continue, SDK or network', async t => {
  const s = setup(t); let requests = 0;
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const registration = main.slice(main.indexOf('function configureTourQuestionProvider('), main.indexOf('// The localhost provider'));
  vm.runInNewContext(registration + '\nconfigureTourQuestionProvider(tourConfig);',
    { dialogue: s.dialogue, tourConfig, HOSTED_GUIDE_CONFIG: { ...HOSTED_GUIDE_CONFIG, enabled: false },
    createHostedHallwayQuestionProvider: config => createHostedHallwayQuestionProvider({ ...config,
      fetchImpl() { requests++; throw new Error('No hosted request allowed.'); } }) });
  await s.dialogue.start(guide, { allowQuestionProvider: false, initialWelcome: true });
  assert.doesNotMatch(s.dialogue.choicesEl.textContent, /Ask the CORE Guide/);
  s.dialogue.close(); await s.dialogue.start(guide);
  assert.equal(s.dialogue.currentNodeId, 'start');
  assert.match(s.dialogue.choicesEl.children[1].textContent, /Ask the CORE Guide/);
  s.doc.emitKey({ key: '2', code: 'Digit2' });
  assert.equal(s.dialogue.aiMode, true);
  const form = s.dialogue.choicesEl.firstElementChild, input = form.children[0], [ask, cancel] = form.children[1].children;
  assert.notEqual(ask.disabled, true); input.value = 'What is the folding machine?';
  await s.dialogue.submitAIQuestion(input, ask, cancel);
  assert.match(s.dialogue.textEl.textContent, /intentionally disabled/);
  assert.equal(requests, 0);
  assert.match(s.dialogue.choicesEl.children[2].textContent, /Close conversation/);
  s.doc.emitKey({ key: '3', code: 'Digit3' }); assert.equal(s.dialogue.isOpen, false);
  assert.equal(s.dialogue.completedNpcIds.has(guide.id), false);
});

test('one shared CORE Guide serves every configured NPC with its local stop context', async t => {
  const { dialogue, doc } = setup(t);
  const shared = { ...provider(), offerFromStart: true, questionButtonLabel: 'Ask the CORE Guide' };
  dialogue.registerTourQuestionProvider(shared, tourConfig.zones);
  assert.equal(dialogue.questionProviders.size, 0);
  for (const zone of tourConfig.zones) {
    for (const npc of zone.npcs) {
      const script = JSON.parse(readFileSync(new URL(npc.dialogueFile, new URL('../public/', import.meta.url))));
      dialogue.cache.set(npc.dialogueFile, script);
      await dialogue.start(npc);
      assert.equal(dialogue.activeQuestionProvider, shared);
      assert.equal(dialogue.activeTourGuideStop.zoneId, zone.id);
      assert.equal(dialogue.textEl.textContent, script.nodes.start.text);
      const ask = dialogue.choicesEl.children.find(button => button.textContent.includes('Ask the CORE Guide'));
      assert.ok(ask, npc.id);
      ask.click();
      assert.equal(dialogue.nameEl.textContent, 'CORE Guide');
      assert.equal(dialogue.guideContextEl.textContent, `Current stop: ${script.name ?? npc.name} · ${zone.label}`);
      assert.equal(doc.activeElement.id, 'dlg-ai-question');
      assert.equal(doc.activeElement.getAttribute('aria-describedby'), 'dlg-guide-context');
      doc.emitKey({ key: 'Escape', code: 'Escape' });
      assert.equal(dialogue.currentNodeId, 'start');
      assert.equal(dialogue.nameEl.textContent, script.name ?? npc.name);
      assert.equal(dialogue.guideContextEl.hidden, true);
      dialogue.close();
    }
  }
  await dialogue.start(ordinary);
  assert.equal(dialogue.activeQuestionProvider, null);
});

test('closing CORE Guide returns to the exact script node and keeps normal completion and navigation', async t => {
  const { dialogue, doc, app } = setup(t);
  const [zone] = tourConfig.zones.filter(z => z.id === 'project-studio');
  const npc = zone.npcs.find(n => n.id === 'room116-project-2');
  const script = JSON.parse(readFileSync(new URL(npc.dialogueFile, new URL('../public/', import.meta.url))));
  dialogue.cache.set(npc.dialogueFile, script);
  const requests = [];
  let reply;
  const shared = { ...provider((question, options) => {
    requests.push({ question, ...options });
    return new Promise(resolve => { reply = resolve; });
  }), supportsWebSearch: true, offerFromStart: true, questionButtonLabel: 'Ask the CORE Guide' };
  dialogue.registerTourQuestionProvider(shared, tourConfig.zones);
  let movement = true;
  dialogue.onOpen = () => { movement = false; };
  dialogue.onClose = () => { movement = true; };
  await dialogue.start(npc);
  const followNode = Object.keys(script.nodes).find(id => id !== 'start' && script.nodes[id].choices?.length);
  assert.ok(followNode);
  dialogue.showNode(followNode);
  dialogue.choicesEl.children.at(-1).click();
  const form = dialogue.choicesEl.firstElementChild;
  form.children[0].value = 'Where can I learn about printing?';
  form.children[2].firstElementChild.checked = true;
  form.emit('submit');
  assert.deepEqual(requests, [{ question: 'Where can I learn about printing?', webConsent: true }]);
  assert.equal(dialogue.aiSubmitting, true);
  doc.getElementById('dlg-touch-close').click();
  reply({ response: 'Late answer should not appear.' });
  await tick();
  assert.equal(dialogue.currentNodeId, followNode);
  assert.equal(dialogue.textEl.textContent, script.nodes[followNode].text);
  assert.equal(dialogue.completedNpcIds.has(npc.id), false);
  assert.equal(movement, false);

  const ending = Object.keys(script.nodes).find(id => script.nodes[id].completion === true);
  dialogue.showNode(ending);
  dialogue.choicesEl.children[0].click();
  const question = dialogue.choicesEl.firstElementChild;
  question.children[0].value = 'How does it work?';
  question.emit('submit');
  reply({ response: 'Example response.' });
  await tick();
  dialogue.choicesEl.children[0].click();
  const nextQuestion = dialogue.choicesEl.firstElementChild;
  nextQuestion.children[0].value = 'Tell me more';
  nextQuestion.emit('submit');
  assert.deepEqual(requests.at(-1), { question: 'Tell me more', webConsent: false });
  reply({ response: 'Example follow-up.' });
  await tick();
  dialogue.choicesEl.children[1].click();
  assert.equal(dialogue.currentNodeId, ending);
  assert.equal(dialogue.completionEligible, true);
  assert.equal(movement, false);
  doc.emitKey({ key: 'Escape', code: 'Escape' });
  assert.equal(movement, true);
  assert.equal(doc.activeElement, app);
  assert.equal(dialogue.completedNpcIds.has(npc.id), true);
});

test('welcome uses current input mode and keeps visible and spoken text aligned after hybrid switching', async t => {
  const { dialogue, doc, spoken } = setup(t);
  await dialogue.start(guide, { initialWelcome: true });
  doc.getElementById('dlg-narration').click();
  assert.equal(spoken.at(-1), hallway.nodes.start.text);
  assert.doesNotMatch(dialogue.currentText, /joystick/);
  doc.body.setAttribute('data-touch-navigation', '');
  dialogue.refreshControlInstructions();
  assert.match(dialogue.currentText, /joystick.*swipe.*Room 116.*Talk.*CORE Guide/);
  assert.equal(dialogue.currentNodeId, 'start');
  assert.equal(spoken.at(-1), dialogue.textEl.textContent);
  doc.body.attributes.delete('data-touch-navigation');
  dialogue.refreshControlInstructions();
  assert.equal(spoken.at(-1), hallway.nodes.start.text);
  dialogue.showNode('controls');
  assert.match(dialogue.currentText, /WASD.*mouse.* E /);
  const npc = tourConfig.zones.find(zone => zone.id === 'hallway').npcs[0];
  assert.equal(npc.id, 'hallway-guide');
  assert.equal(npc.name, 'Dr. Randy Reagan');
  assert.equal(hallway.name, npc.name);
  assert.match(hallway.nodes.start.text, /Dr\. Randy Reagan.*Undergraduate Program Director/);
  assert.match(hallway.nodes.start.touchText, /virtual faculty guide represents Randy A\. Reagan/);
  assert.equal(npc.portrait, './portraits/reagan.jpg');
  assert.equal(npc.markerImage, npc.portrait);
  const portrait = readFileSync(new URL(npc.portrait, new URL('../public/', import.meta.url)));
  assert.deepEqual([...portrait.subarray(0, 3)], [0xff, 0xd8, 0xff]);
});

test('offline actual dialogue answers approved facts, retains follow-up context and closes without paid transport', async t => {
  const s = setup(t); const p = createOfflineHallwayQuestionProvider({ isDevelopment: true, hostname: 'localhost', search: '?guideOffline=1' });
  s.dialogue.registerQuestionProvider(guide.id, p); await s.dialogue.start(guide);
  s.dialogue.choicesEl.children[1].click();
  async function submit(question) {
    const form = s.dialogue.choicesEl.firstElementChild, input = form.children[0], [ask, cancel] = form.children[1].children;
    input.value = question; await s.dialogue.submitAIQuestion(input, ask, cancel);
    assert.match(s.dialogue.textEl.textContent, /LOCAL OFFLINE PREVIEW/);
    assert.match(s.dialogue.textEl.textContent, /flat sheet/);
  }
  await submit('What is the folding machine?');
  s.dialogue.choicesEl.firstElementChild.click(); await submit('Tell me more');
  s.dialogue.close(); assert.equal(s.dialogue.isOpen, false);
  assert.equal(s.dialogue.completedNpcIds.has(guide.id), false);
});

test('Hosted hallway: expandable privacy stays keyboard-accessible before unchanged automatic submission', async t => {
  const { dialogue, doc } = setup(t);
  const requests = [], mounts = [];
  const hosted = createHostedHallwayQuestionProvider({ ...HOSTED_GUIDE_CONFIG, pageOrigin: 'https://jl42r.github.io',
    challenge: { mount: (form, ask) => mounts.push({ form, ask }), clear() {}, takeToken() { throw new Error('No transport in UI test'); } } });
  dialogue.registerQuestionProvider(guide.id, { ...hosted, ask: async (question, options) => {
    requests.push({ question, ...options }); return { response: 'Approved response.' };
  } });
  await dialogue.start(guide); dialogue.showAIQuestionForm();
  const form = dialogue.choicesEl.firstElementChild, [input, notice, actions, privacy] = form.children;
  assert.match(notice.textContent, /sends your question.*AI provider/);
  assert.match(input.getAttribute('aria-describedby'), /dlg-ai-submission-notice/);
  const [ask, cancel] = actions.children, summary = privacy.firstElementChild;
  assert.equal(dialogue.textEl.textContent, 'What would you like to know about Rutgers ISE, this tour, or the engineering behind the equipment?');
  assert.equal(dialogue.currentText, dialogue.textEl.textContent);
  assert.equal(privacy.tagName, 'DETAILS'); assert.notEqual(privacy.open, true);
  assert.equal(summary.tagName, 'SUMMARY'); assert.equal(summary.textContent, 'Privacy & AI information');
  assert.equal(privacy.children[1].textContent, GUIDE_RESEARCH_DISCLOSURE);
  assert.equal(form.querySelectorAll('input').length, 1);
  assert.equal(ask.textContent, 'Ask'); assert.equal(cancel.textContent, 'Cancel');
  assert.deepEqual(mounts, [{ form, ask }]); assert.equal(doc.activeElement, input);
  const controls = dialogue.getFocusableControls(); assert.ok(controls.includes(summary));
  summary.focus(); assert.equal(doc.activeElement, summary);
  controls[0].focus(); doc.emitKey({ key: 'Tab', shiftKey: true }); assert.equal(doc.activeElement, controls.at(-1));
  assert.equal(doc.emitKey({ key: 'Tab', shiftKey: false }).prevented, true); assert.equal(doc.activeElement, controls[0]);
  input.value = '  How does it operate?  ';
  await dialogue.submitAIQuestion(input, ask, cancel);
  assert.deepEqual(requests, [{ question: 'How does it operate?', webConsent: true }]);
  dialogue.showAIQuestionForm(); dialogue.choicesEl.firstElementChild.querySelectorAll('button')[1].click();
  assert.equal(dialogue.aiMode, false);
});

test('Hosted hallway: real folding answers, follow-ups, safe source links and narration use the existing UI', async t => {
  const s = hostedSetup(t); const completions = []; s.dialogue.onComplete = id => completions.push(id);
  await s.dialogue.start(guide);
  await hostedQuestion(s.dialogue, 'What is the folding machine?').pending;
  assert.match(s.dialogue.textEl.textContent, /Approved local tour knowledge.*flat sheet/);
  assert.match(s.dialogue.currentText, /Sources:/);
  let links = s.dialogue.textEl.querySelectorAll('a'); assert.ok(links.length);
  assert.ok(links.every(link => link.rel === 'noopener noreferrer' && link.href.startsWith('https://github.com/')));
  await hostedQuestion(s.dialogue, 'How does it work?').pending;
  assert.match(s.dialogue.textEl.textContent, /rollers/);
  await hostedQuestion(s.dialogue, 'Where can I find it?').pending;
  assert.match(s.dialogue.textEl.textContent, /From the hallway.*Room 116.*P3/);
  assert.match(s.dialogue.currentText, /Directions: From the hallway/);
  s.dialogue.close(); assert.deepEqual(completions, []); assert.equal(s.doc.activeElement, s.app);
  assert.ok(s.calls.every(c => c.tools.length === 0));
});

test('Hosted hallway: search requires fresh per-question consent and renders clickable official citations', async t => {
  const s = hostedSetup(t); await s.dialogue.start(guide);
  await hostedQuestion(s.dialogue, 'Where can I find the Rutgers Spring 2027 academic calendar?').pending;
  assert.equal(s.calls.length, 0); assert.match(s.dialogue.textEl.textContent, /Select live web search/);
  const submitted = hostedQuestion(s.dialogue, 'Where can I find the Rutgers Spring 2027 academic calendar?', true);
  await submitted.pending; assert.equal(submitted.checkbox.checked, false); assert.equal(s.calls.length, 1);
  assert.match(s.dialogue.textEl.textContent, /Live/);
  const links = s.dialogue.textEl.querySelectorAll('a'); assert.equal(links.length, 1);
  assert.match(links[0].href, /^https:\/\/scheduling\.rutgers\.edu\//);
  assert.equal(links[0].target, '_blank'); assert.equal(links[0].rel, 'noopener noreferrer');
  await hostedQuestion(s.dialogue, 'Tell me more', true).pending;
  assert.equal(s.calls.length, 2); assert.match(s.calls[1].input[1].content[0].text, /Spring 2027/);
  s.dialogue.showAIQuestionForm();
  assert.equal(s.dialogue.choicesEl.firstElementChild.children[2].firstElementChild.checked, false);
  assert.ok(s.dialogue.getFocusableControls().some(el => el.type === 'checkbox'));
});

for (const webConsent of [false, true]) {
  test(`Hosted hallway: editing a rejected question allows one submission with research consent ${webConsent}`, async t => {
    const { dialogue } = setup(t);
    const requests = [];
    let reply;
    dialogue.registerQuestionProvider(guide.id, {
      ...provider((question, options) => {
        requests.push({ question, ...options });
        return new Promise(resolve => { reply = resolve; });
      }),
      supportsWebSearch: true,
      offerFromStart: true,
      questionButtonLabel: 'Ask the CORE Guide',
    });
    await dialogue.start(guide);
    dialogue.choicesEl.children[1].click();
    const form = dialogue.choicesEl.firstElementChild;
    const [input, actions, researchLabel] = form.children;
    const ask = actions.firstElementChild;
    const consent = researchLabel.firstElementChild;
    assert.equal(input.required, true);
    assert.equal(consent.checked, false);
    consent.checked = webConsent;

    // Exercise the shared submit handler used by both Enter and the Ask button.
    for (const value of ['', '   ', ' \t ']) {
      input.value = value;
      input.emit('input');
      assert.equal(input.validationMessage ?? '', '');
      assert.equal(form.emit('submit').prevented, true);
      assert.equal(input.validationMessage, 'Use 1–300 characters.');
      assert.equal(input.reported, true);
      assert.equal(consent.checked, webConsent);
      assert.deepEqual(requests, []);
    }

    input.value = '  What can I visit?  ';
    input.emit('input');
    assert.equal(input.validationMessage, '');
    assert.equal(dialogue.choicesEl.firstElementChild, form);
    assert.equal(consent.checked, webConsent);
    form.emit('submit');
    form.emit('submit');
    assert.equal(ask.disabled, true);
    assert.equal(dialogue.aiSubmitting, true);
    assert.equal(consent.checked, false);
    assert.deepEqual(requests, [{ question: 'What can I visit?', webConsent }]);

    reply({ response: 'Explore the tour.' });
    await tick();
    assert.equal(dialogue.textEl.textContent, 'Explore the tour.');
    assert.equal(dialogue.aiSubmitting, false);
  });
}

test('Hosted hallway: closing cancels pending work and rejects late content without completing a script', async t => {
  let resolve;
  const s = hostedSetup(t, { fetchImpl: () => new Promise(r => { resolve = r; }) });
  const completed = []; s.dialogue.onComplete = id => completed.push(id);
  await s.dialogue.start(guide); const request = hostedQuestion(s.dialogue, 'What is the folding machine?');
  s.doc.emitKey({ code: 'Escape', key: 'Escape' });
  resolve(new Response(JSON.stringify({ answerText: 'late unsafe content' })));
  await request.pending;
  assert.equal(s.dialogue.isOpen, false); assert.equal(s.dialogue.textEl.textContent, '');
  assert.deepEqual(completed, []); assert.equal(s.doc.activeElement, s.app);
});

test('Hosted hallway: untrusted HTML and foreign web citations fail safely in the actual dialogue', async t => {
  const s = hostedSetup(t, { fetchImpl: async () => new Response(JSON.stringify({ kind: 'live_web', status: 'answered',
    answerText: '<script>private-marker</script>', citations: [{ title: 'fake', url: 'https://rutgers.edu.attacker.example' }] })) });
  await s.dialogue.start(guide); await hostedQuestion(s.dialogue, 'Rutgers calendar', true).pending;
  assert.match(s.dialogue.textEl.textContent, /unavailable/);
  assert.doesNotMatch(s.dialogue.textEl.textContent, /private-marker/); assert.equal(s.dialogue.textEl.querySelectorAll('a').length, 0);
});

test('touch welcome shows joystick instructions and Close dialogue uses normal early-exit rules', async t => {
  const { dialogue, doc } = setup(t);
  await dialogue.start(guide, { initialWelcome: true });
  dialogue.showNode('controls');
  assert.match(dialogue.currentText, /WASD/);
  doc.body.setAttribute('data-touch-navigation', '');
  dialogue.showNode('controls');
  assert.match(dialogue.currentText, /joystick/);
  const close = doc.getElementById('dlg-touch-close');
  close.hidden = false;
  close.click();
  assert.equal(dialogue.isOpen, false);
  assert.equal(dialogue.completedNpcIds.has(guide.id), false);
});

for (const [index, destination] of [[0, 'printing-room'], [1, 'project-studio'], [2, null]]) {
  test(`welcome choice ${index + 1} completes and selects ${destination ?? 'independent exploration'}`, async t => {
    const { dialogue, doc } = setup(t);
    const route = new RoomRoute(tourConfig);
    const navigation = { route };
    dialogue.onSessionClosed = session => RoomNavigation.prototype.welcomeClosed.call(navigation, session);
    await dialogue.start(guide, { initialWelcome: true, allowQuestionProvider: false });
    finishScript(dialogue);
    assert.equal(route.destination, null);
    doc.emitKey({ key: 'Escape', code: 'Escape' });
    assert.equal(dialogue.completedNpcIds.has(guide.id), false);
    await dialogue.start(guide); finishScript(dialogue);
    dialogue.choicesEl.children[index].click();
    assert.equal(dialogue.isOpen, false);
    assert.equal(dialogue.completedNpcIds.has(guide.id), true);
    assert.equal(route.destination?.id ?? null, destination);
    await dialogue.start(guide); finishScript(dialogue);
    dialogue.choicesEl.children[2].click();
    assert.equal(route.destination, null);
  });
}

test('AI mode is identified separately from the scripted faculty character', async t => {
  const s = hostedSetup(t); await s.dialogue.start(guide);
  assert.equal(s.dialogue.nameEl.textContent, 'Dr. Randy Reagan');
  s.dialogue.choicesEl.children[1].click();
  assert.equal(s.dialogue.nameEl.textContent, 'CORE Guide (AI)');
  s.dialogue.showNode('start'); assert.equal(s.dialogue.nameEl.textContent, 'Dr. Randy Reagan');
});

test('optional ISE path reaches room selection and completes Hallway Orientation', async t => {
  const { dialogue } = setup(t);
  const tracker = new InteractionTracker(); tracker.setConfig(tourConfig);
  dialogue.onComplete = id => tracker.complete(id);
  await dialogue.start(guide, { initialWelcome: true, allowQuestionProvider: false });
  dialogue.choicesEl.firstElementChild.click();
  assert.equal(dialogue.currentNodeId, 'ise_offer');
  dialogue.choicesEl.children[1].click(); assert.equal(dialogue.currentNodeId, 'ise');
  dialogue.choicesEl.children[0].click(); assert.equal(dialogue.currentNodeId, 'ise_application');
  dialogue.choicesEl.children[0].click(); assert.equal(dialogue.currentNodeId, 'controls');
  dialogue.choicesEl.firstElementChild.click(); assert.match(dialogue.currentText, /Feedback button/);
  dialogue.choicesEl.firstElementChild.click(); assert.equal(dialogue.currentNodeId, 'where_to_start');
  assert.equal(tracker.completedNpcIds.has(guide.id), false);
  dialogue.choicesEl.children[1].click(); assert.equal(tracker.completedNpcIds.has(guide.id), true);
});

test('welcome choices have valid nodes or supported room selection actions', () => {
  for (const node of Object.values(hallway.nodes)) {
    if (node.next) assert(hallway.nodes[node.next]);
    for (const choice of node.choices ?? []) assert(choice.next ? hallway.nodes[choice.next] : choice.action === 'select-room');
  }
});

test('room-local guidance preserves global checklist, saved progress, room transitions, completion and reset', t => {
  const { dialogue, storage } = setup(t);
  t.mock.method(THREE.TextureLoader.prototype, 'load', (url, loaded) => loaded(new THREE.Texture()));
  const config = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const printing = config.zones.find(zone => zone.id === 'printing-room');
  let currentZone = config.zones.find(zone => zone.id === 'hallway');
  let tracker = new InteractionTracker(); tracker.setConfig(config);
  const manager = new NPCManager(new THREE.Scene(), dialogue, {
    getGuidance: () => npcGuidance(tracker.getNextUnfinishedNpcInZone(currentZone.id), currentZone),
  });
  const enter = id => {
    currentZone = config.zones.find(zone => zone.id === id);
    manager.setNPCs([...currentZone.npcs].reverse(), id); // Sprite order is not tracker order.
    assert.equal(manager.directionEl.hidden, true); // Previous room directions disappear immediately.
  };
  const position = { x: -0.9, z: 0.372 }; // Beside Vishan, far from Bambu.
  const check = id => { manager.update(position); assert.equal(manager.directionTargetId, id); assert.equal(manager.directionEl.hidden, false); };
  enter('hallway'); manager.update(position); assert.equal(manager.directionEl.hidden, true);
  enter('printing-room');
  assert.equal(tracker.zonesEl.children[0].children[1].children[0].children[1].textContent, 'Bambu Lab X1E');
  check('johnny-bambu');
  tracker.complete('vishan-ergonomics'); check('johnny-bambu');
  tracker.complete('johnny-bambu'); check('johnny-ultimaker');
  tracker.complete('johnny-ultimaker'); check('johnny-stratasys');
  assert(storage.has(TOUR_PROGRESS_STORAGE_KEY));
  tracker = new InteractionTracker(); tracker.setConfig(config); check('johnny-stratasys');
  enter('hallway'); manager.update(position); assert.equal(manager.directionEl.hidden, true);
  enter('project-studio'); check('room116-project-2');
  enter('printing-room'); check('johnny-stratasys');
  tracker.complete('johnny-stratasys'); check('johnny-sca');
  tracker.complete('johnny-sca');
  manager.update(position);
  assert.equal(tracker.getNextUnfinishedNpcInZone('printing-room'), null);
  assert.equal(manager.directionEl.hidden, true);
  assert.equal(tracker.getNextUnfinishedNpcInZone('hallway').npcId, 'hallway-guide');
  assert.equal(tracker.zonesEl.children.length, config.zones.length);
  assert.equal(tracker.npcIds.size, 12); // All rooms still appear in global progress.
  tracker.reset(); check('johnny-bambu'); assert.equal(storage.has(TOUR_PROGRESS_STORAGE_KEY), false);
  enter('hallway'); manager.update(position); assert.equal(manager.directionEl.hidden, true);
  enter('project-studio'); check('room116-project-2');
  enter('printing-room'); check('johnny-bambu');
  // Other room ordering never changes this room's recommendation.
  const changed = structuredClone(config); changed.zones.reverse();
  tracker.setConfig(changed); check('johnny-bambu');
  changed.zones.find(zone => zone.id === printing.id).npcs.reverse();
  tracker.setConfig(changed);
  assert.equal(tracker.getNextUnfinishedNpcInZone(printing.id).npcId, 'vishan-ergonomics');
});

test('Dialogue local: no provider preserves scripted buttons, completion and focus restoration', async t => {
  const { dialogue, app } = setup(t); const completions = [];
  dialogue.onComplete = id => completions.push(id);
  await dialogue.start(guide);
  assert.equal(dialogue.textEl.textContent, hallway.nodes.start.text);
  assert.equal(dialogue.choicesEl.firstElementChild.textContent, 'Continue');
  finishScript(dialogue);
  assert.match(dialogue.choicesEl.children[2].textContent, /explore on my own/);
  dialogue.choicesEl.children[2].click();
  assert.deepEqual(completions, ['hallway-guide']);
  assert.equal(document.activeElement, app);
});

test('Dialogue local: existing non-provider AI TEST echo and completion semantics remain unchanged', async t => {
  const { dialogue } = setup(t); const completions = [];
  dialogue.onComplete = id => completions.push(id);
  await dialogue.start(ordinary);
  await beginQuestion(dialogue, 'Hello Johnny').pending;
  assert.equal(dialogue.textEl.textContent, 'AI TEST: Johnny received your question: Hello Johnny');
  dialogue.close(); assert.deepEqual(completions, ['ordinary-guide']);
});

test('Dialogue local: automatic welcome explicitly suppresses registered provider and remains scripted', async t => {
  const { dialogue } = setup(t); const p = provider(); dialogue.registerQuestionProvider(guide.id, p);
  await dialogue.start(guide, { allowQuestionProvider: false });
  finishScript(dialogue);
  assert.equal(dialogue.activeQuestionProvider, null);
  assert.match(dialogue.choicesEl.children[2].textContent, /explore on my own/);
  dialogue.choicesEl.children[2].click();
  await dialogue.start(guide);
  finishScript(dialogue);
  assert.equal(dialogue.activeQuestionProvider, p);
});

test('Dialogue local: pending text and validated result use textContent with no HTML interpretation', async t => {
  const { dialogue, doc } = setup(t); let resolve;
  const p = provider(() => new Promise(r => { resolve = r; }));
  dialogue.registerQuestionProvider(guide.id, p); await dialogue.start(guide);
  const { pending } = beginQuestion(dialogue);
  assert.equal(dialogue.textEl.textContent, p.pendingMessage);
  assert.equal(doc.activeElement, dialogue.choicesEl.firstElementChild);
  resolve({ stale: false, response: '<img src=x onerror=unsafe> Canonical text.' });
  await pending;
  assert.equal(dialogue.textEl.textContent, '<img src=x onerror=unsafe> Canonical text.');
  assert.equal(dialogue.textEl.children.length, 0);
  assert.equal(dialogue.aiSubmitting, false);
});

test('Dialogue local: provider errors are friendly, private and never create completion credit', async t => {
  const { dialogue } = setup(t); const logs = [], completions = [];
  t.mock.method(console, 'error', (...args) => logs.push(args));
  t.mock.method(console, 'warn', (...args) => logs.push(args));
  const p = provider(async () => { throw new Error('private-question-and-network-secret'); });
  dialogue.registerQuestionProvider(guide.id, p); dialogue.onComplete = id => completions.push(id);
  await dialogue.start(guide);
  await beginQuestion(dialogue).pending;
  assert.equal(dialogue.textEl.textContent, p.errorMessage);
  assert.doesNotMatch(JSON.stringify(logs), /private-question-and-network-secret/);
  dialogue.close(); assert.deepEqual(completions, []);
});

test('Dialogue local: a successful preview alone does not invent scripted completion', async t => {
  const { dialogue } = setup(t); const completions = [];
  dialogue.registerQuestionProvider(guide.id, provider()); dialogue.onComplete = id => completions.push(id);
  await dialogue.start(guide); await beginQuestion(dialogue).pending;
  dialogue.close(); assert.deepEqual(completions, []);
});

test('Dialogue local: existing scripted terminal still earns completion after an unsupported preview', async t => {
  const { dialogue } = setup(t); const completions = [];
  dialogue.registerQuestionProvider(guide.id, provider(async () => ({ stale: false, response: 'No verified answer.' })));
  dialogue.onComplete = id => completions.push(id);
  await dialogue.start(guide); finishScript(dialogue);
  await beginQuestion(dialogue).pending; dialogue.close();
  await dialogue.start(guide); finishScript(dialogue); dialogue.choicesEl.children[2].click();
  assert.deepEqual(completions, ['hallway-guide']);
});

test('Dialogue local: empty and over-300-character questions never invoke the provider', async t => {
  const { dialogue } = setup(t); let calls = 0;
  dialogue.registerQuestionProvider(guide.id, provider(async () => { calls++; }));
  await dialogue.start(guide);
  for (const question of ['', 'x'.repeat(301)]) {
    const { input, pending } = beginQuestion(dialogue, question); await pending;
    assert.equal(input.maxLength, 300); assert.equal(input.reported, true);
    assert.equal(document.activeElement, input);
  }
  assert.equal(calls, 0);
});

test('Dialogue local: Escape cancels pending work, clears preview DOM, restores controls/focus and ignores late results', async t => {
  const { dialogue, doc, app } = setup(t); let resolve, enabled = true;
  const p = provider(() => new Promise(r => { resolve = r; }));
  dialogue.registerQuestionProvider(guide.id, p);
  dialogue.onOpen = () => { enabled = false; }; dialogue.onClose = () => { enabled = true; };
  await dialogue.start(guide); const { pending } = beginQuestion(dialogue);
  const before = p.resets;
  doc.emitKey({ code: 'Escape', key: 'Escape' });
  assert.equal(enabled, true); assert.equal(dialogue.isOpen, false);
  assert.ok(p.resets > before); assert.equal(doc.activeElement, app);
  assert.equal(dialogue.textEl.textContent, ''); assert.equal(dialogue.choicesEl.children.length, 0);
  resolve({ response: 'Late private answer' }); await pending;
  assert.equal(dialogue.textEl.textContent, '');
});

test('Dialogue local: return to script resets pending work and rejects its late response', async t => {
  const { dialogue } = setup(t); let resolve;
  const p = provider(() => new Promise(r => { resolve = r; }));
  dialogue.registerQuestionProvider(guide.id, p); await dialogue.start(guide);
  const { pending } = beginQuestion(dialogue);
  dialogue.returnToScriptedDialogue();
  assert.equal(dialogue.textEl.textContent, hallway.nodes.start.text);
  resolve({ response: 'Late answer' }); await pending;
  assert.equal(dialogue.textEl.textContent, hallway.nodes.start.text);
  assert.equal(dialogue.aiMode, false);
});

test('Dialogue local: changing NPC invalidates previous provider results', async t => {
  const { dialogue } = setup(t); let resolve;
  dialogue.registerQuestionProvider(guide.id, provider(() => new Promise(r => { resolve = r; })));
  await dialogue.start(guide); const { pending } = beginQuestion(dialogue);
  await dialogue.start(ordinary);
  resolve({ response: 'Wrong NPC late answer' }); await pending;
  assert.equal(dialogue.activeNpcId, ordinary.id);
  assert.equal(dialogue.activeQuestionProvider, null);
  assert.equal(dialogue.textEl.textContent, 'Scripted choice');
});

test('Dialogue local: a second question supersedes the first in pending UI', async t => {
  const { dialogue } = setup(t); const resolves = [];
  dialogue.registerQuestionProvider(guide.id, provider(() => new Promise(r => resolves.push(r))));
  await dialogue.start(guide);
  const first = beginQuestion(dialogue, 'First?');
  const second = beginQuestion(dialogue, 'Second?');
  resolves[1]({ response: 'Second canonical result' }); await second.pending;
  resolves[0]({ response: 'First late result' }); await first.pending;
  assert.equal(dialogue.textEl.textContent, 'Second canonical result');
});

test('Dialogue local: form focus, numeric typing, Tab wrapping and return button remain usable', async t => {
  const { dialogue, doc } = setup(t); dialogue.registerQuestionProvider(guide.id, provider());
  await dialogue.start(guide); dialogue.showAIQuestionForm();
  const input = doc.getElementById('dlg-ai-question');
  assert.equal(doc.activeElement, input);
  assert.match(dialogue.textEl.textContent, /DEVELOPMENT PREVIEW/);
  assert.equal(input.getAttribute('aria-label'), 'Development question');
  doc.emitKey({ key: '1', code: 'Digit1' });
  assert.equal(dialogue.aiMode, true); assert.equal(doc.activeElement, input);
  const controls = dialogue.getFocusableControls();
  controls.at(-1).focus();
  assert.equal(doc.emitKey({ key: 'Tab', shiftKey: false }).prevented, true);
  assert.equal(doc.activeElement, controls[0]);
  controls[0].focus();
  doc.emitKey({ key: 'Tab', shiftKey: true });
  assert.equal(doc.activeElement, controls.at(-1));
  dialogue.returnToScriptedDialogue();
  assert.equal(dialogue.choiceShortcutsEnabled, true);
});

test('Dialogue local: narration stays opt-in and follows pending/result text', async t => {
  const { dialogue, spoken, speech } = setup(t); dialogue.registerQuestionProvider(guide.id, provider());
  await dialogue.start(guide); assert.equal(spoken.length, 0);
  dialogue.narrationButton.click();
  assert.equal(spoken.at(-1), hallway.nodes.start.text);
  await beginQuestion(dialogue).pending;
  assert.equal(spoken.at(-1), 'Canonical fictional answer.');
  assert.equal(dialogue.currentText, dialogue.textEl.textContent);
  dialogue.close(); assert.ok(speech.cancels > 0);
});

test('Dialogue local: current NPC manager and tracker retain E selection, completion and discoverability', async t => {
  const { dialogue, storage } = setup(t);
  const tracker = new InteractionTracker();
  tracker.setConfig({ zones: [{ id: 'hallway', npcs: [guide, ordinary] }] });
  dialogue.onComplete = id => tracker.complete(id);
  const manager = new NPCManager(new THREE.Scene(), dialogue, {
    isCompleted: id => tracker.completedNpcIds.has(id)
  });
  manager.setNPCs([{ ...guide, position: [0, 1.6, 0], radius: 2 }, { ...ordinary, position: [5, 1.6, 0], radius: 2 }]);
  manager.update({ x: 0, z: 1 });
  document.emitKey({ code: 'KeyE', key: 'e' }); await tick();
  assert.equal(dialogue.activeNpcId, guide.id);
  finishScript(dialogue); dialogue.choicesEl.children[2].click();
  assert.equal(tracker.completedNpcIds.has(guide.id), true);
  assert.deepEqual(JSON.parse(storage.get(TOUR_PROGRESS_STORAGE_KEY)), ['hallway-guide']);
  manager.update({ x: 0, z: 3 });
  assert.equal(manager.directionTargetId, ordinary.id);
  assert.equal(manager.directionEl.hidden, false);
  assert.doesNotMatch(JSON.stringify([...storage.values()]), /question|Canonical fictional/);
});

test('Dialogue local: closing during a slow script fetch cannot reopen a stale NPC', async t => {
  const { dialogue } = setup(t); let resolve;
  globalThis.fetch = () => new Promise(r => { resolve = r; });
  const starting = dialogue.start({ ...guide, dialogueFile: '/slow-script.json' });
  dialogue.close();
  resolve(new Response(JSON.stringify(hallway))); await starting;
  assert.equal(dialogue.isOpen, false);
});

test('Dialogue local: provider registration requires a matching trusted NPC interface', t => {
  const { dialogue } = setup(t);
  assert.throws(() => dialogue.registerQuestionProvider('', provider()), /matching NPC/);
  assert.throws(() => dialogue.registerQuestionProvider(ordinary.id, provider()), /matching NPC/);
});

test('Dialogue live: existing input and follow-up UI displays the actual live connector with canonical citations', async t => {
  const { dialogue, doc, app } = setup(t); const requests = []; const completions = [];
  const p = createHallwayLocalQuestionProvider({ search: '?guideLive=1&guideBackend=local',
    fetchImpl: async (url, init) => {
      assert.equal(url, 'http://127.0.0.1:4189/guide');
      const request = JSON.parse(init.body); requests.push(request);
      return new Response(JSON.stringify({ schemaVersion: '1.1', requestId: request.requestId,
        outcome: 'answered', answerText: 'Canonical fictional rotation.', topicId: 'folded-machines',
        factReferences: [{ factId: 'fact-folded-machines-motion', sourceId: 'source-folded-machines-handbook' }],
        specialistNpcId: null, specialistName: null, destinationZoneId: null, destinationZoneName: null,
        canonicalDirections: null, knowledgeVersion: 'fictional-2026-10-23.2', error: null }));
    } });
  dialogue.registerQuestionProvider(guide.id, p); dialogue.onComplete = id => completions.push(id);
  await dialogue.start(guide); dialogue.showAIQuestionForm();
  assert.equal(p.disclosure, GUIDE_LIVE_DISCLOSURE);
  assert.match(dialogue.textEl.textContent, /Real OpenAI API/);
  await beginQuestion(dialogue, 'How do folded machines move?').pending;
  assert.match(dialogue.textEl.textContent, /Canonical fictional rotation/);
  assert.match(dialogue.textEl.textContent, /Fictional sources: source-folded-machines-handbook/);
  await beginQuestion(dialogue, 'How do they move?').pending;
  assert.deepEqual(requests[1].temporaryContext.topicIds, ['folded-machines']);
  dialogue.close(); assert.deepEqual(p.getState().topicIds, []);
  assert.equal(doc.activeElement, app); assert.deepEqual(completions, []);
});
