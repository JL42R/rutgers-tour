# Public CORE Guide: browser integration and remaining release gates

**2026-11-29 update:** main `af18e6b` is now published and the owner reports all
five public tour acceptance checks passed. Use the
[coordinated activation review](GUIDE_PUBLIC_ACTIVATION.md) for the next steps,
current production inspection, proposed one-day expo profile and backend-first rollback.
The current $1/$2 development limits stay installed until separate approval; the
new $90 cumulative expo proposal and model/capacity review are in
[the expo review](GUIDE_EXPO_REVIEW.md).
The earlier push/route instructions below are historical preparation evidence.

**Historical pre-publication next step:** the user passed real production browser connectivity from
`https://jl42r.github.io/rutgers-tour/`: readable HTTP 503 `guide_disabled`.
Production routing is on, all three secrets exist, and both paid flags remain off.
Do not repeat the route deployment or secret installation. Review the
[complete latest-main integration](GUIDE_FINAL_INTEGRATION.md) before a separately
authorized direct-main push (which auto-publishes Pages), then separately review
public AI activation. Earlier setup evidence below is retained as history.

Prepared locally on `codex/ai-live-development`, with the actual tour integration
in the existing `tmp/guide-launch-integration` worktree on
`codex/ai-guide-launch-integration`. No production/staging deployment, paid request,
secret change, Access change, push or merge was performed during this preparation.

## Real search accepted; presentation corrected

The user reported successful hosted test two and independently verified Tuesday,
January 19, 2027 against the Rutgers Scheduling and New Brunswick Registrar pages.
The saved public result `tmp/guide-cloudflare-search-1795881623020.json` has status
`answered` and two annotations of the **same Scheduling URL**. The result does not
establish that the Registrar page was cited by the model. We do not insert it.

Source lists now deduplicate by the validated full URL, retaining its query string,
original attribution and every validated annotation span. Original answer text and
offsets remain available; display/narration use plain prose with safe source links
in a separate list. Markdown citation syntax and bold delimiters no longer leak
into that presentation. No provider HTML is interpreted, and no alternative source
is manufactured. Unknown links never become clickable citations. The original
successful artifacts remain unchanged; a repaired preview is
`tmp/guide-cloudflare-search-1795881623020.presentation-fixed.html`.

Read-only staging inspection confirmed disabled version
`0c0f2761-92cb-41a5-9ca6-fa20fbcf8e5f`, both paid flags `0`, previews off, both
existing secrets, the original namespace and all 116 exact approved fact IDs/texts.
The existing hostname Access policy and first/second attempt history are untouched.
The successful live answer is test evidence, not a new approved knowledge record.
Before the user's disabled-first deployment, an account-scoped administrative GET
returned 404. Production now exists with all three secret names installed; see the
current route review. That earlier result was resource inventory evidence, not an
inference about Access from a public URL's status.

## Separate public endpoint and defense

| Property | Protected staging | Prepared public Worker |
| --- | --- | --- |
| Worker | `rutgers-core-guide-staging` | `rutgers-core-guide` |
| Host | `rutgers-core-guide-staging.hhe7.workers.dev` | `rutgers-core-guide.hhe7.workers.dev` |
| Login | Existing email-only Cloudflare Access | No visitor login; server-verified Turnstile |
| Configuration | Existing `worker/wrangler.staging.jsonc` | `worker/wrangler.jsonc`, entry `src/public-guide.js` |
| Current checked-in switches | Guide/search `0`, workers.dev on, previews off | Guide/search `0`, workers.dev off, previews off |
| Persistence | Existing staging namespace/history | New production namespace, same class and stable object name; never bind staging namespace |

Public requests carry a fresh `X-Guide-Turnstile` challenge response. Only the
widget's **public site key** goes into the browser configuration. The server
calls Siteverify using `GUIDE_TURNSTILE_SECRET_KEY`, checks success, hostname
`jl42r.github.io`, action `core-guide` and the five-minute challenge timestamp.
Redirects, malformed responses and failures fail closed. No visitor receives an
OpenAI key, secret key, Access cookie, service token or persistent bearer credential.

