# One real search through protected Cloudflare staging — review before execution

**Hold after the first failed live attempt:** do not rerun the paid procedure
below or remove its attempt marker. Staging has been rolled back with both flags
off. Read [the failure investigation](GUIDE_CLOUDFLARE_FAILURE_2026-11-28.md) for
evidence, the reservation/usage distinction, local diagnostic fixes and next steps.
The original instructions remain below as a record of that attempted procedure.
The separately prepared [second controlled test](GUIDE_CLOUDFLARE_SECOND_SEARCH.md)
preserves the first reservation and uses its own marker and cumulative cap.

Local validation: **946/946 tests**, 52/52 real-release offline evaluations and
64/64 draft-publication gates pass. Production build, all three Worker dry-runs
(default, disabled staging and generated one-shot) and actual local workerd/SQLite
restart checks pass. Fake transport covers concurrency, one-attempt exhaustion,
expiry, denied requests, upstream errors and safe clickable citation output.
The existing Vite large-bundle warning remains. These checks do not establish a
successful real provider/search answer; that result is still pending approval.

No secret upload, paid request or running configuration change was executed while
preparing this procedure. All commands below that upload a secret or deploy are
for separate user approval/execution. Use only `codex/ai-live-development` in
`C:\dev\rutgers-tour-ai-live`; no production website or teammate branch is involved.

## Verified deployed state

Read-only Cloudflare inspection found current staging version
`ab0e03b2-c42f-448f-bec9-166000cb0d44`, with Guide/search both `0`, workers.dev on,
previews off, `GUIDE_BUDGET -> GuideBudget`, and no installed Worker secrets.
Downloading its deployed script and decoding its string literals confirmed **all
116 approved fact IDs and exact texts**, plus `core-production-2026-11-28-v1`.
The entry module SHA-256 was
`43182437f0d4f163334896529b88a482442b1ef0a9e2b55a5a64788a4ce63cf5`.
The local safe inspection artifact is `tmp/guide-hosted-staging-inspection.json`.
The new checks also require the current and latest uploaded versions to match,
with a single 100% deployment, before installing a secret.

Target: `https://rutgers-core-guide-staging.hhe7.workers.dev/guide-assist`.
Account: `e098ee5f6ce13cd7dc6ad6630c286a82`.
The previous successful Access API check and the user's actual anonymous/allowed
browser tests establish the existing exact-host/email-only protection. We do not
change that application/policy or the account's workers.dev subdomain.

## Access and CORS: an observed browser limitation

A real cookieless OPTIONS probe from `https://jl42r.github.io`, requesting POST
with Content-Type, returned **403 with no Access-Control-Allow-Origin or
Access-Control-Allow-Credentials**. Browsers omit cookies from preflight even
after login. The existing tour client also uses `credentials: 'omit'` and the
Worker does not emit credentialed-CORS permission. The current Pages-to-staging
browser flow therefore is **not accepted as working**.

For this first test, use an authenticated staff HTTP request to Cloudflare with
the required Pages Origin header. That tests the hosted Worker/provider, not a
browser integration. The existing Access email-only policy remains in force;
there is no service-token bypass or public API key in the frontend.

The helper uses the allowed user's **staging application's `CF_Authorization`
cookie**, entered in a hidden local prompt. In the browser already authenticated
to staging, find that exact cookie under DevTools > Application/Storage > Cookies
for `rutgers-core-guide-staging.hhe7.workers.dev`. Copy only its JWT value, not a
Cloudflare dashboard login cookie. Enter it only into the helper's local hidden
prompt; never paste it into chat, a command literal, Git, screenshots or logs.
Clear the clipboard after entry if it was copied. The helper sends it only to the
fixed staging URL, follows no redirects and clears the temporary environment
variable. It does not save the cookie or raw HTTP headers/bodies.

`cloudflared` was not found on this machine, so this procedure requires no new
client installation or new Access policy. Future browser acceptance needs a
separately reviewed Access OPTIONS/CORS/credential solution and a real browser
test. Do not loosen CORS to `*`, allow Everyone, or embed service credentials.
[Cloudflare Access CORS documentation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/cors/).

## One-request safeguards

