let scriptReady;
function loadTurnstile(documentRef, windowRef) {
  if (windowRef.turnstile) return Promise.resolve(windowRef.turnstile);
  if (!scriptReady) scriptReady = new Promise((resolve, reject) => {
    const script = documentRef.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true; script.defer = true;
    const timer = setTimeout(() => reject(new Error('Visitor check unavailable.')), 15000);
    script.onload = () => { clearTimeout(timer); windowRef.turnstile ? resolve(windowRef.turnstile) : reject(new Error('Visitor check unavailable.')); };
    script.onerror = () => { clearTimeout(timer); reject(new Error('Visitor check unavailable.')); };
    documentRef.head.appendChild(script);
  }).catch(() => { scriptReady = undefined; throw new Error('Visitor check unavailable.'); });
  return scriptReady;
}

/** Fresh visible challenge per question; no private credentials or cached proof. */
export function createGuideTurnstile({ siteKey, documentRef = document, windowRef = window,
  load = () => loadTurnstile(documentRef, windowRef) }) {
  if (typeof siteKey !== 'string' || !/^[A-Za-z0-9_-]{10,100}$/.test(siteKey)) throw new TypeError('Missing public visitor-check site key.');
  let version = 0, token = null, widget = null, api = null;
  const clear = () => { version++; token = null; if (widget !== null) { try { api.remove(widget); } catch {} } widget = null; };
  return Object.freeze({
    clear,
    takeToken() { const value = token; token = null; clear(); if (!value) throw new Error('Complete the visitor check.'); return value; },
    mount(form, button) {
      clear(); const current = version; button.disabled = true;
      const status = documentRef.createElement('p'); status.setAttribute('role', 'status');
      status.textContent = 'Complete the visitor check before asking.';
      const host = documentRef.createElement('div'); form.appendChild(status); form.appendChild(host);
      void load().then(sdk => {
        if (current !== version) return;
        api = sdk;
        widget = api.render(host, { sitekey: siteKey, action: 'core-guide', size: 'flexible',
          'response-field': false,
          callback(value) { if (current !== version) return; token = value; button.disabled = false; status.textContent = 'Visitor check complete.'; },
          'expired-callback'() { if (current !== version) return; token = null; button.disabled = true; status.textContent = 'Please complete the visitor check again.'; },
          'error-callback'() { if (current !== version) return; token = null; button.disabled = true; status.textContent = 'Visitor check unavailable. Please use the scripted guides or reopen this form.'; }
        });
      }).catch(() => { if (current === version) status.textContent = 'Visitor check unavailable. Please use the scripted guides or reopen this form.'; });
    }
  });
}
