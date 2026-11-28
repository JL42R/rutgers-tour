# Second controlled hosted Rutgers search

Prepared under the user's November 28 request. This prepares **one additional
provider attempt**, preserving the first failed attempt. No enabled deployment,
paid test, secret change, Access change, push or merge was performed.

Read-only inspection confirmed disabled version
`b3358ced-f089-447b-9e7d-cd3391066f3b`, current/latest at 100%. Its script hash
`20eed1a280ae6b3dda24592ab79680bc40362a616d0256e52664899461ccc03a`
exactly matches the corrected local disabled bundle from commit `4ea32301`.
Both flags are `0`, both secrets are installed, previews are off, the original
Durable Object namespace is intact and all 116 approved fact IDs/texts match.
Safe baseline evidence: ignored `tmp/guide-second-baseline-review.json`.

**This new second-allowance guard is local until deployed.** The already-deployed
redirect fix does not by itself support this profile. Step 1 deploys the new code
with both paid flags still off. The readiness command must pass before step 3.

## Fixed bounds and preserved history

| Control | Second-test value |
| --- | --- |
| Account / Worker | `e098ee5f6ce13cd7dc6ad6630c286a82` / `rutgers-core-guide-staging` |
| Protected hostname | `rutgers-core-guide-staging.hhe7.workers.dev` |
| Provider attempts | **2 cumulative**, requiring exactly **1 prior** reservation |
| Prior reserved amount | Exactly **612700 micro-USD ($0.6127)** in the original ledger |
| New allowance | **1 additional** provider attempt, no retry/refund |
| Money caps | **1225400 micro-USD ($1.2254)** daily/lifetime, including prior reservation |
| Incremental reservation | **612700 micro-USD ($0.6127)**; actual billed cost is separate |
| Expiry | Fresh ten minutes from generation; checked before admission/reservation/dispatch |
| Model | `gpt-5.4-mini-2026-03-17`, standard tier, `store:false` |
| Search | Required `web_search`, max one built-in tool call, low context, Rutgers domain filter, max 500 output tokens |
| Deadlines | Existing 10-second provider / 25-second client limits; timeout consumes the allowance |
| Routing | Existing staging workers.dev only; preview URLs off; no production routes |

The same `GuideBudget` class, `GUIDE_BUDGET` binding, `guide-budget-v1` migration,
namespace `729cba6777304894bc65bb6b73f26db0` and object name `guide-budget-v1`
are reused. No new namespace or object name is introduced. The original ledger
is never seeded, reset, deleted or refunded. An atomic reservation requires
`lifetimeAttempts === 1` and `lifetimeSpent === 612700`, then increments them to
2 and 1225400. Missing/mismatched history fails closed. After that transaction,
every subsequent reservation fails, including concurrent isolates, restarts,
new IPs, day rollover, redeployments and regenerated expiry values.

The prior ledger value is strongly supported by the first run's analytics, but
was not directly read remotely. If it differs, stop and inspect safe diagnostics;
do not repair/reset it to make a test pass. The fixed cumulative cap is **not**
permission for two new paid requests.
Missing, inconsistent or already-exhausted history returns a safe 429 before
provider dispatch. The admission guard also refuses to initialize a missing ledger.

The original `tmp/guide-cloudflare-search-attempt.lock` and old generated profile
remain untouched. Test two uses a separate permanent local marker,
`tmp/guide-cloudflare-search-second-attempt.lock`; it is created only after
deployment/profile/cookie checks and never automatically removed. Even if the
HTTP request fails before reaching the Worker, do not rerun it automatically.

The existing hostname Access application and Rutgers-email-only Allow policy
are unchanged. This is an authenticated **staff HTTP** test using the same
hidden-cookie helper. It does not establish browser CORS support: the earlier
Pages-origin anonymous preflight was 403. No Everyone policy, service-token
bypass, wildcard CORS, frontend credential or public routing change is added.

## 1. Deploy new guards while disabled — commands for review/execution

