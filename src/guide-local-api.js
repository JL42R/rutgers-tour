import {
  GUIDE_API_SCHEMA_VERSION,
  validateGuideRequest,
  validateGuideResponse
} from './guide-api-contract.js';

export const LOCAL_GUIDE_ENDPOINT = 'http://127.0.0.1:4188/guide';
export const LOCAL_GUIDE_LIVE_ENDPOINT = 'http://127.0.0.1:4189/guide';

export const LOCAL_GUIDE_CATALOG = Object.freeze({
  topicIds: Object.freeze(['folded-machines', 'glass-gardens']),
  specialistNpcIds: Object.freeze([
    'npc-folded-machines-guide',
    'npc-glass-gardens-guide'
  ]),
  zoneIds: Object.freeze(['zone-imaginary-workshop', 'zone-prism-conservatory']),
  factIds: Object.freeze([
    'fact-folded-machines-motion',
    'fact-glass-gardens-light',
    'fact-glass-gardens-patterns'
  ]),
  sourceIds: Object.freeze([
    'source-folded-machines-handbook',
    'source-glass-garden-notes'
  ]),
  knowledgeVersions: Object.freeze(['fictional-2026-10-23.2']),
  factSourceIds: Object.freeze({
    'fact-folded-machines-motion': 'source-folded-machines-handbook',
    'fact-glass-gardens-light': 'source-glass-garden-notes',
    'fact-glass-gardens-patterns': 'source-glass-garden-notes'
  }),
  specialistRoutes: Object.freeze({
    'npc-folded-machines-guide': Object.freeze({
      destinationZoneId: 'zone-imaginary-workshop',
      canonicalDirections:
        'From the fictional guide marker, follow the silver paper arrows to the imaginary workshop.'
    }),
    'npc-glass-gardens-guide': Object.freeze({
      destinationZoneId: 'zone-prism-conservatory',
      canonicalDirections:
        'From the fictional guide marker, follow the violet glass tiles to the prism conservatory.'
    })
  }),
  specialistNames: Object.freeze({
    'npc-folded-machines-guide': 'Fictional Folded Machines Guide',
    'npc-glass-gardens-guide': 'Fictional Glass Gardens Guide'
  }),
  zoneNames: Object.freeze({
    'zone-imaginary-workshop': 'Fictional Imaginary Workshop',
    'zone-prism-conservatory': 'Fictional Prism Conservatory'
  }),
  zoneDirections: Object.freeze({
    'zone-imaginary-workshop':
      'From the fictional guide marker, follow the silver paper arrows to the imaginary workshop.',
    'zone-prism-conservatory':
      'From the fictional guide marker, follow the violet glass tiles to the prism conservatory.'
  })
});

let fallbackRequestSequence = 0;

function requestId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `local-${globalThis.crypto.randomUUID()}`;
  }
  fallbackRequestSequence += 1;
  return `local-${Date.now().toString(36)}-${fallbackRequestSequence.toString(36)}`;
}

function assertLoopbackEndpoint(endpoint, provider) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw new TypeError('The local guide endpoint is invalid.');
  }
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' ||
      url.port !== (provider === 'openai' ? '4189' : '4188') ||
      url.pathname !== '/guide' || url.search || url.hash ||
      url.username || url.password) {
    throw new TypeError('The guide preview accepts only the fixed loopback endpoint.');
  }
  return url.href;
}

function emptyContext() {
  return {
    topicIds: [],
    specialistNpcIds: [],
    destinationZoneIds: []
  };
}

function nextContext(current, envelope) {
  if (envelope.outcome !== 'answered') return current;
  return {
    topicIds: envelope.topicId ? [envelope.topicId] : [],
    specialistNpcIds: envelope.specialistNpcId ? [envelope.specialistNpcId] : [],
    destinationZoneIds: envelope.destinationZoneId ? [envelope.destinationZoneId] : []
  };
}

function resultFromEnvelope(envelope) {
  const type = envelope.outcome === 'answered'
    ? (envelope.specialistNpcId ? 'route' : 'answer')
    : envelope.outcome === 'clarify' ? 'clarify' : 'fallback';
  return Object.freeze({
    type,
    topicId: envelope.topicId,
    response: envelope.answerText,
    destinationNpcId: envelope.specialistNpcId,
    specialistName: envelope.specialistName ?? null,
    destinationZoneId: envelope.destinationZoneId,
    destinationZoneName: envelope.destinationZoneName ?? null,
    directions: envelope.canonicalDirections,
    score: 0
  });
}

function hasTemporaryContext(context) {
  return context.topicIds.length > 0 || context.specialistNpcIds.length > 0 ||
    context.destinationZoneIds.length > 0;
}

