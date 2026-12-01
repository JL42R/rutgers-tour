import { OPENAI_RESPONSES_ENDPOINT } from './openai-guide-model.js';
import { readBoundedJson } from './http-bounds.js';
import { createProviderDiagnosticReporter, providerFailureCategory, GuideProviderTransportError } from './guide-provider-diagnostics.js';

export class OpenAIResponseClientError extends Error {
  constructor(category, upstreamStatus = null) {
    super('Guide provider unavailable.');
    this.category = category; this.upstreamStatus = upstreamStatus;
  }
}

/** Server-only, injected transport shared by optional verification and search. */
export function createOpenAIResponseClient({ fetchImpl, getApiKey, model, requestTimeoutMs = 3000,
  onProviderDiagnostic, diagnosticOperation = 'verification' }) {
  if (typeof fetchImpl !== 'function' || typeof getApiKey !== 'function' ||
      typeof model !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(model) ||
      !Number.isInteger(requestTimeoutMs) || requestTimeoutMs < 1 || requestTimeoutMs > 30000) {
    throw new TypeError('Guide response client configuration is invalid.');
  }
  const diagnose = createProviderDiagnosticReporter(onProviderDiagnostic);
  return Object.freeze({
    async request(body, { signal } = {}) {
      const controller = new AbortController();
      let upstreamStatus = null;
      let rejectAbort;
      const aborted = new Promise((resolve, reject) => { rejectAbort = reject; });
      const abort = category => { controller.abort(); rejectAbort(new OpenAIResponseClientError(category, upstreamStatus)); };
      const upstreamAbort = () => abort('cancelled');
      signal?.addEventListener('abort', upstreamAbort, { once: true });
      const timer = setTimeout(() => abort('timeout'), requestTimeoutMs);
      if (signal?.aborted) upstreamAbort();
      try {
        const payload = JSON.stringify({ ...body, model, store: false, service_tier: 'default' });
        if (new TextEncoder().encode(payload).length > 32768 ||
            !Number.isInteger(body.max_output_tokens) || body.max_output_tokens < 1 || body.max_output_tokens > 1200) {
          throw new OpenAIResponseClientError('invalid_request');
        }
        return await Promise.race([aborted, (async () => {
          if (controller.signal.aborted) throw new OpenAIResponseClientError('cancelled');
          let key;
          try { key = await getApiKey(); } catch { throw new OpenAIResponseClientError('credentials_unavailable'); }
          if (typeof key !== 'string' || !/^[\x21-\x7e]{1,512}$/.test(key)) throw new OpenAIResponseClientError('credentials_unavailable');
          if (controller.signal.aborted) throw new OpenAIResponseClientError('cancelled');
          let response;
          try { response = await fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
            // Workers supports manual/follow only. Never follow provider redirects.
            method: 'POST', redirect: 'manual', signal: controller.signal,
            headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: payload
          }); } catch (error) {
            throw new OpenAIResponseClientError(error instanceof GuideProviderTransportError
              ? providerFailureCategory(error, null) : 'network_error');
          }
          upstreamStatus = Number.isInteger(response?.status) ? response.status : null;
          if (response?.status !== 200) throw new OpenAIResponseClientError(providerFailureCategory(null, upstreamStatus), upstreamStatus);
          if (typeof response.json !== 'function') throw new OpenAIResponseClientError('invalid_response', upstreamStatus);
          let value;
          try { value = response instanceof Response ? await readBoundedJson(response, 65536) : await response.json(); }
          catch { throw new OpenAIResponseClientError('invalid_json', upstreamStatus); }
          if (value?.status === 'incomplete' && value.incomplete_details?.reason === 'max_output_tokens') {
            throw new OpenAIResponseClientError('output_limit_reached', upstreamStatus);
          }
          if (value?.status === 'incomplete' && value.incomplete_details?.reason === 'content_filter') {
            throw new OpenAIResponseClientError('content_filtered', upstreamStatus);
          }
          if (controller.signal.aborted || value?.status !== 'completed' || value.error != null ||
              value.incomplete_details != null || !Array.isArray(value.output)) throw new OpenAIResponseClientError('incomplete_response', upstreamStatus);
          return value;
        })()]);
      } catch (error) {
        const safe = error instanceof OpenAIResponseClientError ? error : new OpenAIResponseClientError('unknown_failure', upstreamStatus);
        diagnose({ operation: diagnosticOperation, category: safe.category, upstreamStatus: safe.upstreamStatus });
        throw safe;
      } finally { clearTimeout(timer); signal?.removeEventListener('abort', upstreamAbort); }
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
