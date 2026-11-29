# Public route connectivity review — AI remains disabled

> Completed since this preparation: the user verified a real Pages-origin POST
> with readable HTTP 503 `guide_disabled`. Read-only inspection now shows version
> `e1127eff-aba0-4428-8cb5-17883a0c4176`, route on, previews off and both paid flags
> off. Do not rerun the deployment below for GitHub integration. The current step
> is [local combined integration review](GUIDE_FINAL_INTEGRATION.md); older account
> evidence and deployment commands below are retained as history.

Order agreed with the user: **Cloudflare verification, reviewed integration into
latest main without a pull request, then public AI activation**. This preparation
does not authorize or execute a deploy, push, merge, secret write or paid request.

## Current account evidence

Read-only inspection confirmed account `e098ee5f6ce13cd7dc6ad6630c286a82`,
subdomain `hhe7`, production Worker `rutgers-core-guide`, current/latest version
`54fa109f-9a21-4220-939f-571b2cd6bc50` at 100%. Both paid flags are `0`, route and
previews are off, all 116 fact IDs/texts match the approved release and all three
secret names are present. No secret values were read.

Production namespace: `160d2698e5404b4fbefc0c125ed5295f`.
Protected staging remains separate at `rutgers-core-guide-staging`, namespace
`729cba6777304894bc65bb6b73f26db0`, disabled version
`0c0f2761-92cb-41a5-9ca6-fa20fbcf8e5f`, previews off. Its Access application and
email policy are unchanged. Do not reinstall or rotate any secrets for this step.

## The minimal change

`worker/wrangler.jsonc` stays the committed **route-off, paid-off rollback config**.
The local `--prepare-route` command generates ignored
`worker/tmp/guide-production-route.jsonc`. Relative to the rollback configuration,
it changes only `workers_dev:false` to `true`, plus the entry's relative path to
`../src/public-guide.js` because the file is under `worker/tmp`.

The target is only `https://rutgers-core-guide.hhe7.workers.dev/guide-assist`.
Guide/search stay `0`, previews stay false, account/name, model, all variables,
budgets, bindings and migrations stay identical. `--check-route-config` rejects
other changes. Post-deploy inspection pins the existing production namespace and
requires all three secrets; no new budget object, migration or ledger is created.

Dry-run comparison found the baseline's compiled code exactly matches deployed
SHA-256 `6928fb81f92f01eda5ce56a3b37a6594600bc264a3ccb9995c98e0f06816c2c6`.
The generated route bundle has different esbuild **source-path comments only**;
after excluding those comments, its executable code is identical. The OpenAI
adapter, retrieval, citations, Turnstile replay guard and all durable controls
have no runtime source changes. Safe comparison evidence is in the integration
worktree's `tmp/production-route-code-review.json`.

## Exact deployment procedure — not executed

Run the complete block only after deployment authorization, from a dedicated
PowerShell window. It performs no Git operation and uploads no secret values.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$ErrorActionPreference = 'Stop'
if ((git branch --show-current) -ne 'codex/ai-guide-launch-integration') { throw 'Wrong integration branch.' }
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
$env:WRANGLER_SEND_METRICS = 'false'

node dev/check-guide-cloudflare-production.js --inspect-route-ready
if ($LASTEXITCODE -ne 0) { throw 'Production must be paid-off/unrouted with its original namespace and three secrets.' }
node dev/check-guide-cloudflare-production.js --prepare-route
if ($LASTEXITCODE -ne 0) { throw 'Route configuration preparation failed.' }
node dev/check-guide-cloudflare-production.js --check-route-config
if ($LASTEXITCODE -ne 0) { throw 'Unexpected route configuration changes.' }
Get-Content worker/tmp/guide-production-route.jsonc

& .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/tmp/guide-production-route.jsonc --name rutgers-core-guide
if ($LASTEXITCODE -ne 0) { throw 'Route deployment failed; inspect state or use the rollback block.' }
node dev/check-guide-cloudflare-production.js --inspect-route
if ($LASTEXITCODE -ne 0) { throw 'Routed paid-off state failed verification; use rollback.' }
node dev/check-guide-cloudflare-production.js --probe-disabled-route
if ($LASTEXITCODE -ne 0) { throw 'Disabled connectivity probe failed; do not enable AI.' }
```

Required post-state: route true; previews false; both paid flags `0`; same
production namespace, three secret names, public guard and 116 matching facts.
Avoid concurrent dashboard/CLI changes during deployment and checks.

The HTTP probe sends one OPTIONS, three invalid/empty-schema POSTs (missing,
invalid and repeated invalid token), and one forbidden-Origin OPTIONS. It expects
204, three readable 503 `guide_disabled` responses and a forbidden-Origin 403.
No cookie, Authorization header or real Turnstile token is used. Before and after
the probe, administrative checks require paid flags off and an unchanged deployment.
Safe success/failure artifacts use `tmp/guide-production-connectivity-*` filenames;
no raw responses, headers, tokens or private errors are saved.

These calls make no OpenAI request and do not touch the durable ledger while the
entry gate is disabled. Cloudflare request/resource/plan charges are separate
from the OpenAI reservation ledger. No paid flags, public website or staging
Access setting are changed by the prepared route-only deployment.

## Real browser validation before any GitHub integration

The command-line probe verifies HTTP/CORS **headers**, not browser enforcement.
Once the route is approved and enabled, open the existing live tour on GitHub
Pages. Its path can be `/rutgers-tour/`; its origin must be exactly
`https://jl42r.github.io`. No website update is needed for this check.