Use a dedicated PowerShell window in the authorized worktree. These deployment
commands are provided for user execution; they were not run during preparation.
They target staging only and do not execute Git push/merge commands.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
if ((git branch --show-current) -ne 'codex/ai-live-development') { throw 'Wrong branch.' }
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
$env:WRANGLER_SEND_METRICS = 'false'
node dev/check-guide-cloudflare-staging.js --inspect
if ($LASTEXITCODE -ne 0) { throw 'Disabled baseline verification failed.' }
& .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
if ($LASTEXITCODE -ne 0) { throw 'Disabled deployment failed.' }
node dev/check-guide-cloudflare-staging.js --inspect-second-ready
if ($LASTEXITCODE -ne 0) { throw 'Second-test guards, namespace, secrets or disabled flags failed verification.' }
```

Require both flags `0`, `providerManualRedirects:true`, `hasSecondSearchGuard:true`,
the original namespace, both secret names, previews off and 116 matching facts.
Do not upload or rotate secrets: both already exist. The readiness command makes
only Cloudflare administrative reads, not a Guide/provider request.

## 2. Check staff authentication while disabled

Have the authorized staging application's `CF_Authorization` cookie ready locally.
Never paste it into chat or a command literal. The helper reads it with
`Read-Host -AsSecureString`, sends it only to the fixed staging URL and clears its
temporary environment variable in `finally`. Use no transcript, verbose HTTP log
or screenshot of credentials. If copied, clear the clipboard afterward.

```powershell
.\dev\guide-cloudflare-private-input.ps1 -Action AccessProbe
```

Require `authenticatedWorkerReached:true`: the authenticated request reached
503 `guide_disabled`. This makes no provider call and creates a uniquely named
safe probe artifact, preserving the earlier probe. Resolve failures while disabled.
Confirm an anonymous browser still redirects to Access and only the allowed
Rutgers account enters staging. This procedure changes no Access application.

## 3. Enable once, test once and disable in finally — not executed

Only execute this block after separately authorizing activation and the single
paid test. Have the valid cookie ready before starting. Regenerate the expiry
inside the block immediately before deployment; do not reuse the preparation
artifact's expiry. Run the whole block so rollback is armed before activation.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
if ((git branch --show-current) -ne 'codex/ai-live-development') { throw 'Wrong branch.' }
$guidePreviousAccount = $env:CLOUDFLARE_ACCOUNT_ID
$guidePreviousMetrics = $env:WRANGLER_SEND_METRICS
try {
  $env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
  $env:WRANGLER_SEND_METRICS = 'false'
  node dev/check-guide-cloudflare-staging.js --inspect-second-ready
  if ($LASTEXITCODE -ne 0) { throw 'Disabled readiness verification failed.' }
  node dev/prepare-guide-cloudflare-test.js --second
  if ($LASTEXITCODE -ne 0) { throw 'Second profile preparation failed; preserve both attempt markers.' }
  Get-Content worker/tmp/guide-second-search.jsonc
  & .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/tmp/guide-second-search.jsonc --name rutgers-core-guide-staging
  if ($LASTEXITCODE -ne 0) { throw 'Second test deployment failed.' }
  .\dev\guide-cloudflare-private-input.ps1 -Action SecondSearch
} finally {
  try {
    & .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
    if ($LASTEXITCODE -ne 0) { throw 'Disabling failed. Retry only the disabled deployment; never retry the paid test.' }
    node dev/check-guide-cloudflare-staging.js --inspect-second-ready
    if ($LASTEXITCODE -ne 0) { throw 'Disabled rollback verification failed; inspect staging before any further action.' }
  } finally {
    $env:CLOUDFLARE_ACCOUNT_ID = $guidePreviousAccount
    $env:WRANGLER_SEND_METRICS = $guidePreviousMetrics
  }
}
```

The hidden `SecondSearch` action runs exactly:
`node dev/check-guide-cloudflare-search.js --allow-second-paid-request`.
It does not call the first-attempt action or delete the first marker. The CLI
checks current/latest rollout, manual redirects, second guard, original namespace,
facts, installed secrets, exact profile and expiry before creating the second
marker and making one HTTP request. Server-side durable limits remain authoritative.

Question:

> Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?

Emergency disable, using the dedicated account-pinned PowerShell window:

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
& .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.staging.jsonc --name rutgers-core-guide-staging
node dev/check-guide-cloudflare-staging.js --inspect
```

Do not use `--keep-vars`, the first test profile, a new object/namespace, counter
reset or marker deletion. If rollback fails, the fixed cumulative cap and expiry
still fail closed. Keep Access protection intact and retry only disabling.

## 4. Evidence and remaining acceptance

The provider schema retains required one-call search, Rutgers-only filtering and
`include:['web_search_call.action.sources']`. A successful answer requires one
completed search trace, retrieved official Rutgers URLs and valid citation spans
bound to those URLs. The [Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create),
[web-search guide](https://developers.openai.com/api/docs/guides/tools-web-search)
and [model reference](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
were rechecked. Native local workerd checks exercise the actual fetch parser,
provider payload, mocked citations, redirects and 401 responses; no live model
request or real source-accuracy result is implied.

Failure journals: `tmp/guide-cloudflare-attempt-<time>-<uuid>.json`. They contain
fixed categories, HTTP statuses and safe provider diagnostics, never cookies,
request headers, keys, raw exception strings or provider error bodies. A failure
does not trigger retry. Success produces projected public JSON and clickable
HTML under `tmp/guide-cloudflare-search-<time>.*`; inspect the cited Rutgers pages
and confirm campus/calendar scope and semester start before accepting the answer.

The additional **$0.6127 reservation** is a conservative existing bound, not an
actual-charge guarantee. Provider model/search fees may apply to the next request
even if it times out or fails validation; verify actual usage in the OpenAI project
dashboard. Cloudflare/Access subscriptions and usage are separate. No paid usage
was incurred by preparation. Actual hosted retrieval/citation accuracy, key/project
permissions and provider billing remain live acceptance steps.

Local validation: **987/987 tests**, 52/52 approved-release evaluations and 64/64
draft-publication gates pass, together with the production build, all three Worker
dry-runs, native first/second mocked-fetch checks, and released/one-shot SQLite
restart checks. Existing Vite bundle-size warning remains. The generated local
profile is a review artifact; always regenerate its expiry in step 3.
