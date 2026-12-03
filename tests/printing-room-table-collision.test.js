import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAYER_RADIUS, resolveMovement } from '../src/collision.js';

const { zones } = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
const room = zones.find(zone => zone.id === 'printing-room');
const tables = room.collision.filter(box => box.id?.startsWith('table-'));
const door = room.transitions.find(transition => transition.id === 'hallway-door');

test('nine measured table footprints use floor-level, axis-aligned collision with invisible debug by default', () => {
  assert.equal(tables.length, 9);
  assert.equal(new Set(tables.map(box => box.id)).size, tables.length);
  assert.equal(PLAYER_RADIUS, .35);
  assert.equal(room.debugCollision, false);
  for (const { id, min, max } of tables) {
    assert.equal(min[1], 0, id);
    assert(max[1] >= .75 && max[1] <= 1.15, id);
    assert(min.every((value, axis) => Number.isFinite(value) && value < max[axis]), id);
  }
});

test('all table faces block a direct approach and let diagonal input slide', () => {
  for (const box of tables) {
    for (const axis of ['x', 'z']) {
      const tangent = axis === 'x' ? 'z' : 'x';
      const normalIndex = axis === 'x' ? 0 : 2;
      const tangentIndex = 2 - normalIndex;
      const middle = (box.min[tangentIndex] + box.max[tangentIndex]) / 2;
      for (const sign of [-1, 1]) {
        const face = sign < 0 ? box.min[normalIndex] : box.max[normalIndex];
        const start = { [axis]: face + sign * (PLAYER_RADIUS + .02), [tangent]: middle };
        const direct = { [axis]: -sign * .10, [tangent]: 0 };
        assert.deepEqual(resolveMovement(start, direct, [box]), start, box.id);
        const diagonal = { ...direct, [tangent]: .03 };
        assert.deepEqual(resolveMovement(start, diagonal, [box]), {
          ...start, [tangent]: middle + .03,
        }, box.id);
      }
    }
    const corner = { x: box.min[0] - PLAYER_RADIUS - .02, z: box.min[2] - PLAYER_RADIUS - .02 };
    const joined = resolveMovement(corner, { x: .075, z: .075 }, [box]);
    assert.equal(joined.x, corner.x + .075, box.id);
    assert.equal(joined.z, corner.z, box.id);
  }
});

test('desk and chair clearance leaves at least 1.67 m of player-centre aisle width', () => {
  const aisleX = -2.45;
  for (let z = -2.5; z < 7.20; z += .01) {
    const nearby = room.collision.filter(box => z > box.min[2] - PLAYER_RADIUS
      && z < box.max[2] + PLAYER_RADIUS);
    assert(nearby.every(box => aisleX <= box.min[0] - PLAYER_RADIUS
      || aisleX >= box.max[0] + PLAYER_RADIUS), `blocked aisle at Z=${z}`);
    const left = nearby.filter(box => box.max[0] + PLAYER_RADIUS <= aisleX);
    const right = nearby.filter(box => box.min[0] - PLAYER_RADIUS >= aisleX);
    const edgeLeft = Math.max(-4.20, ...left.map(box => box.max[0] + PLAYER_RADIUS));
    const edgeRight = Math.min(-.62, ...right.map(box => box.min[0] - PLAYER_RADIUS));
    assert(edgeRight - edgeLeft >= 1.67 - 1e-10, `obstructed aisle at Z=${z}`);
  }
});

test('the recess between the end chairs stops at the table and allows backing out', () => {
  const leftChair = room.collision.find(box => box.id === 'chair-positive-z-01');
  const rightChair = room.collision.find(box => box.id === 'chair-positive-z-02');
  const left = leftChair.max[0] + PLAYER_RADIUS;
  const right = rightChair.min[0] - PLAYER_RADIUS;
  assert(Math.abs(right - left - .23) < 1e-10);
  const midpoint = (left + right) / 2;
  const front = tables.find(box => box.id === 'table-positive-z-east').min[2] - PLAYER_RADIUS;
  let position = { x: midpoint, z: 7.12 };
  for (let i = 0; i < 14; i++) {
    position = resolveMovement(position, { x: 0, z: .037 }, room.collision);
  }
  assert(position.z <= front && position.z > front - .037);
  for (let i = 0; i < 10; i++) {
    position = resolveMovement(position, { x: 0, z: -.037 }, room.collision);
  }
  assert(position.z < 7.12);
});

test('the final east desk clears the full D1 player-centre band', () => {
  const eastRun = tables.find(box => box.id === 'table-east-computer-run');
  const left = door.range[0] + PLAYER_RADIUS;
  const right = door.range[1] - PLAYER_RADIUS;
  assert(Math.abs(right - left - 1.05) < 1e-10);
  assert(left - (eastRun.max[2] + PLAYER_RADIUS) >= .09 - 1e-10);
  for (const z of [left, (left + right) / 2, right]) {
    const start = { x: door.plane - .06, z };
    const step = { x: .105, z: 0 };
    assert.deepEqual(resolveMovement(start, step, room.collision), { x: start.x + step.x, z });
  }
});
