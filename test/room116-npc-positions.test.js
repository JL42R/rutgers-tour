import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { room116NpcApproaches } from '../test-support/room116-npc-approaches.js';

test('saved Room 116 coordinates are exact, unique, reloadable and interactable from D3', () => {
  const load = () => JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
  const config = load(), studio = config.zones.find(zone => zone.id === 'project-studio');
  const expected = [
    [5.494041800093888, 1.65, 15.514646759904485],
    [10.817052145679297, 1.65, 15.187573950030131],
    [12.791565538453803, 1.65, 17.22390431058653],
    [12.809301118915126, 1.65, 18.508485432130648],
    [11.359993907018975, 1.75, 20.47323220715301],
    [2.9601283961821645, 1.65, 19.289295604117655],
  ];
  const ids = config.zones.flatMap(zone => zone.npcs.map(npc => npc.id));
  assert.equal(ids.length, 12);
  assert.equal(new Set(ids).size, 12);
  assert.equal(studio.npcs.length, 6);
  studio.npcs.forEach((npc, index) => {
    assert.equal(npc.id, ['room116-project-2', 'room116-project-3', 'room116-project-4', 'room116-project-1', 'room116-project-5', 'room116-project-6'][index]);
    assert.equal(npc.markerLabel, `P${index + 1}`);
    assert.deepEqual(npc.position, expected[index]);
  });
  assert.deepEqual(load().zones.find(zone => zone.id === studio.id).npcs, studio.npcs);
  const approaches = room116NpcApproaches(studio);
  assert.equal(approaches.size, 6);
  for (const npc of studio.npcs) assert(approaches.get(npc.id).distance < npc.radius);
});
