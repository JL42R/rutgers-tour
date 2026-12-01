// Acknowledgement is separate from the tracker so saved progress is never rewritten.
export const TOUR_COMPLETION_ACK_KEY = 'rutgers-tour.completion-acknowledged';

export class TourCompletion {
  constructor({ tracker, controls, dialogue, roomNavigation, dialog, button, storage, confetti = null }) {
    Object.assign(this, { tracker, controls, dialogue, roomNavigation, dialog, button, storage, confetti });
    this.acknowledged = false;
    try { this.acknowledged = storage.getItem(TOUR_COMPLETION_ACK_KEY) === '1'; }
    catch (error) { console.warn('Could not load completion acknowledgement:', error); }
    button.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => this.closed());
  }
  get isOpen() { return this.dialog.open; }
  update({ ready = true, switching = false } = {}) {
    if (!ready || switching || this.isOpen || this.acknowledged || !this.tracker.isComplete ||
        this.dialogue.isOpen || this.roomNavigation.isOpen || !this.controls.enabled) return;
    this.previousFocus = document.activeElement;
    this.controls.enabled = false;
    this.controls.keys.clear();
    this.controls.unlock();
    this.dialog.showModal();
    this.startConfetti();
    this.button.focus({ preventScroll: true });
  }
  startConfetti() {
    this.clearConfetti();
    if (!this.confetti || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#CC0033', '#ffffff', '#d4af37', '#c0c0c0'];
    for (let i = 0; i < 40; i++) {
      const particle = document.createElement('span');
      particle.className = 'tour-confetti-piece';
      particle.style.setProperty('--x', `${(i * 37 % 97) + 1}%`);
      particle.style.setProperty('--drift', `${(i % 7 - 3) * 12}px`);
      particle.style.setProperty('--color', colors[i % colors.length]);
      particle.style.animationDelay = `${(i % 8) * 0.045}s`;
      particle.addEventListener('animationend', () => particle.remove(), { once: true });
      this.confetti.appendChild(particle);
    }
    // Also clean up if the animation is interrupted or the browser suppresses it.
    this.confettiTimer = setTimeout(() => this.clearConfetti(), 3000);
  }
  clearConfetti() {
    if (this.confettiTimer) clearTimeout(this.confettiTimer);
    this.confettiTimer = null;
    this.confetti?.replaceChildren();
  }
  closed() {
    this.clearConfetti();
    this.acknowledged = true;
    try { this.storage.setItem(TOUR_COMPLETION_ACK_KEY, '1'); }
    catch (error) { console.warn('Could not save completion acknowledgement:', error); }
    this.controls.keys.clear();
    this.controls.enabled = !this.dialogue.isOpen && !this.roomNavigation.isOpen;
    const target = this.previousFocus?.isConnected ? this.previousFocus : document.getElementById('app');
    this.previousFocus = null;
    target?.focus({ preventScroll: true });
  }
  reset() {
    this.acknowledged = false;
    try { this.storage.removeItem(TOUR_COMPLETION_ACK_KEY); }
    catch (error) { console.warn('Could not clear completion acknowledgement:', error); }
  }
}
