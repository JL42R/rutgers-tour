// The form is hosted by Google; this module does not read or store responses.
export const FEEDBACK_FORM_EMBED_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe4VgsnIxhG7Z7ryhdo3Dw5nEzUp1sderpEH_vIFgWrW-bKUw/viewform?embedded=true';

export class TourFeedback {
  constructor({ controls, dialogue, roomNavigation, tourCompletion, dialog, openButton, closeButton, frame, isSwitching }) {
    Object.assign(this, { controls, dialogue, roomNavigation, tourCompletion, dialog, openButton, closeButton, frame, isSwitching });
    openButton.addEventListener('click', () => this.open());
    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => this.closed());
  }
  get isOpen() { return this.dialog.open; }
  get blocked() {
    return this.dialogue.isOpen || this.roomNavigation.isOpen || this.tourCompletion.isOpen || this.isSwitching() || !this.controls.enabled;
  }
  update() {
    this.openButton.disabled = this.isOpen || this.blocked;
  }
  open() {
    if (this.isOpen || this.blocked) return;
    this.previousFocus = document.activeElement;
    this.controls.enabled = false;
    this.controls.keys.clear();
    this.controls.unlock();
    if (!this.frame.getAttribute('src')) this.frame.setAttribute('src', FEEDBACK_FORM_EMBED_URL);
    this.dialog.showModal();
    this.closeButton.focus({ preventScroll: true });
  }
  closed() {
    this.controls.keys.clear();
    this.controls.enabled = !this.dialogue.isOpen && !this.roomNavigation.isOpen && !this.tourCompletion.isOpen && !this.isSwitching();
    this.openButton.disabled = this.blocked;
    const target = this.previousFocus?.isConnected ? this.previousFocus : this.openButton;
    this.previousFocus = null;
    target?.focus({ preventScroll: true });
  }
}
