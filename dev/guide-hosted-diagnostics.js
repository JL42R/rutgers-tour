import { createProviderDiagnosticReporter } from '../worker/src/guide-provider-diagnostics.js';
const phases = new Set(['preflight', 'input', 'reserved', 'request', 'response', 'body', 'worker', 'citations', 'artifact', 'complete']);
const categories = new Set(['started', 'preflight_failed', 'input_invalid', 'attempt_reserved', 'request_invoked',
  'response_received', 'transport_error', 'transport_timeout', 'access_redirect', 'access_denied', 'response_not_json',
  'worker_rejected', 'worker_search_unavailable', 'response_invalid', 'citations_invalid', 'private_data_rejected',
  'artifact_failed', 'answered', 'client_failure', 'profile_expired', 'profile_invalid', 'deployment_invalid', 'attempt_already_reserved', 'prior_attempt_missing']);
const codes = new Set(['guide_disabled', 'guide_unavailable', 'rate_limited', 'test_request_not_allowed', 'invalid_request',
  'origin_not_allowed', 'knowledge_not_released', 'guide_unavailable', 'not_found', 'invalid_preflight']);
const statuses = new Set(['answered', 'unavailable', 'unsupported', 'disabled', 'not_needed', 'consent_required']);

/** Construct a new allowlisted record; never preserve exception strings or remote fields. */
export function safeHostedDiagnostic(input = {}) {
  let provider = null;
  if (input.provider && typeof input.provider === 'object') {
    createProviderDiagnosticReporter(record => { provider = record; })(input.provider);
  }
  return { phase: phases.has(input.phase) ? input.phase : 'preflight',
    category: categories.has(input.category) ? input.category : 'client_failure',
    httpStatus: Number.isInteger(input.httpStatus) && input.httpStatus >= 100 && input.httpStatus <= 599 ? input.httpStatus : null,
    workerCode: codes.has(input.workerCode) ? input.workerCode : null,
    webStatus: statuses.has(input.webStatus) ? input.webStatus : null,
    httpRequestInvoked: input.httpRequestInvoked === true, provider };
}
export class GuideHostedCheckError extends Error {
  constructor(input) { super('Hosted check failed; see the safe diagnostic artifact.'); this.diagnostic = safeHostedDiagnostic(input); }
}
