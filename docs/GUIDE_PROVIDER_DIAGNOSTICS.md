# Diagnosing the local OpenAI provider — November 25, 2026

The reported browser response, HTTP 503 / `provider_unavailable`, does not identify
the original upstream cause. No upstream status or safe diagnostic from that
attempt is available. No credential was read, requested or displayed, and no real
OpenAI call was made during this investigation. Real authentication, quota and
model access therefore remain unverified.

## Confirmed implementation problems and fixes

`openai-guide-model.js` already categorized HTTP and parser failures internally.
`guide-handler.js` then caught virtually every adapter exception in `invokeModel`
and replaced it with `ModelInvocationError('provider_unavailable')`. The runtime
did not wire a provider diagnostic sink into the adapter or the local CLI. This
made a rejected request, invalid authentication, exhausted quota, transport failure
and malformed output indistinguishable in the browser and unobservable on the
server. Additionally, the runtime flattened its own operating-limit rejection into
a transport failure. Its limits still worked, but the reason was lost.

The fix adds an opt-in, server-only diagnostic sink and preserves the runtime's
own limit/invalid-transport categories. Its immutable, allowlisted record contains
only `event`, `operation`, `category` and `upstreamStatus`. No free-form provider
field, model output, exception message/cause/stack, model ID, request/correlation
ID, visitor question, headers, key, token usage or timing enters this sink. Error
response bodies are still cancelled rather than parsed. Logging failure cannot
change the visitor response. Successful calls are silent.

A separate confirmed mapping bug affected an adapter timeout that fired before
the outer handler deadline: it became `provider_unavailable`. It now uses the
existing generic `provider_timeout` code. Both timeout paths still return HTTP 503
and generic visitor text. Authentication/quota/network/schema failures retain their
existing generic public response; diagnostic details never enter the API envelope.

## Exact failure trace

1. The browser calls the loopback Node bridge on 4189. Live mode explicitly builds
   `createGuideRuntime`; neither a browser URL nor a diagnostic flag selects a
   provider. The default mock remains on 4188.
2. The runtime validates approved knowledge and request context before invoking a
   provider. It wraps server-only credential lookup, reserves finite attempts/
   concurrency at HTTP dispatch, enforces bounded provider-body reading and
   composes the Responses adapter with the handler.
3. The adapter POSTs to the fixed `https://api.openai.com/v1/responses` endpoint
   using server-only Bearer authentication, `store: false`, no tools, a finite
   output ceiling and strict `text.format` JSON schema. Redirect following is
   disabled. There is no automatic retry.
4. A non-2xx HTTP response, network exception, invalid Response/JSON envelope,
   incomplete response, refusal, absent/unexpected output, malformed result JSON,
   wrong topic/extra fields/unknown or duplicate fact IDs, unavailable credential,
   local operating limit or cancellation can throw before a usable model result.
5. Previously every such thrown adapter failure (including its own timeout) became
   public `provider_unavailable`; the outer handler deadline independently used
   `provider_timeout`. Client cancellation also uses a generic unavailable result.
   Post-adapter business-rule validation uses generic `internal_error` instead.
6. Now generation failures emit a safe category and known upstream status before
   the handler returns the same generic response. Outer deadline/cancellation and
   handler business-validation failures emit an `invocation` diagnostic. With equal
   deadlines, an invocation timeout can also cause a generation-cancelled record;
   these identify the outer abort and its downstream effect, not two HTTP attempts.

Grounded mode retains its existing canonical fallback if generation/verification
is unavailable; adding diagnostics does not publish drafts or accept unsafe model
text. This diagnostic change targets the normal generation/handler path. It does
not redesign the separate search/verifier clients, knowledge or production hosting.

## Official API review

