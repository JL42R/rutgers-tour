const OPERATIONS = new Set(['generation', 'invocation', 'search', 'verification', 'planning',
  'research_plan', 'source_fetch', 'research_verification', 'research_generation']);
const CATEGORIES = new Set([
  'request_rejected', 'authentication_failed', 'access_denied', 'model_or_endpoint_not_found',
  'rate_or_quota_limited', 'upstream_error', 'http_error', 'credentials_unavailable',
  'network_error', 'local_limit', 'timeout', 'cancelled', 'invalid_json',
  'invalid_response', 'invalid_structured_output', 'incomplete_response',
  'model_refusal', 'empty_output', 'invalid_request', 'unknown_failure', 'durable_limit',
  'staging_test_unavailable', 'search_trace_invalid', 'search_citation_invalid', 'search_output_unsafe',
  'plan_shape_invalid', 'plan_evidence_invalid', 'plan_local_invalid', 'plan_research_invalid',
  'plan_outcome_invalid', 'policy_rejected', 'source_unavailable', 'evidence_rejected', 'search_evidence_unverified',
  'output_limit_reached', 'content_filtered', 'answer_too_long', 'prohibited_content', 'equipment_attribution', 'invalid_characters', 'empty_answer',
  'local_evidence_rejected', 'draft_rejected'
]);
const DETAILS = new Set(['answer_text', 'policy', 'query_type', 'query_empty', 'query_length', 'query_unsafe',
  'raw_length', 'visible_length', 'control_character', 'html_markup', 'formatting', 'prompt_injection',
  'credentials', 'unreviewed_approval', 'unit_reference', 'unsafe_instructions', 'directions',
  'verifier_input', 'verifier_json', 'verifier_shape', 'verifier_ids', 'unsupported_claim',
  'citation_mismatch', 'irrelevant_evidence', 'unsafe_content', 'equipment_attribution', 'normalization_changed', 'out_of_scope', 'question_not_answered',
  'source_url', 'source_http_status', 'source_redirect', 'source_content_type', 'source_encoding', 'source_text_short',
  'source_timeout', 'source_cancelled', 'source_network', 'source_all_failed']);

/** Only locally constructed enums and an integer status may cross the log boundary. */
export function createProviderDiagnosticReporter(callback) {
  if (callback !== undefined && typeof callback !== 'function') {
    throw new TypeError('Guide diagnostic configuration is invalid.');
  }
  return ({ operation, category, upstreamStatus = null, detail }) => {
    if (!callback) return;
    const record = Object.freeze({
      event: 'guide_provider_failure',
      operation: OPERATIONS.has(operation) ? operation : 'invocation',
      category: CATEGORIES.has(category) ? category : 'unknown_failure',
      upstreamStatus: Number.isInteger(upstreamStatus) && upstreamStatus >= 100 && upstreamStatus <= 599
        ? upstreamStatus : null,
      ...(DETAILS.has(detail) ? { detail } : {})
    });
    try { callback(record); } catch { /* Diagnostics must not affect visitor behavior. */ }
  };
}

/** Public diagnostics contain only the same allowlisted enums and HTTP integer. */
export function applyGuideDiagnosticHeaders(response, diagnostic) {
  if (!diagnostic) return response;
  createProviderDiagnosticReporter(record => {
    const stages = { planning: 'question_planner', research_plan: 'research_plan', search: 'web_search',
      source_fetch: 'source_fetch', research_verification: 'research_verification', research_generation: 'research_generation',
      generation: 'local_generation', invocation: 'local_generation', verification: 'local_verification' };
    response.headers.set('X-Guide-Failure-Stage', stages[record.operation]);
    response.headers.set('X-Guide-Failure-Reason', record.category);
    if (record.detail) response.headers.set('X-Guide-Failure-Detail', record.detail);
    if (record.upstreamStatus !== null) response.headers.set('X-Guide-Upstream-Status', String(record.upstreamStatus));
  })(diagnostic);
  return response;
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
