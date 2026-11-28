const OPERATIONS = new Set(['generation', 'invocation', 'search', 'verification']);
const CATEGORIES = new Set([
  'request_rejected', 'authentication_failed', 'access_denied', 'model_or_endpoint_not_found',
  'rate_or_quota_limited', 'upstream_error', 'http_error', 'credentials_unavailable',
  'network_error', 'local_limit', 'timeout', 'cancelled', 'invalid_json',
  'invalid_response', 'invalid_structured_output', 'incomplete_response',
  'model_refusal', 'empty_output', 'invalid_request', 'unknown_failure', 'durable_limit',
  'staging_test_unavailable', 'search_trace_invalid', 'search_citation_invalid', 'search_output_unsafe'
]);

/** Only locally constructed enums and an integer status may cross the log boundary. */
export function createProviderDiagnosticReporter(callback) {
  if (callback !== undefined && typeof callback !== 'function') {
    throw new TypeError('Guide diagnostic configuration is invalid.');
  }
  return ({ operation, category, upstreamStatus = null }) => {
    if (!callback) return;
    const record = Object.freeze({
      event: 'guide_provider_failure',
      operation: OPERATIONS.has(operation) ? operation : 'invocation',
      category: CATEGORIES.has(category) ? category : 'unknown_failure',
      upstreamStatus: Number.isInteger(upstreamStatus) && upstreamStatus >= 100 && upstreamStatus <= 599
        ? upstreamStatus : null
    });
    try { callback(record); } catch { /* Diagnostics must not affect visitor behavior. */ }
  };
}

export function providerFailureCategory(error, upstreamStatus) {
  if (upstreamStatus === 400 || upstreamStatus === 422) return 'request_rejected';
  if (upstreamStatus === 401) return 'authentication_failed';
  if (upstreamStatus === 403) return 'access_denied';
  if (upstreamStatus === 404) return 'model_or_endpoint_not_found';
  if (upstreamStatus === 429) return 'rate_or_quota_limited';
  if (upstreamStatus >= 500 && upstreamStatus <= 599) return 'upstream_error';
  if (upstreamStatus !== null && (upstreamStatus < 200 || upstreamStatus >= 300)) return 'http_error';
  const categories = {
    invalid_credentials: 'credentials_unavailable', connection_failed: 'network_error',
    request_timeout: 'timeout', request_cancelled: 'cancelled'
  };
  const code = error?.diagnosticCategory ?? error?.code;
  return Object.hasOwn(categories, code) ? categories[code] : CATEGORIES.has(code) ? code : 'unknown_failure';
}

// The runtime may distinguish its own limit/transport failures without trusting
// arbitrary exception messages, errno strings or provider exception properties.
export class GuideProviderTransportError extends Error {
  constructor(code) {
    super('Guide provider transport failed.');
    this.code = ['local_limit', 'invalid_response', 'durable_limit', 'staging_test_unavailable'].includes(code) ? code : 'connection_failed';
  }
}