Checked November 25 against the official [GPT-5.4 mini model page](https://developers.openai.com/api/docs/models/gpt-5.4-mini),
[structured outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs),
[API error guide](https://developers.openai.com/api/docs/guides/error-codes) and
[reasoning guide](https://developers.openai.com/api/docs/guides/reasoning).

- `gpt-5.4-mini-2026-03-17` is the documented snapshot; Responses and structured
  outputs are supported. Its documented default reasoning effort is `none`.
  Nothing establishes that this user's project has access; documentation is not
  an account authorization test. The selected model is preserved.
- The existing `input_text` developer/user messages and `text.format` schema match
  Responses format. The object has all fields required, `additionalProperties:
  false`, and enums bound to offered topic/fact IDs. No confirmed request-format
  defect was found, so the schema, endpoint and security controls are unchanged.
- Parsing the HTTP JSON `output` message/content array is appropriate for raw HTTP;
  SDK `output_text` helpers need not exist in that HTTP envelope. Reasoning items
  are skipped, refusals/incomplete/non-assistant/unexpected output rejected, and
  canonical fact IDs validated. Rejection remains a safe failure, not proof that
  an account/model is unavailable.
- The local default is 3,000 ms and 300 output tokens. Either can be insufficient
  for a particular request, but neither is established as the observed cause.
  `max_output_tokens` includes reasoning tokens on reasoning models. Truncation
  remains rejected; no partial output is accepted. Defaults/caps are unchanged.

## Safe diagnosis from the next attempt

Enable `GUIDE_DIAGNOSTICS=1` only in the dedicated Node backend shell. A failure
prints a line such as:

```text
[guide-provider] {"event":"guide_provider_failure","operation":"generation","category":"authentication_failed","upstreamStatus":401}
```

| Category / status | Interpretation and safe next action |
| --- | --- |
| `request_rejected` / 400 or 422 | Upstream rejected the request. Recheck documented parameters/schema and project restrictions; status alone does not identify the rejected parameter. |
| `authentication_failed` / 401 | Check the existing backend credential's validity/project permissions privately. Never print or share it. |
| `access_denied` / 403 | Inspect account/project permissions and supported region privately; this is not proof that the key text is malformed. |
| `model_or_endpoint_not_found` / 404 | Check exact model ID and project model access. Endpoint is fixed in code. |
| `rate_or_quota_limited` / 429 | Check usage, credits, project/org limits and rate limits in the dashboard. Status alone cannot distinguish these, and error bodies are intentionally not logged/read. Do not repeatedly retry billing failures. |
| `upstream_error` / 500–599 | Provider-side failure; check service status and retry manually later within the allowance. |
| `network_error` / null | Transport failed before a usable HTTP response; inspect connectivity, DNS, TLS, firewall/proxy configuration without dumping environment variables or fetch exception contents. |
| `local_limit` / null | Our finite attempt/minute/concurrency guard blocked HTTP. No new upstream attempt occurred. |
| `credentials_unavailable` / null | Credential accessor failed local validation or threw before HTTP. |
| `timeout` / null or 200 | The adapter or outer invocation deadline expired, possibly while reading a body. A null status means no status was observed by that layer. |
| `cancelled` / null or 200 | The visitor/outer deadline aborted the invocation. Check for a preceding invocation timeout. |
| `invalid_json` / 200 | HTTP body could not be read as bounded valid JSON; this also covers body-size/read rejection. |
| `invalid_response` / 200 | Responses envelope/output shape was rejected. A null status denotes an invalid injected transport result. |
| `invalid_structured_output` / 200 or null | Generated result or handler business rules failed validation. Nothing is approved or relaxed to accept it. |
| `incomplete_response`, `model_refusal`, `empty_output` / 200 | Response is incomplete, refused or has no usable message. No partial answer is accepted. |

Other HTTP statuses use `http_error`; unexpected local failures use
`unknown_failure`. The public response intentionally contains none of these
diagnostic categories/statuses. To disable logging, set `GUIDE_DIAGNOSTICS=0` and
restart. This is application logging only; avoid verbose HTTP/proxy tracing.

## Exact manual retry (not executed by the agent)

Stop the previous Node server with Ctrl+C. In the dedicated backend PowerShell
where your credential is already configured privately, run only these non-secret
settings. Do not display/copy that shell's environment or paste a credential here.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
$env:GUIDE_ENABLE_OPENAI = '1'
$env:GUIDE_OPENAI_MODEL = 'gpt-5.4-mini-2026-03-17'
$env:GUIDE_DIAGNOSTICS = '1'
$env:GUIDE_ANSWER_MODE = 'canonical'
$env:GUIDE_ENABLE_WEB_SEARCH = '0'
$env:GUIDE_REQUEST_TIMEOUT_MS = '12000'
$env:GUIDE_MAX_OUTPUT_TOKENS = '300'
$env:GUIDE_MAX_PROVIDER_REQUESTS = '1'
$env:GUIDE_MAX_REQUESTS_PER_MINUTE = '1'
$env:GUIDE_MAX_CONCURRENT_REQUESTS = '1'
node dev/guide-local-server.js --provider openai
```

The explicit 12-second deadline is below the browser's 15-second live deadline,
so the backend can report a failure first. It is a bounded troubleshooting setting,
not a proven cure. The one-attempt cap prevents repeated paid calls. Starting a
fresh local process resets only these development counters; it does not alter
production's durable accounting.

In a separate PowerShell window without the backend credential environment:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
npm.cmd run dev -- --host 127.0.0.1 --port 4179
```

Open `http://127.0.0.1:4179/?guideLive=1&guideBackend=local`, approach the hallway
Guide and submit **one** supported fixture question: `How do folded machines move?`
This is still a fictional development profile, not approved Rutgers content.

If it fails, stop and use the safe category/status above. Share only the
`[guide-provider]` metadata line if further assistance is needed, never raw
provider content or credentials. Do not raise limits or change models blindly.
Only an `incomplete_response` diagnosis would justify separately considering a
larger bounded output allowance (for example 600) and another one-attempt restart.
This session did not execute any retry or authorize a deployment.

## Offline regression commands

```powershell
node --test test/guide-provider-diagnostics.test.js test/openai-guide-model.test.js test/guide-runtime.test.js test/guide-worker-handler.test.js test/guide-local-server.test.js
$guideTests = @(git ls-files -- 'test/*.test.js' 'tests/*.test.js')
node --test @guideTests
npm.cmd run build
git diff --check
```

Files changed by this fix: `dev/guide-local-server.js`,
`worker/src/guide-runtime.js`, `worker/src/openai-guide-model.js`,
`worker/src/guide-handler.js`, new `worker/src/guide-provider-diagnostics.js`,
new `test/guide-provider-diagnostics.test.js`, `test/guide-local-server.test.js`,
this diagnostic guide, `docs/GUIDE_RUNTIME.md` and `CHANGELOG.md`.
The existing bridge timeout regression was corrected to expect `provider_timeout`;
it continues to assert HTTP 503 and transport cancellation.

Validation: 180/180 focused tests and 864/864 full-suite tests pass, with no skips
or cancellations. The production build passes with its existing bundle-size
warning. Production JavaScript remains byte-identical (SHA-256
`33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`).
No tour, scripted-dialogue, geometry, knowledge or release-configuration changes.
