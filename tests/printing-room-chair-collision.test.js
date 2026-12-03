import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PLAYER_RADIUS, resolveMovement } from '../src/collision.js';
import { PlayerControls } from '../src/controls.js';

const { zones } = JSON.parse(readFileSync(new URL('../public/zones.json', import.meta.url)));
const printingRoom = zones.find(zone => zone.id === 'printing-room');
const chairs = printingRoom.collision.filter(box => box.id?.startsWith('chair-'));
const doorway = printingRoom.transitions.find(door => door.id === 'hallway-door');
const center = (box, axis) => (box.min[axis] + box.max[axis]) / 2;

test('18 separate chair bounds preserve the structural wall count and clear both D1 jambs', () => {
  assert.equal(chairs.length, 18);
  assert.equal(new Set(chairs.map(box => box.id)).size, 18);
  assert.equal(printingRoom.collision.filter(box => box.wallInset).length, 5);
  assert.equal(printingRoom.debugCollision, false);
  for (const box of chairs) {
    assert.match(box.id, /^chair-(positive|negative)-[xz]-\d{2}$/);
    assert.equal(box.min[1], 0);
    assert(box.max[1] > 0.85 && box.max[1] < 1.15, box.id);
    for (const axis of [0, 2]) {
      const size = box.max[axis] - box.min[axis];
      assert(size > 0.5 && size < 0.75, `${box.id} has a compact footprint`);
    }
  }
  for (const z of [5.15, 5.675, 6.20]) {
    const inside = { x: doorway.plane - 0.5, z };
    const step = { x: 0.6, z: 0 };
    assert.deepEqual(resolveMovement(inside, step, printingRoom.collision), { x: inside.x + 0.6, z });
  }
});

test('each chair blocks all four faces and lets tangential motion slide past a corner', () => {
  for (const box of chairs) {
    const [x, z] = [center(box, 0), center(box, 2)];
    const sides = [
      [{ x: box.min[0] - PLAYER_RADIUS - .02, z }, { x: .09, z: .05 }, 'x'],
      [{ x: box.max[0] + PLAYER_RADIUS + .02, z }, { x: -.09, z: .05 }, 'x'],
      [{ x, z: box.min[2] - PLAYER_RADIUS - .02 }, { x: .05, z: .09 }, 'z'],
      [{ x, z: box.max[2] + PLAYER_RADIUS + .02 }, { x: .05, z: -.09 }, 'z'],
    ];
    for (const [start, step, normal] of sides) {
      const tangent = normal === 'x' ? 'z' : 'x';
      const direct = { x: 0, z: 0, [normal]: step[normal] };
      assert.deepEqual(resolveMovement(start, direct, [box]), start, box.id);
      const result = resolveMovement(start, step, [box]);
      assert.equal(result[normal], start[normal], box.id);
      assert.equal(result[tangent], start[tangent] + step[tangent], box.id);
    }
    const corner = { x: box.min[0] - PLAYER_RADIUS - .02, z: box.min[2] - PLAYER_RADIUS - .02 };
    assert.deepEqual(resolveMovement(corner, { x: .075, z: .075 }, [box]), { x: corner.x + .075, z: corner.z }, box.id);
  }
});

function walkTo(controls, x, z, touch) {
  const position = controls.camera.position;
  const dx = x - position.x, dz = z - position.z;
  const distance = Math.hypot(dx, dz);
  const frames = Math.max(1, Math.ceil(distance / .08));
  controls.yaw = Math.atan2(-dx, -dz);
  for (let i = 0; i < frames; i++) {
    controls.update(distance / (frames * 2.2 * (touch ? .8 : 1)), printingRoom.collision, printingRoom);
  }
  assert(Math.hypot(position.x - x, position.z - z) < 1e-8, `route is clear to ${x}, ${z}`);
}