The ordinary `worker/wrangler.staging.jsonc` remains the disabled rollback config.
`node dev/prepare-guide-cloudflare-test.js` generates an ignored, temporary
`worker/tmp/guide-one-search.jsonc` targeting the **same staging Worker, existing
SQLite namespace, binding and migration**. It sets:

| Setting | Temporary value |
| --- | --- |
| Guide/search | Both `1`, solely for this reviewed test |
| workers.dev / preview URLs | `true` / **`false`** |
| Model | `gpt-5.4-mini-2026-03-17`, standard tier, store false |
| Allowed paid question | Exact Spring 2027 question below, empty prior context, web consent true |
| Allowed route/origin | Exact staging hostname + `/guide-assist`; Pages Origin only |
| Provider attempts | **One total lifetime attempt** in the existing durable ledger |
| Money reservations | **612,700 micro-USD ($0.6127)** daily and lifetime |
| Expiry | Ten minutes from configuration generation; checked again before reservation |
| Search | One required `web_search` call; Rutgers domain filter; at most 500 output tokens |
| Retry/refund | None, including timeout, 401, 429, upstream failure or invalid citations |

The existing ingress limits, provider deadline, payload bounds, persistent money
ledger and client HMAC remain active. The one-attempt cap is global, not per
browser/IP/isolate; it survives restart and day rollover. An earlier provider
attempt in this namespace will cause the test to fail closed. Do not reset/delete
the namespace, reset counters, rotate the HMAC to evade limits, raise the cap or
delete the CLI's attempt marker to get a second try. A further attempt requires
new review, preserving spending history. Failures consume their reserved attempt.

The CLI additionally creates `tmp/guide-cloudflare-search-attempt.lock` before its
single HTTP request and refuses another invocation. That lock may remain even
when authentication/transport fails before a paid call. It is not auto-removed.
It checks the deployed one-shot guard, expiry, secrets and all 116 facts before
sending a paid test request. No alternate question is accepted by the Worker.

