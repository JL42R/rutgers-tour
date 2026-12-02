import test from 'node:test';
import assert from 'node:assert/strict';
import { InteractionTracker } from '../src/interaction-tracker.js';
import { TourCompletion, TOUR_COMPLETION_ACK_KEY } from '../src/tour-completion.js';

function setup(t, { saved = false, complete = false } = {}) {
  const data = new Map(saved ? [[TOUR_COMPLETION_ACK_KEY, '1']] : []);
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
  const handlers = {}; const button = { addEventListener(type, fn) { handlers['button:' + type] = fn; }, focus() { document.activeElement = this; } };
  const dialog = { open: false, addEventListener(type, fn) { handlers[type] = fn; }, showModal() { this.open = true; }, close() { this.open = false; handlers.close(); } };
  const app = { isConnected: true, focus() { document.activeElement = this; } }; const previous = globalThis.document;
  globalThis.document = { activeElement: app, getElementById() { return app; } }; t.after(() => { globalThis.document = previous; });
  const controls = { enabled: true, keys: new Set(['KeyW']), unlocked: 0, unlock() { this.unlocked++; } };
  const dialogue = { isOpen: false }, roomNavigation = { isOpen: false }, tracker = { isComplete: complete };
  const screen = new TourCompletion({ tracker, controls, dialogue, roomNavigation, dialog, button, storage });
  return { data, storage, controls, dialogue, roomNavigation, tracker, screen, dialog, button, handlers, app };
}

test('tracker completion excludes unavailable NPCs and requires at least one required NPC', () => {
  const tracker = Object.create(InteractionTracker.prototype);
  tracker.npcIds = new Set(); tracker.completedNpcIds = new Set(); assert.equal(tracker.isComplete, false);
  tracker.npcIds = new Set(['a', 'b']); tracker.completedNpcIds = new Set(['a', 'unavailable']); assert.equal(tracker.isComplete, false);
  tracker.completedNpcIds.add('b'); assert.equal(tracker.isComplete, true);
});

test('screen waits for final dialogue and modal conflicts, freezes input, and restores focus', t => {
  const s = setup(t); s.screen.update(); assert.equal(s.dialog.open, false);
  s.tracker.isComplete = true; s.dialogue.isOpen = true; s.screen.update(); assert.equal(s.dialog.open, false);
  s.dialogue.isOpen = false; s.roomNavigation.isOpen = true; s.screen.update(); assert.equal(s.dialog.open, false);
  s.roomNavigation.isOpen = false; s.screen.update({ switching: true }); s.screen.update({ ready: false }); assert.equal(s.dialog.open, false);
  s.screen.update(); assert.equal(s.dialog.open, true); assert.equal(s.controls.enabled, false); assert.equal(s.controls.keys.size, 0);
  assert.equal(s.controls.unlocked, 1); assert.equal(document.activeElement, s.button);
  s.handlers['button:click'](); assert.equal(s.dialog.open, false); assert.equal(s.controls.enabled, true); assert.equal(document.activeElement, s.app);
  assert.equal(s.data.get(TOUR_COMPLETION_ACK_KEY), '1'); s.screen.update(); assert.equal(s.dialog.open, false);
});

test('saved completion migrates once, acknowledgement survives reload, and reset permits recompletion', t => {
  const s = setup(t, { complete: true }); s.screen.update(); assert.equal(s.dialog.open, true);
  s.dialog.close(); assert.equal(s.data.get(TOUR_COMPLETION_ACK_KEY), '1');
  const next = new TourCompletion({ tracker: s.tracker, controls: s.controls, dialogue: s.dialogue, roomNavigation: s.roomNavigation, dialog: s.dialog, button: s.button, storage: s.storage });
  next.update(); assert.equal(s.dialog.open, false); next.reset(); assert.equal(s.data.has(TOUR_COMPLETION_ACK_KEY), false);
  s.tracker.isComplete = false; next.update(); assert.equal(s.dialog.open, false);
  s.tracker.isComplete = true; next.update(); assert.equal(s.dialog.open, true);
});

test('saved acknowledgement prevents reopening and Escape uses the native dialog close path', t => {
  const s = setup(t, { saved: true, complete: true }); s.screen.update(); assert.equal(s.dialog.open, false);
  s.screen.reset(); s.screen.update(); assert.equal(s.dialog.open, true);
  s.dialog.close(); assert.equal(s.controls.enabled, true); assert.equal(s.data.get(TOUR_COMPLETION_ACK_KEY), '1');
});
import { readFileSync } from 'node:fs';
test('completion markup uses a responsive native dialog and reduced-motion confetti', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<dialog id="tour-completion" aria-labelledby="tour-completion-title" aria-describedby="tour-completion-description">/);
  assert.match(html, /width: min\(480px, calc\(100% - 32px\)\)/);
  assert.match(html, /@media \(prefers-reduced-motion: reduce\).*?#tour-completion-confetti/s);
  assert.match(html, /id="tour-completion-continue" type="button">Continue Exploring/);
  assert.match(html, /id="tour-completion-confetti" aria-hidden="true"/);
});
test('confetti starts after opening, uses four colors, and removes particles on end and close', t => {
  const s = setup(t, { complete: true });
  const oldWindow = globalThis.window; globalThis.window = { matchMedia: () => ({ matches: false }) };
  t.after(() => { globalThis.window = oldWindow; });
  const container = { children: [], replaceChildren() { this.children = []; }, appendChild(el) { this.children.push(el); } };
  document.createElement = () => ({ style: { values: {}, setProperty(k, v) { this.values[k] = v; } },
    handlers: {}, addEventListener(name, fn) { this.handlers[name] = fn; },
    remove() { container.children.splice(container.children.indexOf(this), 1); } });
  s.screen.confetti = container; s.screen.update();
  assert.equal(s.dialog.open, true); assert.equal(container.children.length, 40);
  assert.deepEqual(new Set(container.children.map(p => p.style.values['--color'])), new Set(['#CC0033', '#ffffff', '#d4af37', '#c0c0c0']));
  container.children[0].handlers.animationend(); assert.equal(container.children.length, 39);
  s.dialog.close(); assert.equal(container.children.length, 0); assert.equal(s.screen.confettiTimer, null);
});

test('reduced motion does not create confetti particles', t => {
  const s = setup(t, { complete: true });
  const oldWindow = globalThis.window; globalThis.window = { matchMedia: () => ({ matches: true }) };
  t.after(() => { globalThis.window = oldWindow; });
  let created = 0; document.createElement = () => { created++; throw new Error('Unexpected particle'); };
  const container = { replaceChildren() {}, appendChild() {} }; s.screen.confetti = container;
  s.screen.update(); assert.equal(s.dialog.open, true); assert.equal(created, 0); assert.equal(s.screen.confettiTimer, null);
  s.dialog.close();
});