function isRecoverableStaleContextResponse(response, value) {
  if (response.status !== 400 || !value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  if (Object.keys(value).length !== 2 || value.schemaVersion !== GUIDE_API_SCHEMA_VERSION ||
      !value.error || typeof value.error !== 'object' || Array.isArray(value.error) ||
      Object.keys(value.error).length !== 2) {
    return false;
  }
  return ['invalid_request', 'invalid_context'].includes(value.error.code) &&
    typeof value.error.message === 'string';
}

function staleContextRecovery() {
  const response =
    'My approved information changed, so I cleared the previous topic. Please ask a new question.';
  const result = Object.freeze({
    type: 'fallback',
    topicId: null,
    response,
    destinationNpcId: null,
    specialistName: null,
    destinationZoneId: null,
    destinationZoneName: null,
    directions: null,
    score: 0
  });
  return Object.freeze({
    stale: false,
    contextReset: true,
    envelope: null,
    result,
    response
  });
}

const CLIENT_ERRORS = Object.freeze({
  unavailable: 'The local guide backend is unavailable.',
  invalidJson: 'The local guide returned invalid JSON.',
  invalidResponse: 'The local guide returned an invalid response.'
});

class LocalGuideClientError extends Error {
  constructor(kind) {
    super(CLIENT_ERRORS[kind]);
    this.name = 'LocalGuideClientError';
    this.kind = kind;
  }
}

/**
 * Browser-only development client for the localhost Worker shim. State is
 * memory-only and contains canonical IDs, never questions or transcripts.
 */
export function createLocalGuideSession(options = {}) {
  const provider = options.provider ?? 'mock';
  if (!['mock', 'openai'].includes(provider)) {
    throw new TypeError('The local guide provider is invalid.');
  }
  const endpoint = assertLoopbackEndpoint(options.endpoint ?? (
    provider === 'openai' ? LOCAL_GUIDE_LIVE_ENDPOINT : LOCAL_GUIDE_ENDPOINT
  ), provider);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const catalog = options.catalog ?? LOCAL_GUIDE_CATALOG;
  const requestTimeoutMs = Number.isInteger(options.requestTimeoutMs) &&
    options.requestTimeoutMs > 0 && options.requestTimeoutMs <= 30000
    ? options.requestTimeoutMs
    : (provider === 'openai' ? 15000 : 4000);
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('The local guide requires a fetch implementation.');
  }

  let context = emptyContext();
  let activeController = null;
  let version = 0;

  return Object.freeze({
    async ask(question) {
      activeController?.abort('superseded');
      const controller = new AbortController();
      activeController = controller;
      const requestVersion = ++version;
      const id = requestId();
      const body = {
        schemaVersion: GUIDE_API_SCHEMA_VERSION,
        requestId: id,
        question,
        temporaryContext: {
          topicIds: [...context.topicIds],
          specialistNpcIds: [...context.specialistNpcIds],
          destinationZoneIds: [...context.destinationZoneIds]
        }
      };
      if (!validateGuideRequest(body, { catalog }).valid) {
        if (activeController === controller) activeController = null;
        throw new Error('The local guide request is invalid.');
      }

      let rejectAbort;
      const aborted = new Promise((resolve, reject) => { rejectAbort = reject; });
      const onAbort = () => rejectAbort(new LocalGuideClientError('unavailable'));
      controller.signal.addEventListener('abort', onAbort, { once: true });
      const timeoutId = setTimeout(
        () => controller.abort('local_backend_timeout'),
        requestTimeoutMs
      );
      const stale = () => Object.freeze({ stale: true, result: null, response: '' });
      try {
        const response = await Promise.race([
          Promise.resolve().then(() => {
            if (controller.signal.aborted) throw new LocalGuideClientError('unavailable');
            return fetchImpl(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
              cache: 'no-store',
              credentials: 'omit',
              referrerPolicy: 'no-referrer',
              redirect: 'error',
              signal: controller.signal
            });
          }),
          aborted
        ]);
        if (requestVersion !== version) return stale();
        if (controller.signal.aborted) throw new LocalGuideClientError('unavailable');
        if (!response || !Number.isInteger(response.status) || typeof response.json !== 'function') {
          throw new LocalGuideClientError('invalidResponse');
        }

        let envelope;
        try {
          envelope = await Promise.race([
            Promise.resolve().then(() => response.json()),
            aborted
          ]);
        } catch {
          throw new LocalGuideClientError(controller.signal.aborted ? 'unavailable' : 'invalidJson');
        }
        // A reset/new question can happen while a noncooperative JSON reader is pending.
        if (requestVersion !== version) return stale();
        if (controller.signal.aborted) throw new LocalGuideClientError('unavailable');
        if (hasTemporaryContext(context) && isRecoverableStaleContextResponse(response, envelope)) {
          context = emptyContext();
          return staleContextRecovery();
        }
        const responseValidation = validateGuideResponse(envelope, {
          catalog,
          expectedRequestId: id
        });
        const successfulHttp = response.status >= 200 && response.status < 300;
        if (!responseValidation.valid || response.status < 200 || response.status >= 600 ||
            (response.status >= 300 && response.status < 400) ||
            successfulHttp !== (envelope.outcome !== 'unavailable')) {
          throw new LocalGuideClientError('invalidResponse');
        }

        context = nextContext(context, envelope);
        const result = resultFromEnvelope(envelope);
        return Object.freeze({
          stale: false,
          envelope: Object.freeze(envelope),
          result,
          response: result.response
        });
      } catch (error) {
        if (requestVersion !== version || controller.signal.reason === 'superseded' ||
            controller.signal.reason === 'conversation_reset') return stale();
        if (!controller.signal.aborted && error instanceof LocalGuideClientError) {
          throw new LocalGuideClientError(error.kind);
        }
        throw new LocalGuideClientError('unavailable');
      } finally {
        clearTimeout(timeoutId);
        controller.signal.removeEventListener('abort', onAbort);
        if (activeController === controller) activeController = null;
      }
    },

    reset() {
      version += 1;
      activeController?.abort('conversation_reset');
      activeController = null;
      context = emptyContext();
      return this.getState();
    },

    getState() {
      return Object.freeze({
        topicIds: Object.freeze([...context.topicIds]),
        specialistNpcIds: Object.freeze([...context.specialistNpcIds]),
        destinationZoneIds: Object.freeze([...context.destinationZoneIds])
      });
    }
  });
}
