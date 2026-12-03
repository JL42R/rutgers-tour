import * as THREE from 'three';
import { PLAYER_RADIUS } from './collision.js';
import { parseEquipmentDrafts, draftFromSamples, assertDraftClearance } from './equipment-drafts.js';

export function createEquipmentEditor({ camera, controls, zones, dialogue }) {
  const showCalibrationTools = import.meta.env?.DEV === true;
  const panel = document.createElement('details');
  panel.style.cssText = 'position:fixed;top:8px;left:8px;z-index:5;width:min(410px,90vw);max-height:75vh;overflow:auto;background:#17171f;color:white;padding:12px;font:14px system-ui;';
  panel.innerHTML = `
    <summary>Equipment drafts (debug only)</summary>
    <p>Draft previews are amber. Press P twice near opposite corners,
    then create a draft. Samples are player centres, not equipment surfaces.</p>
    ${showCalibrationTools ? `
      <div role="group" aria-label="Collision overlays">
        <button data-overlay="equipment-chairs" type="button">Toggle chairs (cyan)</button>
        <button data-overlay="equipment-tables" type="button">Toggle tables (orange)</button>
        <button data-overlay="equipment-adjusted-walls" type="button">Toggle adjusted walls (blue)</button>
        <button data-overlay="equipment-original-walls" type="button">Toggle original walls (purple)</button>
        <button data-overlay="equipment-d1-clearance" type="button">Toggle D1 clearance (green)</button>
      </div>
      <button data-chair-details type="button">Inspect chair bounds</button>
      <button data-table-details type="button">Inspect table bounds</button>
      <button data-wall-details type="button">Inspect wall insets</button>
      <button data-npc-ranges type="button">Toggle NPC range overlay</button>
      <pre data-chair-bounds style="white-space:pre-wrap" hidden></pre>
      <pre data-table-bounds style="white-space:pre-wrap" hidden></pre>
      <pre data-wall-insets style="white-space:pre-wrap" hidden></pre>
    ` : ''}
    <label>Box ID <input data-id value="" placeholder="e.g. bambu-bench"></label>
    <label>Measured height (m) <input data-height type="number" min="0" step="0.01"></label>
    <p data-samples>No samples recorded this visit.</p>
    <button data-create type="button">Draft from last two P samples</button>
    <label style="display:block">Draft boxes (world metres)
      <textarea data-boxes rows="9" spellcheck="false" style="width:100%;box-sizing:border-box">[]</textarea>
    </label>
    <p>Edit min/max to match measured faces. Keep one box per continuous bench.
    The outline marks the physical box. Movement adds 0.35 m clearance.</p>
    <button data-apply type="button">Apply visual preview</button>
    <label><input data-collide type="checkbox"> Test draft collisions</label>
    <button data-export type="button">Download drafts and samples</button>
    <p data-status role="status">No drafts applied this visit.</p>`;
  document.body.appendChild(panel);
  const find = (selector) => panel.querySelector(selector);
  const editor = find('[data-boxes]');
  const collide = find('[data-collide]');
  const status = find('[data-status]');
  const samples = [];
  let applied = [];
  const key = 'rutgers-printing-room-equipment-drafts-v1';
  try { editor.value = localStorage.getItem(key) ?? '[]'; } catch { /* Storage may be disabled. */ }

  // Editing must not feed WASD/E/number shortcuts to the tour underneath.
  for (const type of ['keydown', 'keyup']) panel.addEventListener(type, (event) => event.stopPropagation());
  panel.addEventListener('focusin', () => {
    controls.keys.clear();
    controls.unlock();
  });
  panel.addEventListener('toggle', () => controls.keys.clear());
  const run = (operation) => {
    try {
      if (zones.current?.id !== 'printing-room' || dialogue.isOpen || !controls.enabled) {
        throw new Error('Close dialogue and enter the printing room first.');
      }
      operation();
    } catch (error) { status.textContent = error.message; }
  };
  if (showCalibrationTools) {
    for (const button of panel.querySelectorAll('[data-overlay]')) {
      button.addEventListener('click', () => run(() => {
        const overlay = zones.currentGroup.getObjectByName(button.dataset.overlay);
        if (!overlay) throw new Error('This overlay is unavailable in the current room.');
        overlay.visible = !overlay.visible;
        status.textContent = `${button.textContent.slice('Toggle '.length)} ${overlay.visible ? 'shown' : 'hidden'}.`;
      }));
    }
    find('[data-wall-details]').addEventListener('click', () => run(() => {
      const insets = find('[data-wall-insets]');
      const walls = zones.current.collision.filter(box => box.wallInset);
      const descriptions = walls.map(box => {
        const { axis, face, original } = box.wallInset;
        const updated = box[face][axis === 'x' ? 0 : 2];
        return `${box.id}\n${axis.toUpperCase()} ${original.toFixed(3)} → ${updated.toFixed(3)} m · ${(Math.abs(updated - original) * 100).toFixed(0)} cm inward`;
      });
      const door = zones.current.transitions.find(transition => transition.id === 'hallway-door');
      if (door) {
        const min = door.range[0] + PLAYER_RADIUS;
        const max = door.range[1] - PLAYER_RADIUS;
        descriptions.push(`D1 opening: ${(door.range[1] - door.range[0]).toFixed(2)} m\nPlayer centre: Z ${min.toFixed(2)}–${max.toFixed(2)} m (${(max - min).toFixed(2)} m wide)`);
      }
      insets.textContent = descriptions.join('\n\n');
      insets.hidden = !insets.hidden;
      status.textContent = insets.hidden ? 'Wall measurements hidden.' : 'Wall measurements shown.';
    }));
    for (const kind of ['chair', 'table']) {
      find(`[data-${kind}-details]`).addEventListener('click', () => run(() => {
        const bounds = find(`[data-${kind}-bounds]`);
        const boxes = zones.current.collision.filter(box => box.id?.startsWith(`${kind}-`));
        const measurements = boxes.map(({ id, min, max }) => {
          const dimensions = max.map((value, axis) => (value - min[axis]).toFixed(2));
          return `${id}\n[${min.join(', ')}] → [${max.join(', ')}]\n${dimensions.join(' × ')} m (X × Y × Z)`;
        });
        if (kind === 'table') measurements.unshift('Axis-aligned. No extra padding beyond the 0.35 m player radius.');
        bounds.textContent = measurements.join('\n\n');
        bounds.hidden = !bounds.hidden;
        status.textContent = bounds.hidden ? 'Measurements hidden.' : `${boxes.length} ${kind} measurements shown.`;
      }));
    }
    find('[data-npc-ranges]').addEventListener('click', () => run(() => {
      const existing = zones.currentGroup.getObjectByName('equipment-npc-ranges');
      if (existing) {
        existing.visible = !existing.visible;
      } else {
        const rings = new THREE.Group();
        rings.name = 'equipment-npc-ranges';
        const material = new THREE.MeshBasicMaterial({ color: 0xfbea72, transparent: true, opacity: 0.65,
          depthTest: false, depthWrite: false, side: THREE.DoubleSide });
        for (const npc of zones.current.npcs) {
          const radius = npc.radius ?? 2;
          const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.02, radius, 60), material);
          ring.position.set(npc.position[0], 0.02, npc.position[2]);
          ring.rotation.x = -Math.PI / 2;
          ring.renderOrder = 1;
          ring.name = npc.id;
          rings.add(ring);
        }
        zones.currentGroup.add(rings);
      }
      status.textContent = existing && !existing.visible ? 'NPC ranges hidden.'
        : 'Yellow rings show NPC distance limits. Face the NPC to interact.';
    }));
  }
  find('[data-create]').addEventListener('click', () => run(() => {
    if (samples.length < 2) throw new Error('Record two P samples first.');
    const draft = draftFromSamples(find('[data-id]').value.trim(), samples.at(-2), samples.at(-1),
      Number(find('[data-height]').value));
    const boxes = parseEquipmentDrafts(editor.value);
    editor.value = JSON.stringify(parseEquipmentDrafts(JSON.stringify([...boxes, draft])), null, 2);
    status.textContent = 'Draft created in editor. Correct observation-point offsets, then apply preview.';
  }));
  find('[data-apply]').addEventListener('click', () => run(() => {
    const boxes = parseEquipmentDrafts(editor.value);
    zones.setEquipmentDrafts(boxes, false);
    applied = boxes;
    collide.checked = false;
    try { localStorage.setItem(key, JSON.stringify(boxes)); } catch { /* Download remains available. */ }
    status.textContent = `${boxes.length} amber drafts shown. Collisions OFF. Saved locally when storage is available.`;
  }));
  collide.addEventListener('change', () => {
    const enable = collide.checked;
    collide.checked = false;
    // Recovery must work even during dialogue or after stepping into the hallway.
    if (!enable) {
      zones.testEquipmentCollisions = false;
      status.textContent = 'Draft collisions OFF.';
      return;
    }
    run(() => {
      if (enable) assertDraftClearance(applied, zones.current, camera.position);
      zones.setEquipmentDrafts(applied, enable);
      collide.checked = enable;
      status.textContent = enable
        ? 'Draft collisions ON. Manually check the aisle, every NPC, sliding, and doorway. Uncheck to recover.'
        : 'Draft collisions OFF.';
    });
  });
  find('[data-export]').addEventListener('click', () => {
    try {
      const data = { zone: 'printing-room', coordinateSystem: 'hallway-aligned world metres',
        verified: false, boxes: parseEquipmentDrafts(editor.value), samples };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'printing-room-equipment-drafts.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Downloaded unverified drafts and this visit’s samples.';
    } catch (error) { status.textContent = error.message; }
  });
  return (sample) => {
    samples.push(sample);
    find('[data-samples]').textContent = `${samples.length} samples recorded. Last: X=${sample.x.toFixed(3)}, Z=${sample.z.toFixed(3)}.`;
  };
}
