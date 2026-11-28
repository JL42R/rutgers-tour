# Server-side Guide runtime and local OpenAI opt-in

November 25 diagnostic update: see [GUIDE_PROVIDER_DIAGNOSTICS.md](GUIDE_PROVIDER_DIAGNOSTICS.md)
for safe server-only `GUIDE_DIAGNOSTICS=1` logging, the complete failure trace,
timeout-classification fix and a bounded one-attempt manual retry. No real
credential or paid request was used in that investigation.

This stage adds server wiring, not a public backend deployment. No real credential
or paid request was used to verify it. The production tour and browser modules are
unchanged. Existing mock commands still use fake provider HTTP on port 4188.

## Runtime factory

`worker/src/guide-runtime.js` exports `createGuideRuntime(options)`, returning only
`{ handleRequest }`. Pass a Web `Request` to that handler to obtain a Web `Response`.
Construction validates configuration and prepares an immutable approved knowledge
snapshot. It does not read the key or make a network request.

```js
const runtime = createGuideRuntime({
  knowledge: reviewedKnowledgeDocument,
  retrievalProfile: reviewedProfile, // optional, bound to the knowledge version
  allowedOrigins: ['https://your-reviewed-tour-origin.example'],
  getApiKey: serverSecretAccessor,
  model: explicitlyReviewedModel,
  fetchImpl: explicitlyAuthorizedServerFetch,
  requestTimeoutMs: 3000,
  maxOutputTokens: 300,
  limits: {
    maxProviderRequests: 20,
    maxRequestsPerMinute: 6,
    maxConcurrentRequests: 1
  }
});
const response = await runtime.handleRequest(request);
```

The runtime reuses the existing approved loader, retrieval, Worker handler and
Responses adapter. Non-approved records are removed, invalid knowledge fails
construction, and unknown/malformed requests and unsupported/ambiguous/conflicting
questions cannot cause provider HTTP. Origins must be exact HTTPS origins or HTTP
loopback origins; missing origins are rejected. CORS is not authentication.

The key accessor is called lazily for a supported model invocation. The runtime
does not accept a literal key field, read environment variables, log requests or
expose configuration on its returned object. Configuration and provider failures
use fixed messages. Credentials travel only in the server-to-provider authorization
header. The injected transport must return a Web `Response`; there is no global
fetch fallback. The adapter fixes the provider endpoint, rejects redirects, uses
`store: false`, disables tools and requests strict structured output.

