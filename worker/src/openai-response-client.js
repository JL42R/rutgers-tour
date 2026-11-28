import { OPENAI_RESPONSES_ENDPOINT } from './openai-guide-model.js';
import { readBoundedJson } from './http-bounds.js';

/** Server-only, injected transport shared by optional verification and search. */
export function createOpenAIResponseClient({ fetchImpl, getApiKey, model, requestTimeoutMs = 3000 }) {
  if (typeof fetchImpl !== 'function' || typeof getApiKey !== 'function' ||
      typeof model !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(model) ||
      !Number.isInteger(requestTimeoutMs) || requestTimeoutMs < 1 || requestTimeoutMs > 30000) {
    throw new TypeError('Guide response client configuration is invalid.');
  }
  return Object.freeze({
    async request(body, { signal } = {}) {
      const controller = new AbortController();
      let rejectAbort;
      const aborted = new Promise((resolve, reject) => { rejectAbort = reject; });
      const abort = () => { controller.abort(); rejectAbort(new Error('Guide provider unavailable.')); };
      signal?.addEventListener('abort', abort, { once: true });
      const timer = setTimeout(abort, requestTimeoutMs);
      if (signal?.aborted) abort();
      try {
        const payload = JSON.stringify({ ...body, model, store: false, service_tier: 'default' });
        if (new TextEncoder().encode(payload).length > 32768 ||
            !Number.isInteger(body.max_output_tokens) || body.max_output_tokens < 1 || body.max_output_tokens > 1200) {
          throw new Error('Guide provider unavailable.');
        }
        return await Promise.race([aborted, (async () => {
          if (controller.signal.aborted) throw new Error();
          const key = await getApiKey();
          if (typeof key !== 'string' || !/^[\x21-\x7e]{1,512}$/.test(key) || controller.signal.aborted) throw new Error();
          const response = await fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
            method: 'POST', redirect: 'error', signal: controller.signal,
            headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: payload
          });
          if (response?.status !== 200 || typeof response.json !== 'function') throw new Error();
          const value = response instanceof Response ? await readBoundedJson(response, 65536) : await response.json();
          if (controller.signal.aborted || value?.status !== 'completed' || value.error != null ||
              value.incomplete_details != null || !Array.isArray(value.output)) throw new Error();
          return value;
        })()]);
      } catch { throw new Error('Guide provider unavailable.'); }
      finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
    }
  });
}

export function singleAssistantText(value, { allowSearch = false } = {}) {
  const parts = [];
  for (const item of value.output) {
    if (item?.type === 'reasoning') continue;
    if (allowSearch && item?.type === 'web_search_call' && item.status === 'completed') continue;
    if (item?.type !== 'message' || item.role !== 'assistant' || item.status !== 'completed' || !Array.isArray(item.content)) throw new Error('Invalid guide output.');
    for (const content of item.content) {
      if (content?.type !== 'output_text' || typeof content.text !== 'string') throw new Error('Invalid guide output.');
      parts.push(content);
    }
  }
  if (parts.length !== 1 || !parts[0].text.trim()) throw new Error('Invalid guide output.');
  return parts[0];
}