for (const touch of [false, true]) {
  test(`${touch ? 'joystick' : 'keyboard'} can take the aisle from D1 to every printing-room NPC and back`, () => {
    for (const npc of printingRoom.npcs) {
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(doorway.plane - .03, 1.65, 5.675);
      const controls = Object.assign(Object.create(PlayerControls.prototype), {
        camera, enabled: true, keys: new Set(touch ? [] : ['KeyW']), yaw: 0, pitch: 0,
        touchNavigation: touch ? { x: 0, forward: .8 } : undefined,
      });
      const approachX = npc.position[0] < -2 ? -2.55 : -2.10;
      // Approach the end workstation from the aisle side of its adjacent chair.
      const approachZ = Math.max(npc.position[2], -2.50);
      walkTo(controls, -2.45, 5.675, touch);
      walkTo(controls, -2.45, approachZ, touch);
      walkTo(controls, approachX, approachZ, touch);
      assert(Math.hypot(camera.position.x - npc.position[0], camera.position.z - npc.position[2]) < npc.radius, npc.id);
      walkTo(controls, -2.45, approachZ, touch);
      walkTo(controls, -2.45, 5.675, touch);
      walkTo(controls, doorway.plane - .03, 5.675, touch);
    }
  });
}

test('the aisle-side route around the last chair reaches the D1 left jamb', () => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(-1.45, 1.65, 4.79);
  const controls = Object.assign(Object.create(PlayerControls.prototype), {
    camera, enabled: true, keys: new Set(['KeyW']), yaw: 0, pitch: 0,
  });
  walkTo(controls, -1.45, 5.151, false);
  walkTo(controls, doorway.plane - .002, 5.151, false);
  walkTo(controls, doorway.plane + .002, 5.151, false);
});

for (const [id, axis, face, original, inset, station] of [
  ['wall-negative-x', 'x', 'max', -4.626261595394246, .08, -.40],
  ['wall-positive-x-low-z', 'x', 'min', -.267621595, .05, -1.49],
  ['wall-positive-x-high-z', 'x', 'min', -.267621595, .10, 6.98],
  ['wall-positive-z', 'z', 'min', 8.589925058011657, .22, -2.04],
  ['wall-negative-z', 'z', 'max', -3.845914941988344, .05, -3.34],
]) {
  test(`${id} stops before the old wall limit and allows tangential sliding`, () => {
    const box = printingRoom.collision.find(candidate => candidate.id === id);
    assert.deepEqual(box.wallInset, { axis, face, original });
    const inward = face === 'max' ? 1 : -1;
    const updated = box[face][axis === 'x' ? 0 : 2];
    assert(Math.abs(updated - original - inward * inset) < 1e-10);
    assert.equal(PLAYER_RADIUS, .35);
    const contact = updated + inward * PLAYER_RADIUS;
    const across = axis === 'x' ? 'z' : 'x';
    const start = { [axis]: contact + inward * .02, [across]: station };
    const step = { [axis]: -inward * .09, [across]: .04 };
    // The workspace tables now guard several of these wall-side probe points.
    // Exercise the calibrated structural faces separately from the new furniture.
    const walls = printingRoom.collision.filter(candidate => candidate.wallInset);
    const next = resolveMovement(start, step, walls);
    assert.equal(next[axis], start[axis]);
    assert.equal(next[across], start[across] + .04);
  });
}

test('adjoining inset walls block diagonal clipping at the room corners', () => {
  const walls = printingRoom.collision.filter(box => box.wallInset);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const xWall = walls.find(box => box.id === (sx < 0 ? 'wall-negative-x'
        : sz < 0 ? 'wall-positive-x-low-z' : 'wall-positive-x-high-z'));
      const zWall = walls.find(box => box.id === (sz < 0 ? 'wall-negative-z' : 'wall-positive-z'));
      const start = { x: xWall[sx < 0 ? 'max' : 'min'][0] - sx * (PLAYER_RADIUS + .015),
        z: zWall[sz < 0 ? 'max' : 'min'][2] - sz * (PLAYER_RADIUS + .015) };
      assert.deepEqual(resolveMovement(start, { x: sx * .075, z: sz * .075 }, walls), start);
    }
  }
});