Turnstile is bot mitigation, not proof of a visitor's identity. CORS/Origin are
browser boundaries, not authentication. An attacker spoofing Origin still needs
a valid challenge and remains subject to the durable limits. Before verification,
the existing HMAC/IP admission limits bound verification flooding. After successful
Siteverify, the same global Durable Object atomically consumes a SHA-256 token
digest for six minutes. Concurrent or closely spaced reuse is rejected even if
Siteverify accepts both during its documented propagation window. Raw tokens are
never stored. Retained proof records are bounded at 512.
[Cloudflare validation and convergence documentation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

Every provider dispatch still reserves money before HTTP, retains lifetime attempts
and spending across restarts, bounds payload/output/time, rejects redirects, and
never automatically retries or refunds failures. The proposed production limits
are **$1/day, $2 lifetime, 20 lifetime provider attempts**, with existing four
provider calls per client/minute, two concurrent leases, eight admissions per
client/minute and 500 admissions/day. A web search conservatively reserves
**$0.6127**; generation/verification each reserve **$0.028812** at the reviewed rates.
Thus this initial public proposal supports at most one full search reservation/day
and three lifetime if no other usage. Review demonstration capacity before launch;
do not silently increase limits or reset a namespace. Reservations are not actual
bills; Cloudflare/Access and provider account fees/usage remain separate.

## Actual hallway UI and CORS

The integration worktree preserves its existing `src/main.js` registration and
scripted guides. `src/dialogue.js` adds one optional provider form-mount hook and
includes the challenge iframe in its existing keyboard-focus controls.
The public provider mounts a managed Turnstile widget inside the question form;
Ask remains disabled until verification succeeds. Each question/follow-up gets a
new proof. Cancel/close clears the widget and pending client work. Scripted NPC
completion, navigation, splats, portraits, mobile controls and geometry are unchanged.
The isolated stale route-off staging config was synchronized to the already-reviewed
live route-on/paid-off configuration; its Access hostname remains separate.

The client uses `credentials:'omit'`, sends no Authorization or Cookie header, pins
the public endpoint and maintains ID-only approved-topic context plus the existing
opt-in public-question follow-up behavior. Live web information remains distinct
from the 116 approved facts. Both source links and narrated text use the safe renderer.
The UI stays **disabled**. The user's managed widget public site key is configured
in the isolated worktree: `0x4AAAAAAGXS6jAv0DS_GRS-` (no square brackets).
The user reports hostname `jl42r.github.io`, managed mode and pre-clearance off.
The private secret remains with the user and has not been requested/read/installed.

Public OPTIONS requires the Pages Origin, POST, and only Content-Type plus
X-Guide-Turnstile. It returns 204 with the exact allow-origin and allow-headers;
there is no wildcard or credential allowance. OPTIONS does no challenge/provider
work. Allowed-origin POST responses, including safe 403/429/503 errors, carry CORS
headers. Staging's Access-preflight restriction is not bypassed or loosened.

The isolated `node dev/check-guide-public-browser.js` launches a fresh headless
Chrome profile and runs the actual dialogue/provider at a simulated HTTPS Pages
origin. All network is intercepted; the real local workerd executes the Worker,
with fake Siteverify/OpenAI responses. It verifies automatic preflight, three POSTs,
fresh challenges, cleaned/deduplicated search display/narration, local folding-machine
answers and follow-ups, no script completion, and browser rejection without CORS.
Artifacts include a screenshot and a safe JSON report under `tmp/public-browser-*`.
This is **real browser behavior with mocked transport**, not a production deployment,
real Turnstile challenge acceptance, NVDA acceptance or a new paid retrieval test.
The successful visible-dialogue screenshot/report is under
`tmp/public-browser-1795884723744/` in the integration worktree. Original full
suite results are **999/999** on the AI branch and **1026/1026** on the integration
branch; both production builds and the 52-case real-release/64-case draft-gate
evaluations pass. Both configurations compile in Worker dry-runs; native simulated
search and SQLite restart checks pass. The existing large-bundle warning remains.

## Exact remaining requirements, in order

1. Review the local integration diff with the team against their current main.
   Keep our two worktrees separate; no teammate branch/worktree has been modified.
   Keep the original 116-fact release/profile/catalog unchanged.
2. In the intended Cloudflare account `e098ee5f6ce13cd7dc6ad6630c286a82`, confirm the
   production name/hostname is available and has no login policy. Leave the existing
   staging Access application and `hhe7.workers.dev` account subdomain unchanged.
3. Widget setup is complete per the user: **Managed**, `jl42r.github.io`,
   pre-clearance **Disabled**. The public site key is configured in the isolated
   `src/guide-hosted-config.js`; `enabled:false` remains. The action is `core-guide`.
   Its corresponding private secret is still required by server-side Siteverify.
4. Only after deployment approval, deploy the production Worker **disabled and
   unrouted first**. Confirm the newly created GuideBudget SQLite namespace is
   separate from staging `729cba6777304894bc65bb6b73f26db0`. Use a dedicated
   PowerShell window in the integration worktree:

   ```powershell
   Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
   $ErrorActionPreference = 'Stop'
   if ((git branch --show-current) -ne 'codex/ai-guide-launch-integration') { throw 'Wrong branch.' }
   $env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
   $env:WRANGLER_SEND_METRICS = 'false'
   node dev/check-guide-cloudflare-production.js --check-config
   if ($LASTEXITCODE -ne 0) { throw 'Local disabled baseline verification failed.' }
   & .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.jsonc --name rutgers-core-guide
   if ($LASTEXITCODE -ne 0) { throw 'Disabled production upload failed.' }
   node dev/check-guide-cloudflare-production.js --inspect
   if ($LASTEXITCODE -ne 0) { throw 'Disabled production verification failed; do not install secrets.' }
   ```

5. With paid flags still `0` and the route/previews off, use the prepared hidden
   input helper in the same dedicated PowerShell window. These are external secret
   writes for user execution after approval, not actions executed during preparation:

   ```powershell
   .\dev\guide-production-private-input.ps1 -Name OPENAI_API_KEY
   .\dev\guide-production-private-input.ps1 -Name GUIDE_TURNSTILE_SECRET_KEY
   .\dev\guide-production-private-input.ps1 -Name GUIDE_CLIENT_HASH_SECRET
   node dev/check-guide-cloudflare-production.js --inspect
   if ($LASTEXITCODE -ne 0) { throw 'Disabled production verification failed.' }
   ```

   The first two commands prompt with `Read-Host -AsSecureString`; enter only the
   actual private value, never the public site key or brackets. HMAC is generated
   privately from 32 random bytes; an existing HMAC is retained. Private input is
   passed to a child process in a temporary environment variable and then Wrangler
   stdin, never command arguments or files. The environment variable and BSTR are
   cleared in `finally`; stdout/stderr from Wrangler are captured and not echoed.
   No transcript, verbose HTTP log, screenshots of input or shell literals with
   credentials. Clear the clipboard afterward if used. Never put secrets in chat,
   Git or `VITE_*` variables. Staging secrets are not read or overwritten.

   The underlying write is `wrangler secret put <NAME> --config worker/wrangler.jsonc
   --name rutgers-core-guide`, pinned to the specified account. **Secret put deploys
   a new Worker version.** The helper checks current/latest disabled/unrouted state,
   namespace separation and 116 deployed facts before and after every write. It
   rejects enabled flags, routing/previews, pending versions, plaintext credentials,
   a staging target/namespace and the public site key used as private input.
   Avoid concurrent dashboard/CLI configuration changes during these steps.
   Secret writes do not edit Access, routing or the two paid flags.
   [Cloudflare secret deployment behavior](https://developers.cloudflare.com/workers/configuration/secrets/).
   Confirm provider project/model/search access and monitor actual billed usage.
6. Review the proposed public money/request caps. With approval, enable only the
   production workers.dev route while **both paid flags remain off**. Keep previews
   off. Verify anonymous access has no Cloudflare login, automatic OPTIONS from the
   actual Pages origin succeeds, and an allowed-origin POST reads 503 `guide_disabled`.
   A forbidden Origin or extra preflight headers must be rejected.
7. Separately authorize a bounded public acceptance test with real Turnstile and
   paid AI/search. Check rejected/missing/reused proofs incur no provider calls,
   valid proofs answer through the NPC, citations are accurate/clickable, follow-ups
   retain context and missing/upstream/budget errors are graceful. Keep all caps
   and retain the resulting production ledger. The successful Access-protected
   staging test does not establish this production edge acceptance.
8. Complete actual keyboard/mobile/3D/NVDA acceptance, especially existing #33.
   Then explicitly authorize the website activation switch, team integration,
   reviewed direct Git integration/push and Pages publication. No PR is planned;
   none of those actions is implicit in local preparation.

Emergency backend rollback after an authorized launch: use the account-pinned
production command above with the committed config (both flags `0`, route off).
Disable the frontend switch and publish only after separate approval. Retain the
same Worker name, class, object name, namespace, secrets and ledger. Staging rollback
remains its own disabled staging configuration; never use its namespace as a public one.

Exact backend rollback, from the integration worktree after separately authorized
deployment (the repository config remains disabled/unrouted):

```powershell
$env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
node dev/check-guide-cloudflare-production.js --check-config
if ($LASTEXITCODE -ne 0) { throw 'Restore the reviewed disabled baseline before rollback; do not deploy modified enabled configuration.' }
& .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.jsonc --name rutgers-core-guide
if ($LASTEXITCODE -ne 0) { throw 'Rollback failed; retry only the disabled deployment.' }
node dev/check-guide-cloudflare-production.js --inspect
if ($LASTEXITCODE -ne 0) { throw 'Rollback verification failed.' }
```

Installing secrets leaves the entry guard `GUIDE_ENABLED !== '1'` returning 503
before credentials, challenge validation or budget reservations. Web search is also
off independently. The prepared commands cannot enable paid responses. After an
authorized upload, production inspection must show all three **secret names only**,
both flags `0`, route/previews `false`, the public guard, a separate namespace and
116 matching facts. Until the Worker exists this inspection intentionally stops;
it never creates or deploys a Worker as a side effect.
Keep `worker/wrangler.jsonc` as the disabled/unrouted rollback baseline. Future
activation must use a separate reviewed configuration; never enable this baseline
in place. The local `--check-config` guard makes no remote request and refuses an
enabled, rerouted or staging-bound configuration before deploy/rollback commands.

Previous disabled-first preparation validation: **1016/1016 AI tests**, **1043/1043 integration
tests**, both production builds, 52/52 approved-release and 64/64 draft gates,
Worker dry-run, PowerShell syntax parsing and actual Chrome CORS/NPC checks using
the configured site key with mocked Siteverify/provider transport pass. These
checks cover missing/wrong private secrets, replay, budgets and safe errors;
the actual private secret's validity remains untested until the user installs it
and separately authorizes real edge acceptance. An anonymous read-only staging
GET returned 302 to Access; administrative inspection confirmed its unchanged
disabled version and all 116 facts. At that earlier preparation production was
not yet created; the user has since deployed it and installed the secrets. No
private input, secret write or deployment was executed by the agent during preparation.

Validation commands (offline/fake only):

```powershell
$guideTests = @(rg --files test tests -g '*.test.js')
node --test @guideTests
npm.cmd run build
node dev/evaluate-guide-production.js
node dev/evaluate-guide-assistant.js
node dev/check-guide-native-workerd.js --second
node dev/check-guide-workerd.js --released
# In the isolated integration worktree only:
node dev/check-guide-public-browser.js
```
