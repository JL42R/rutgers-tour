import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TourFeedback, FEEDBACK_FORM_EMBED_URL } from '../src/tour-feedback.js';

function setup(t) {
  const previous = globalThis.document; const progress = new Map([['rutgers-tour.completed-npc-ids', '["one"]']]);
  const events = {}; const app = { isConnected: true, focus() { document.activeElement = this; } };
  globalThis.document = { activeElement: app }; t.after(() => { globalThis.document = previous; });
  const element = name => ({ disabled: false, isConnected: true, addEventListener(type, fn) { events[`${name}:${type}`] = fn; }, focus() { if (!this.disabled) document.activeElement = this; } });
  const openButton = element('open'), closeButton = element('close');
  const dialog = { ...element('dialog'), open: false, showModal() { this.open = true; }, close() { this.open = false; events['dialog:close'](); } };
  const frame = { attrs: {}, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; } };
  const controls = { enabled: true, keys: new Set(['KeyW']), unlocks: 0, unlock() { this.unlocks++; } };
  const dialogue = { isOpen: false }, roomNavigation = { isOpen: false }, tourCompletion = { isOpen: false }, switching = { value: false };
  const feedback = new TourFeedback({ controls, dialogue, roomNavigation, tourCompletion, dialog, openButton, closeButton, frame, isSwitching: () => switching.value });
  return { events, progress, app, openButton, closeButton, dialog, frame, controls, dialogue, roomNavigation, tourCompletion, switching, feedback };
}

test('feedback opens on demand, freezes input, preserves progress, and restores focus without pointer lock', t => {
  const s = setup(t); s.feedback.update(); assert.equal(s.openButton.disabled, false); assert.equal(s.frame.getAttribute('src'), null);
  s.openButton.focus(); s.events['open:click'](); assert.equal(s.dialog.open, true); assert.equal(s.frame.getAttribute('src'), FEEDBACK_FORM_EMBED_URL);
  assert.equal(s.controls.enabled, false); assert.equal(s.controls.keys.size, 0); assert.equal(s.controls.unlocks, 1); assert.equal(document.activeElement, s.closeButton);
  s.feedback.update(); assert.equal(s.openButton.disabled, true); s.events['close:click']();
  assert.equal(s.dialog.open, false); assert.equal(s.controls.enabled, true); assert.equal(document.activeElement, s.openButton);
  assert.equal(s.controls.unlocks, 1); assert.equal(s.progress.get('rutgers-tour.completed-npc-ids'), '["one"]');
  s.feedback.open(); assert.equal(s.dialog.open, true); s.dialog.close(); assert.equal(s.controls.enabled, true);
});

test('feedback refuses to open during dialogue, room selector, completion, switching, or disabled controls', t => {
  const s = setup(t);
  for (const blocker of [s.dialogue, s.roomNavigation, s.tourCompletion]) {
    blocker.isOpen = true; s.feedback.update(); assert.equal(s.openButton.disabled, true); s.feedback.open(); assert.equal(s.dialog.open, false); blocker.isOpen = false;
  }
  s.switching.value = true; s.feedback.update(); s.feedback.open(); assert.equal(s.dialog.open, false);
  s.switching.value = false; s.controls.enabled = false; s.feedback.open(); assert.equal(s.dialog.open, false);
  s.controls.enabled = true; s.feedback.update(); assert.equal(s.openButton.disabled, false);
});

test('feedback markup has the approved form, fallback, accessible controls, and responsive layout', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="feedback-open"[^>]*aria-haspopup="dialog"/);
  assert.match(html, /<dialog id="tour-feedback" aria-labelledby="feedback-title" aria-describedby="feedback-description">/);
  assert.match(html, /<iframe id="feedback-frame" title="Rutgers ISE Virtual Tour feedback form"/);
  assert.match(html, /id="feedback-close"[^>]*>Close<\/button>/);
  const href = html.match(/id="feedback-external" href="([^"]+)"/)[1];
  assert.equal(href, FEEDBACK_FORM_EMBED_URL.replace('?embedded=true', ''));
  assert.match(html, /id="feedback-external"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.match(html, /#tour-feedback[^\n]*100dvh/); assert.match(html, /#feedback-frame[^\n]*flex: 1 1 auto/);
  assert.match(html, /body\[data-touch-navigation\] #feedback-open[^\n]*top:/);
  assert.match(html, /#feedback-open \{[^\n]*right: 16px; bottom: 16px;[^\n]*font-size: 13px/);
  assert.match(html, /body:has\(#dialogue\.open\) #feedback-open \{ display: none; \}/);
  assert.match(html, /body\[data-touch-navigation\]:has\(#room-direction:not\(\[hidden\]\)\) #feedback-open/);
  assert.match(html, /body\[data-touch-navigation\] #feedback-open[^\n]*min-height: 44px/);
  assert.doesNotMatch(html, /height="1382"/);
});