In that page's browser DevTools console, run this no-secret, invalid-body request:

```javascript
(async () => {
  if (location.origin !== 'https://jl42r.github.io') throw new Error('Open the real GitHub Pages tour first.');
  const response = await fetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist', {
    method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Guide-Turnstile': 'invalid-disabled-browser-probe' },
    body: '{}'
  });
  const value = await response.json();
  if (response.status !== 503 || value.error?.code !== 'guide_disabled') throw new Error('Unexpected disabled Worker response.');
  console.log({ status: response.status, code: value.error.code, browserCorsReadable: true });
})();
```

In Network, require an automatic OPTIONS 204 allowing only the Pages Origin,
POST/OPTIONS, Content-Type and X-Guide-Turnstile; then POST 503 with readable JSON.
There must be no Access login redirect, credential header, cookie requirement or
CORS error. The browser supplies Origin itself. Do not disable browser security,
add wildcard CORS, send an Access cookie/service token or expose a secret.
Preflight can be cached briefly; use a fresh private window/clear site data if
checking its first network appearance. Capture only status/code and non-sensitive
CORS metadata; do not export credential-bearing HAR files.

A direct address-bar GET has no Pages Origin and can return the Worker's
`origin_not_allowed` 403. That is expected and does not prove a CORS or Access
failure. Redirects to Access on this **production** host would be unexpected;
investigate any wider hostname policy without weakening protected staging.

While both flags are off, **every token** is intentionally rejected by the earlier
`guide_disabled` gate. This proves zero provider dispatch, not successful real
Turnstile validation. Mocked enabled-mode regressions separately verify missing,
invalid/expired and replayed tokens cannot dispatch a provider request, including
concurrent reuse and restart. The durable rate/money/attempt caps remain active
for a later authorized enabled phase; this route step does not consume or reset them.

## What needs the final frontend

Before integrating GitHub: account/namespace/secret inspection, route exposure,
real HTTP and actual Pages-origin console CORS/POST checks can all be completed.
The local Chrome harness also tests the actual NPC UI, configured public site
key, consent, citations, follow-up context, keyboard access and CORS denial with
all external transport mocked. Neither check is a new paid search test.
`node dev/check-guide-public-browser.js --disabled` additionally runs the real
browser against local native workerd with **both paid flags off**: readable 503
responses, CORS denial, zero provider calls and zero Siteverify calls. It uses no
real private key or production endpoint. The ordinary no-argument run retains the
enabled-mode NPC regression with fake providers.

After the Cloudflare connectivity gate passes: review and explicitly authorize
safe integration into the latest main **without a PR**. Recheck main's head at
that time; do not automatically merge/rebase/cherry-pick or push. Publishing the
integrated frontend still requires authorization. Its public switch remains off.
Only after that integration/release review should public AI activation and a
bounded paid test be separately authorized. End-to-end real widget/Siteverify,
approved/local and live cited answers inside the actual deployed tour, mobile,
pointer lock and NVDA acceptance require that real frontend and the later live
acceptance phase. Do not infer those passes from the disabled 503 check.

## Latest-main read-only integration report

GitHub's commit API resolved `main` to
[`4b9ffab0c10e64b024be8e491f98ecc541e9126b`](https://github.com/JL42R/rutgers-tour/commit/4b9ffab0c10e64b024be8e491f98ecc541e9126b)
on this review. This is exactly the base recorded for our isolated integration.
**There are no new main changes since that base.** The latest merge is #92,
mobile touch navigation/NPC interaction. That work is already present in the
integration baseline: joystick/touch camera, common E/Talk targeting, touch
dialogue close/instructions, analog doorway intent and Room 116 safety tests.
Preserve those changes and existing P1–P6 scripts/navigation. No dialogue/fact
refresh or new shared-file conflict is indicated by this read-only comparison.
No main/local teammate branch, remote ref or worktree was modified to inspect it.

## Rollback — exact guarded command

From the same account-pinned integration window, restore route off while leaving
paid flags off and retaining secrets, the original namespace and every budget record:

```powershell
node dev/check-guide-cloudflare-production.js --check-config
if ($LASTEXITCODE -ne 0) { throw 'Restore the reviewed disabled baseline; never deploy an edited enabled config.' }
& .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.jsonc --name rutgers-core-guide
if ($LASTEXITCODE -ne 0) { throw 'Rollback failed; retry only this route-off deployment.' }
node dev/check-guide-cloudflare-production.js --inspect-route-ready
if ($LASTEXITCODE -ne 0) { throw 'Route-off rollback verification failed.' }
```

Do not delete/reset Durable Objects or markers, rotate secrets, enable preview
URLs, deploy production paid flags, or change the account subdomain for recovery.

Validation for this preparation: **1027/1027 AI tests**, **1054/1054 integration
tests**, both production builds, 52/52 real-release and 64/64 draft-publication
evaluations, route/baseline Worker dry-runs, both real-Chrome mocked-transport
modes, native search and SQLite restart/persistence checks pass. PowerShell
deployment/rollback blocks parse. Existing large-bundle warning remains. The
actual routed Cloudflare endpoint and Pages-console test are **not run yet**,
because routing remains off and this task does not authorize deployment.
