// dialogue.js — the conversation UI. Dialogue lives in JSON files
// (public/dialogue/*.json) as a set of named "nodes". Each node has text
// and either choices (branching), a "next" node, or "end": true.
// The UI is plain HTML, so keyboards and screen readers work for free.
// Press number keys 1-9 to pick a choice, or Escape to close.

import { isComingSoon } from './npc-availability.js';

export class Dialogue {
  constructor() {
    this.el = document.getElementById('dialogue');
    this.nameEl = document.getElementById('dlg-name');
    this.textEl = document.getElementById('dlg-text');
    this.choicesEl = document.getElementById('dlg-choices');
    this.portraitEl = document.getElementById('dlg-portrait');
    this.narrationButton = document.getElementById('dlg-narration');
    this.narrationStateEl = document.getElementById('dlg-narration-state');
    this.guideContextEl = document.getElementById('dlg-guide-context');
    this.touchCloseButton = document.getElementById('dlg-touch-close');
    this.touchCloseButton?.addEventListener('click', () => this.dismiss());
    this.narrationSupported = !!window.speechSynthesis &&
      typeof window.SpeechSynthesisUtterance === 'function';
    this.narrationEnabled = false; // opt-in; remembered only until the page reloads
    this.currentText = '';
    this.currentUtterance = null;
    this.cache = new Map(); // dialogue files fetched once, reused after
    this.questionProviders = new Map();
    this.guideStops = new Map();
    this.activeQuestionProvider = null;
    this.aiRequestVersion = 0;
    this.data = null;
    this.isOpen = false;
    this.currentNodeId = null;
    this.aiReturnNodeId = null;
    this.aiMode = false;
    this.aiSubmitting = false;
    this.choiceShortcutsEnabled = true;
    this.previouslyFocused = null;
    this.activeNpcId = null;
    this.completionEligible = false;
    this.completedNpcIds = new Set();
    this.onOpen = null;   // main.js hooks these to pause/resume movement
    this.onClose = null;
    this.onComplete = null;

    this.narrationButton.disabled = !this.narrationSupported;
    this.narrationButton.setAttribute('aria-pressed', String(this.narrationEnabled));
    this.narrationStateEl.textContent = this.narrationSupported ? 'Off' : 'Unavailable in this browser';

    this.narrationButton.addEventListener('click', () => {
      if (!this.narrationSupported) return;
      this.narrationEnabled = !this.narrationEnabled;
      this.narrationButton.setAttribute('aria-pressed', String(this.narrationEnabled));
      this.narrationStateEl.textContent = this.narrationEnabled ? 'On' : 'Off';
      if (this.narrationEnabled) this.speakCurrentText();
      else this.stopNarration();
    });

    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        this.dismiss();
        return;
      }
      if (e.key === 'Tab') {
        const controls = this.getFocusableControls();
        if (!controls.length) {
          e.preventDefault();
          return;
        }

        const first = controls[0];
        const last = controls[controls.length - 1];
        const activeIndex = controls.indexOf(document.activeElement);
        if (activeIndex === -1) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
          return;
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
          return;
        }
      }
      const n = parseInt(e.key, 10);
      if (this.choiceShortcutsEnabled && n >= 1 && n <= 9) {
        this.choicesEl.children[n - 1]?.click();
      }
    });
  }

  getFocusableControls() {
    const candidates = this.el.querySelectorAll(
      'button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])'
    );
    return [...candidates].filter((element) => {
      if (!(element instanceof HTMLElement) || element.matches(':disabled')) return false;
      if (element.hidden || element.getAttribute('aria-hidden') === 'true') return false;
      const style = window.getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
    });
  }

  isAppropriateFocusTarget(element) {
    if (!(element instanceof HTMLElement) || !element.isConnected) return false;
    if (element === document.body || element === document.documentElement) return false;
    if (this.el.contains(element) || element.matches(':disabled')) return false;
    if (element.hidden || element.getAttribute('aria-hidden') === 'true') return false;

    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;

    const nativeFocusable = element.matches(
      'button, input, select, textarea, a[href], area[href], iframe, object, embed'
    );
    return nativeFocusable || element.isContentEditable || element.hasAttribute('tabindex');
  }

  registerQuestionProvider(npcId, provider) {
    if (typeof npcId !== 'string' || !npcId.trim() || provider?.npcId !== npcId ||
        typeof provider.ask !== 'function' || typeof provider.reset !== 'function') {
      throw new TypeError('Question providers require a matching NPC ID, ask and reset.');
    }
    this.questionProviders.set(npcId, provider);
  }

  registerTourQuestionProvider(provider, zones) {
    this.tourQuestionProvider = provider;
    this.guideStops = new Map(zones.flatMap(zone => (zone.npcs ?? []).map(npc => [
      npc.id, { zoneId: zone.id, zoneLabel: zone.label ?? zone.id },
    ])));
  }

  async start(npc, options = {}) {
    this.resetCompletionState();
    this.resetAIState();
    this.activeQuestionProvider = null;
    this.activeTourGuideStop = null;
    this.currentNodeId = null;
    const startVersion = this.aiRequestVersion;
    if (!this.cache.has(npc.dialogueFile)) {
      const res = await fetch(npc.dialogueFile);
      if (!res.ok) {
        console.error(`Missing dialogue file: ${npc.dialogueFile}`);
        return;
      }
      this.cache.set(npc.dialogueFile, await res.json());
    }
    if (this.aiRequestVersion !== startVersion) return;
    this.data = this.cache.get(npc.dialogueFile);
    this.activeNpcId = npc.id ?? null;
    this.activeNpcComingSoon = isComingSoon(npc);
    this.initialWelcome = options.initialWelcome === true;
    if (options.allowQuestionProvider !== false) {
      const stop = this.guideStops.get(this.activeNpcId);
      this.activeQuestionProvider = this.questionProviders.get(this.activeNpcId)
        ?? (stop ? this.tourQuestionProvider : null);
      if (this.activeQuestionProvider && this.activeQuestionProvider === this.tourQuestionProvider) {
        this.activeTourGuideStop = stop;
      }
      this.activeQuestionProvider?.reset();
    }

    this.scriptedNpcName = this.data.name ?? npc.name ?? 'Guide';
    this.nameEl.textContent = this.scriptedNpcName;
    this.portraitEl.innerHTML = '';
    if (npc.portrait) {
      const img = document.createElement('img');
      img.src = npc.portrait;
      img.alt = '';
      this.portraitEl.appendChild(img);
    } else {
      this.portraitEl.textContent = (this.nameEl.textContent)[0].toUpperCase();
    }

    this.previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    this.isOpen = true;
    this.el.classList.add('open');
    this.onOpen?.();
    this.showNode('start');
  }

  scriptedText(node) {
    return node.touchText && document.body.hasAttribute('data-touch-navigation') ? node.touchText : node.text;
  }

  refreshControlInstructions() {
    if (!this.isOpen || this.aiMode) return;
    const node = this.data?.nodes[this.currentNodeId];
    if (!node?.touchText) return;
    const text = this.scriptedText(node);
    if (text === this.currentText) return;
    this.textEl.textContent = text;
    this.currentText = text;
    this.speakCurrentText();
  }

  setGuideChatPresentation(active) {
    this.el.classList.toggle('guide-chat', active);
    this.nameEl.textContent = active ? 'CORE Guide' : this.scriptedNpcName;
    if (this.touchCloseButton) {
      this.touchCloseButton.textContent = active ? 'Close CORE Guide' : 'Close dialogue';
    }
    if (this.guideContextEl) {
      this.guideContextEl.hidden = !active;
      this.guideContextEl.textContent = active
        ? `Current stop: ${this.scriptedNpcName} · ${this.activeTourGuideStop.zoneLabel}` : '';
    }
  }

  showNode(id) {
    const node = this.data.nodes[id];
    if (!node) { console.error(`Dialogue node "${id}" not found`); return this.close(); }

    this.aiRequestVersion += 1;
    this.activeQuestionProvider?.reset();
    this.currentNodeId = id;
    this.aiMode = false;
    this.aiSubmitting = false;
    this.choiceShortcutsEnabled = true;
    this.setGuideChatPresentation(false);
    this.textEl.textContent = this.scriptedText(node);
    this.currentText = this.textEl.textContent;
    this.choicesEl.innerHTML = '';

    const addButton = (label, action) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', action);
      this.choicesEl.appendChild(b);
      return b;
    };

    if (node.choices?.length) {
      node.choices.forEach((choice, i) => {
        addButton(`${i + 1}. ${choice.label}`, () => this.handleChoice(choice));
      });
    } else if (node.next) {
      addButton('Continue', () => this.showNode(node.next));
    } else {
      this.completionEligible = node.completion !== false;
      const closeEnding = () => {
        if (node.completionOnClose === true) this.completionEligible = true;
        this.close();
      };
      if (this.activeQuestionProvider) {
        addButton(`1. ${this.activeQuestionProvider.questionButtonLabel ?? 'Ask a development question'}`, () => this.showAIQuestionForm());
        addButton('2. Close', closeEnding);
      } else {
        addButton('Close', closeEnding);
      }
    }
    // Offer chat immediately on a normal Guide interaction, preserving the welcome
    // and every existing scripted Continue/choice. No dialogue JSON changes needed.
    if (this.activeQuestionProvider?.offerFromStart === true && (node.next || node.choices?.length)) {
      addButton(`${this.choicesEl.children.length + 1}. ${this.activeQuestionProvider.questionButtonLabel}`, () => this.showAIQuestionForm());
    }
    this.el.scrollTop = 0;
    this.choicesEl.firstElementChild?.focus({ preventScroll: true });
    this.speakCurrentText();
  }

  handleChoice(choice) {
    if (this.activeNpcId === 'hallway-guide' && choice.action === 'select-room' &&
        [null, 'printing-room', 'project-studio'].includes(choice.destination)) {
      this.selectedWelcomeDestination = choice.destination;
      this.completionEligible = true;
      this.close();
      return;
    }
    if (choice.next) {
      this.showNode(choice.next);
      return;
    }
    if (choice.action === 'ask-ai') {
      this.showAIQuestionForm();
      return;
    }
    console.warn('Dialogue choice has no supported next node or action:', choice);
  }

  showAIQuestionForm() {
    if (this.activeNpcId === 'hallway-guide' && !this.activeTourGuideStop) this.nameEl.textContent = 'CORE Guide (AI)';
    const provider = this.activeQuestionProvider;
    if (this.aiSubmitting) provider?.reset();
    this.aiRequestVersion += 1;
    if (!this.aiReturnNodeId) this.aiReturnNodeId = this.currentNodeId;
    this.aiMode = true;
    this.aiSubmitting = false;
    this.choiceShortcutsEnabled = false;
    if (this.activeTourGuideStop) this.setGuideChatPresentation(true);
    const expandablePrivacy = provider?.automaticResearch === true;
    this.textEl.textContent = provider ? (expandablePrivacy ? provider.prompt : provider.disclosure + ' ' + provider.prompt)
      : 'Sure! What would you like to know?';
    this.currentText = this.textEl.textContent;
    this.choicesEl.innerHTML = '';

    const form = document.createElement('form');
    form.className = 'dlg-ai-form';

    const input = document.createElement('input');
    input.id = 'dlg-ai-question';
    input.type = 'text';
    input.maxLength = 300;
    input.required = true;
    input.autocomplete = 'off';
    input.placeholder = provider?.inputPlaceholder ?? 'Type your question for Johnny';
    input.setAttribute('aria-label', provider?.inputLabel ?? 'Question for Johnny');
    if (this.activeTourGuideStop && this.guideContextEl) input.setAttribute('aria-describedby', this.guideContextEl.id);
    input.addEventListener('input', () => input.setCustomValidity(''));

    const actions = document.createElement('div');
    actions.className = 'dlg-ai-actions';

    const askButton = document.createElement('button');
    askButton.type = 'submit';
    askButton.textContent = 'Ask';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = this.activeTourGuideStop ? 'Return to NPC dialogue' : 'Cancel';
    cancelButton.addEventListener('click', () => this.returnToScriptedDialogue());

    actions.append(askButton, cancelButton);
    form.append(input);
    if (expandablePrivacy) {
      const notice = document.createElement('p');
      notice.id = 'dlg-ai-submission-notice';
      notice.textContent = 'Ask sends your question and a previous question to the AI provider and may research public sources. Do not enter personal or confidential information.';
      input.setAttribute('aria-describedby', [this.activeTourGuideStop && this.guideContextEl?.id, notice.id].filter(Boolean).join(' '));
      form.appendChild(notice);
    }
    form.appendChild(actions);
    if (expandablePrivacy) {
      const privacy = document.createElement('details');
      privacy.className = 'dlg-ai-privacy';
      const summary = document.createElement('summary');
      summary.textContent = 'Privacy & AI information';
      // Include the native disclosure control in the dialog's existing focus trap.
      summary.setAttribute('tabindex', '0');
      const explanation = document.createElement('p');
      explanation.textContent = provider.disclosure;
      privacy.append(summary, explanation);
      form.appendChild(privacy);
    }
    let searchConsent;
    if (provider?.supportsWebSearch === true && provider?.automaticResearch !== true) {
      const label = document.createElement('label');
      searchConsent = document.createElement('input');
      searchConsent.type = 'checkbox';
      searchConsent.checked = false;
      const wording = 'Allow live web research for this question: official Rutgers sources or trusted engineering references. Your question will be sent to the AI provider.';
      searchConsent.setAttribute('aria-label', wording);
      const consentText = document.createElement('span');
      consentText.textContent = wording;
      label.append(searchConsent, consentText);
      form.appendChild(label);
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.submitAIQuestion(input, askButton, cancelButton, searchConsent);
    });
    this.choicesEl.appendChild(form);
    provider?.mountQuestionForm?.(form, askButton);
    input.focus();
    this.speakCurrentText();
  }

  async submitAIQuestion(input, askButton, cancelButton, searchConsent) {
    if (this.aiSubmitting || !this.aiMode) return;
    const provider = this.activeQuestionProvider;
    const question = input.value.trim();
    if (!question || question.length > 300) {
      input.setCustomValidity(provider?.validationMessage ?? (question ? 'Keep your question to 300 characters.' : 'Enter a question for Johnny.'));
      input.reportValidity();
      input.focus();
      return;
    }

    input.setCustomValidity('');
    this.aiSubmitting = true;
    input.disabled = true;
    askButton.disabled = true;
    cancelButton.disabled = true;
    if (!provider) {
      this.showAIResponse(question);
      return;
    }

    const requestVersion = ++this.aiRequestVersion;
    const npcId = this.activeNpcId;
    const acceptsResult = () => this.isOpen && this.aiMode && this.activeNpcId === npcId &&
      this.activeQuestionProvider === provider && this.aiRequestVersion === requestVersion;
    this.showQuestionProviderResponse(provider.pendingMessage, true);
    try {
      const webConsent = provider.automaticResearch === true || searchConsent?.checked === true;
      if (searchConsent) searchConsent.checked = false;
      const outcome = await provider.ask(question, { webConsent });
      if (!acceptsResult() || outcome?.stale) return;
      const response = typeof outcome?.response === 'string' && outcome.response.trim()
        ? outcome.response.trim() : provider.errorMessage;
      this.showQuestionProviderResponse(response, false, outcome);
    } catch {
      if (acceptsResult()) this.showQuestionProviderResponse(provider.errorMessage);
    }
  }

  showAIResponse(question) {
    this.choiceShortcutsEnabled = true;
    this.textEl.textContent = `AI TEST: Johnny received your question: ${question}`;
    this.currentText = this.textEl.textContent;
    this.choicesEl.innerHTML = '';

    // Opening or canceling the AI form does not count. Completion becomes
    // eligible only after a nonempty answered question is displayed.
    if (question.trim()) this.completionEligible = true;

    const addButton = (label, action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', action);
      this.choicesEl.appendChild(button);
    };
    addButton('1. Ask another question', () => this.showAIQuestionForm());
    addButton('2. Return to normal dialogue', () => this.returnToScriptedDialogue());
    this.choicesEl.firstElementChild?.focus();
    this.speakCurrentText();
  }

  showQuestionProviderResponse(response, pending = false, outcome = null) {
    this.aiSubmitting = pending;
    this.choiceShortcutsEnabled = true;
    this.textEl.textContent = response;
    this.currentText = this.textEl.textContent;
    if (!pending && outcome && this.activeQuestionProvider?.renderResponse) {
      try { this.activeQuestionProvider.renderResponse(this.textEl, outcome); }
      catch { this.textEl.textContent = this.activeQuestionProvider.errorMessage; this.currentText = this.textEl.textContent; }
    }
    this.choicesEl.innerHTML = '';
    const addButton = (label, action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', action);
      this.choicesEl.appendChild(button);
    };
    addButton('1. Ask another question', () => this.showAIQuestionForm());
    addButton(this.activeTourGuideStop ? '2. Close CORE Guide and return to dialogue' : '2. Return to normal dialogue',
      () => this.returnToScriptedDialogue());
    if (this.activeQuestionProvider?.offerFromStart === true) {
      addButton(this.activeTourGuideStop ? '3. Close conversation' : '3. Close chat', () => this.close());
    }
    this.choicesEl.firstElementChild?.focus();
    this.speakCurrentText();
    // Preview responses never grant completion; existing scripted terminal/echo rules do.
  }

  returnToScriptedDialogue() {
    const returnNodeId = this.aiReturnNodeId ?? 'start';
    this.resetAIState();
    this.showNode(returnNodeId);
  }

  dismiss() {
    if (!this.isOpen) return;
    if (this.activeTourGuideStop && this.aiMode) this.returnToScriptedDialogue();
    else this.close();
  }

  resetAIState() {
    this.aiRequestVersion += 1;
    this.activeQuestionProvider?.reset();
    this.aiReturnNodeId = null;
    this.aiMode = false;
    this.aiSubmitting = false;
    this.choiceShortcutsEnabled = true;
  }

  resetCompletionState() {
    this.activeNpcId = null;
    this.activeNpcComingSoon = false;
    this.completionEligible = false;
  }

  stopNarration() {
    // Clear the reference first so cancellation callbacks cannot affect a new line.
    this.currentUtterance = null;
    if (!this.narrationSupported) return true;
    try {
      window.speechSynthesis.cancel();
      return true;
    } catch (err) {
      this.reportNarrationFailure(err);
      return false;
    }
  }

  speakCurrentText() {
    if (!this.narrationSupported || !this.narrationEnabled || !this.isOpen) return;
    if (!this.stopNarration() || !this.currentText.trim()) return;

    try {
      const utterance = new window.SpeechSynthesisUtterance(this.currentText);
      utterance.lang = document.documentElement.lang || 'en';
      this.currentUtterance = utterance;
      this.narrationStateEl.textContent = 'On';
      utterance.onend = () => {
        if (this.currentUtterance === utterance) this.currentUtterance = null;
      };
      utterance.onerror = (event) => {
        if (this.currentUtterance !== utterance) return;
        this.currentUtterance = null;
        if (event.error === 'canceled' || event.error === 'interrupted') return;
        this.reportNarrationFailure(event.error);
      };
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      this.currentUtterance = null;
      this.reportNarrationFailure(err);
    }
  }

  reportNarrationFailure(error) {
    console.warn('Dialogue narration failed:', error);
    this.narrationStateEl.textContent = this.narrationEnabled ? 'On (audio unavailable)' : 'Off (audio unavailable)';
  }

  close() {
    const session = {
      npcId: this.activeNpcId,
      initialWelcome: this.initialWelcome === true,
      reachedEnding: this.completionEligible,
      ...(this.completionEligible && this.selectedWelcomeDestination !== undefined
        ? { selectedWelcomeDestination: this.selectedWelcomeDestination } : {}),
    };
    this.selectedWelcomeDestination = undefined;
    this.initialWelcome = false;
    const completedNpcId = !this.activeNpcComingSoon && this.completionEligible && this.activeNpcId &&
      !this.completedNpcIds.has(this.activeNpcId)
      ? this.activeNpcId
      : null;
    if (completedNpcId) this.completedNpcIds.add(completedNpcId);

    this.isOpen = false;
    this.resetCompletionState();
    this.resetAIState();
    this.currentNodeId = null;
    this.stopNarration();
    this.currentText = '';
    if (this.activeQuestionProvider) {
      this.textEl.textContent = '';
      this.choicesEl.innerHTML = '';
    }
    this.activeQuestionProvider = null;
    this.activeTourGuideStop = null;
    this.setGuideChatPresentation(false);
    this.el.classList.remove('open');
    this.onClose?.();

    const fallback = document.getElementById('app');
    const focusTarget = this.isAppropriateFocusTarget(this.previouslyFocused)
      ? this.previouslyFocused
      : fallback;
    this.previouslyFocused = null;
    focusTarget?.focus({ preventScroll: true });

    if (completedNpcId) this.onComplete?.(completedNpcId);
    // Unlike tracker completion, this reports every closed conversation, after focus restoration.
    this.onSessionClosed?.(session);
  }
}