$0.6127 conservatively reserves two full 400k input passes, 600 output tokens and
one $0.01 search fee at reviewed rates; actual billing should be much lower for
a short question, but must be checked in the account. It is a reservation bound,
not an OpenAI billing guarantee. Cloudflare/Access charges and subscription fees
are separate and are not capped by this provider ledger.
[Model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini),
[search pricing](https://developers.openai.com/api/docs/pricing).

## A. Install secrets while staging is disabled — not executed

Use a new dedicated PowerShell window. First confirm disabled remote state:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
node dev/check-guide-cloudflare-staging.js --inspect
if ($LASTEXITCODE -ne 0) { throw 'Do not upload secrets or enable testing.' }
```

Only after authorizing the secret writes, run:

```powershell
.\dev\guide-cloudflare-private-input.ps1 -Action OpenAISecret
node dev/check-guide-cloudflare-staging.js --install-hash-secret
node dev/check-guide-cloudflare-staging.js --inspect
```

The first command reads your OpenAI project key with `Read-Host -AsSecureString`.
The key is piped to Wrangler stdin by a child process; it is never a command
argument, displayed output or file. Its underlying command is exactly:

```text
worker/node_modules/.bin/wrangler.cmd secret put OPENAI_API_KEY --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
```

The second command generates 32 random bytes privately and uses the same scoped
`secret put GUIDE_CLIENT_HASH_SECRET`; it preserves an already installed HMAC
secret. Only secret names are inspected/printed. The OpenAI key should belong to
a dedicated project with permission for the reviewed model/search and provider
usage controls; do not send it through chat or use a `VITE_` variable.

**Important:** `wrangler secret put` creates and immediately deploys a new Worker
version. It is an external mutation, not just a local setting. The helper checks
both current/latest versions are the same disabled deployment, and rechecks
disabled flags, route, previews, knowledge and secret names after the write.
Install secrets **before** the paid test profile. Avoid concurrent dashboard or
CLI configuration changes during this procedure.

A Worker secret write does not edit the separate hostname Access application or
its policy. The disabled guard returns before reading provider credentials or
reserving paid work. Thus installing the key under these checked conditions does
not activate AI or remove Access. Keep the flags off until step C.
[Cloudflare secret deployment behavior](https://developers.cloudflare.com/workers/configuration/secrets/).

## B. Prove authenticated staff access without spending — not executed

With the authorized staging session's cookie available only to you locally:

```powershell
.\dev\guide-cloudflare-private-input.ps1 -Action AccessProbe
```

Require `authenticatedWorkerReached: true`: the cookie-authenticated POST must
reach the Worker's **503 `guide_disabled`** response with the Pages Origin. The
script separately probes browser-style OPTIONS without the cookie and records
the actual result in `tmp/guide-cloudflare-access-probe.json`. This does not claim
browser CORS works. Resolve authentication failures before enabling the test.

## C. Enable once, execute once, disable in finally — not executed

After explicit approval for this hosted paid test, run the complete block below.
It generates the expiry immediately before deployment. Do not pre-generate a
config, wait ten minutes and then use it. Review `Get-Content` output before
continuing; it contains no credentials.

```powershell
node dev/prepare-guide-cloudflare-test.js
if ($LASTEXITCODE -ne 0) { throw 'Temporary profile preparation failed.' }
Get-Content worker/tmp/guide-one-search.jsonc
```

The actual enabling, test and disabling commands are:

```powershell
$guidePreviousAccount = $env:CLOUDFLARE_ACCOUNT_ID
$guidePreviousMetrics = $env:WRANGLER_SEND_METRICS
try {
  $env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
  $env:WRANGLER_SEND_METRICS = 'false'
  worker/node_modules/.bin/wrangler.cmd deploy --config worker/tmp/guide-one-search.jsonc --name rutgers-core-guide-staging
  if ($LASTEXITCODE -ne 0) { throw 'Test deployment failed.' }
  .\dev\guide-cloudflare-private-input.ps1 -Action Search
} finally {
  try {
    worker/node_modules/.bin/wrangler.cmd deploy --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
    if ($LASTEXITCODE -ne 0) { Write-Warning 'Disabling failed. Keep the one-shot cap; immediately retry only this disabled-config deployment.' }
  } finally {
    $env:CLOUDFLARE_ACCOUNT_ID = $guidePreviousAccount
    $env:WRANGLER_SEND_METRICS = $guidePreviousMetrics
  }
}
node dev/check-guide-cloudflare-staging.js --inspect
```

The Search action privately prompts for the staging Access cookie again. It
sends exactly one request to the **hosted Worker**, never directly to OpenAI:

> Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?

The finally block deploys the ordinary staging config with Guide/search both `0`,
workers.dev on, previews off and the same durable namespace. It retains backend
secrets and spending history. If disabling fails, the ten-minute expiry and
persistent one-attempt cap remain independent safeguards. Do not enable production
or edit Access during recovery. `--keep-vars` must not preserve test overrides.

Manual emergency disable, using the same verified account:

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
worker/node_modules/.bin/wrangler.cmd deploy --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
```

## D. Review real retrieval, citations and cost

On success, the CLI writes `tmp/guide-cloudflare-search-<timestamp>.json` and
`.html`. The HTML has escaped text and clickable Rutgers HTTPS citation anchors,
with `noopener noreferrer`. Reports contain public answer/citations and deployed
code hash; no credentials, cookie, raw provider body or request headers.

The Worker accepts an answered search only after a **completed `web_search_call`**
and verifies each citation URL belongs to its retrieved Rutgers source trace.
The tool is required, domain-filtered and limited to one call. A local-knowledge
or model-memory answer cannot satisfy this test. Fake tests check missing,
foreign/lookalike and untraced citations; they do not replace the real test.

Open the actual report's citation pages. Require an official calendar URL,
Spring **2027** and the appropriate New Brunswick/program scope. The currently
checked [New Brunswick registrar calendar](https://nbregistrar.rutgers.edu/undergrad/s27ugcal.htm)
lists **January 19, 2027** as the first day of classes. This is a manual acceptance
reference, not a hardcoded test answer or approved local fact. Verify every extra
claim and actual billed usage. A valid URL alone does not prove semantic accuracy.

If the single request times out, is denied, returns unavailable or has incorrect
sources/date, retain the artifacts/attempt marker, disable paid flags and report
the failure. Do not silently retry, reset the ledger or manufacture a passing
answer. Real search/citation accuracy remains untested until this block is approved
and run. Public browser integration/CORS remains a separate release gate.