Routes, citations and final answer text still come from approved canonical records.
Model prose is discarded. This does not enable free-form conversational paraphrasing,
broader semantic retrieval or live search. Structured outputs constrain response
shape; they do not establish factual truth. See the [OpenAI structured output
documentation](https://developers.openai.com/api/docs/guides/structured-outputs).

## Operating limits

Defaults are a 3000 ms model deadline, 300 output tokens, 20 provider attempts over
the instance lifetime, six attempts in a rolling minute, and one active transport.
Configuration accepts 1–30000 ms, 1–1200 output tokens, 1–100 lifetime attempts,
1–60 attempts per minute and 1–4 active transports. Invalid values fail closed.

Reservations occur synchronously at actual HTTP dispatch, before awaiting the
transport. Provider failures, cancellations and timeouts consume attempted calls;
limits never refund them. Unsupported questions consume no provider attempts.
Concurrency slots stay occupied through response JSON reading. Noncooperative
fetches/readers retain their slot until the underlying operation settles, even if
the visitor deadline has elapsed. No retries or queues are added. Limit exhaustion
uses the existing generic unavailable response, without exposing internal counters.

The outer Worker deadline also bounds credential lookup; a late accessor cannot
dispatch after cancellation. Deadlines reject late accepted results but cannot
force arbitrary injected callbacks to stop. Existing adapter body reading buffers
provider JSON; it is not a streaming response-size guard. Existing request limits
remain 4096 bytes in the Worker and 8192 bytes in the Node transport.

These are process-local development limits, not money accounting, shared rate
limits or public abuse protection. Restarting/reconstructing a runtime resets them.
Before public use, add durable controls, provider project limits and a spending
cutoff, review input/output size limits and retention, and select hosting/model
configuration explicitly. No hosting or model is selected by this implementation.

## Local Node opt-in

Only a dedicated Node backend process reads the following environment variables.
The server does not load `.env` files. Do not put keys in a `VITE_*` variable, Vite
configuration, browser storage, source code, command-line flag or chat message.
Secret file patterns are ignored as defense in depth; no secret file is supplied.
For a later authorized manual test, use a masked PowerShell `Read-Host -AsSecureString`
prompt or a secret manager to populate only the dedicated backend process environment.
Do not type a literal key assignment into shell history. Clear that process's key
environment variable after shutdown; do not share the credential-bearing shell
with the Vite process.

| Variable | Meaning / default |
| --- | --- |
| `GUIDE_ENABLE_OPENAI` | Must be exactly `1` to opt in |
| `OPENAI_API_KEY` | Required; supply privately to the Node process |
| `GUIDE_OPENAI_MODEL` | Required reviewed model ID; no default |
| `GUIDE_REQUEST_TIMEOUT_MS` | 3000 |
| `GUIDE_MAX_OUTPUT_TOKENS` | 300 |
| `GUIDE_MAX_PROVIDER_REQUESTS` | 20 |
| `GUIDE_MAX_REQUESTS_PER_MINUTE` | 6 |
| `GUIDE_MAX_CONCURRENT_REQUESTS` | 1 |

After a separately authorized live test and private process-environment setup,
the explicit command is:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
node dev/guide-local-server.js --provider openai --profile retrieval-quality
```

Both the CLI flag and enable variable are required. Merely having environment
variables does not activate the provider. Invalid configuration exits with a fixed
message and no stack trace or supplied values. The runtime reads the current key
through the accessor at request time, allowing server-side rotation.

For the first separately authorized paid test, use this in a dedicated PowerShell
window. The key is entered at a masked prompt, not in a literal command/history
entry. Choose the model explicitly; no model is selected by this documentation.
These commands are instructions for later use and were not run during development.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
$guideKey = Read-Host 'OpenAI API key (hidden)' -AsSecureString
try {
    $env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', $guideKey).Password
    $env:GUIDE_OPENAI_MODEL = Read-Host 'Reviewed OpenAI model identifier'
    $env:GUIDE_ENABLE_OPENAI = '1'
    $env:GUIDE_REQUEST_TIMEOUT_MS = '10000'
    $env:GUIDE_MAX_OUTPUT_TOKENS = '600'
    $env:GUIDE_MAX_PROVIDER_REQUESTS = '6'
    node dev/guide-local-server.js --provider openai --profile retrieval-quality
} finally {
    Remove-Item Env:OPENAI_API_KEY, Env:GUIDE_ENABLE_OPENAI -ErrorAction SilentlyContinue
    $guideKey.Dispose()
}
```

Stop with Ctrl+C after the small evaluation set. The key exists in plaintext in
the backend process environment while it runs, as required for provider HTTP; this
does not persist it to a file or a user/machine-wide environment setting. Use a
credential-free second terminal for Vite. Keep provider project limits enabled;
process-local call counts are not a monetary spending guarantee.

Live mode binds **127.0.0.1:4189/guide**, still with the fixed origin
`http://127.0.0.1:4179`. Mock mode stays at **127.0.0.1:4188/guide**. Live mode has no
knowledge-transition test endpoint and its trusted configuration cannot widen the
allowed browser origin. It currently serves only the existing synthetic profiles;
synthetic review metadata is not real Rutgers content approval.

The existing `guideMock` URL stays pinned to port 4188. The development-only
`?guideLive=1&guideBackend=local&guideProfile=retrieval-quality` opt-in now connects
the hallway NPC to port 4189 with an accurate live disclosure. Live and mock flags
are mutually exclusive; there is no automatic fallback between ports. The live
browser deadline is 15 seconds (mock: four seconds). See `GUIDE_LOCAL_BROWSER.md`.

For a hosted runtime, replace the Node environment accessor with the hosting
platform's secret binding; keep all credentials server-side. No credential creation,
live test, deployment or paid activation is part of this stage.

## Real Rutgers knowledge and next stage

The professor intake remains outside the repository, all draft. Prepare sanitized,
source-attributed candidate records through `GUIDE_KNOWLEDGE_INTAKE.md`. Review
currentness, publication permission, claim strength and any physical destination
with faculty before explicit approval. Do not import raw documents, videos, legacy
Wi-Fi code or contact details. Rebuild the runtime snapshot under a new knowledge
version only after review; no HTTP caller can edit or approve its knowledge.

The fictional live NPC demonstration now needs a reviewed model, a privately
supplied key and an explicitly authorized live API test. Real Rutgers answers also
need the small genuinely approved corpus and a reviewed server/browser catalog.
Eight public candidates remain draft-only; see `GUIDE_RUTGERS_PUBLIC_DRAFT.md`.
Retain canonical answers first. Evaluate
any later paraphrasing separately rather than returning unchecked model prose.
Live Rutgers web search needs its own tool-enabled adapter and source contract;
the current adapter rejects tool output. Live citations must remain separate from
permanently approved facts and cannot create destinations or publish knowledge.

## Verification

All transport tests inject fake provider HTTP; loopback tests use `node:http` and
block global fetch. Run from the worktree:

```powershell
node --test test/guide-runtime.test.js
# Include the new file explicitly until it has been staged/tracked.
$tests = @(git ls-files -- 'test/*.test.js' 'tests/*.test.js')
node --test @tests
npm.cmd run build
git diff --check
```

Tests cover lazy credentials, configuration validation, non-approved knowledge,
invalid questions, conservative retrieval, canonical routes, failed/malicious
providers, cancellation, deadlines, concurrent reservations, lifetime/rate limits,
safe CLI failure and loopback opt-in wiring. Fake transport success is not evidence
of real model compatibility, latency, cost or accuracy.
