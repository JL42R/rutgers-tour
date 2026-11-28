# Public CORE Guide: browser integration and remaining release gates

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
An account-scoped administrative GET for the production Worker's settings returned
404: `rutgers-core-guide` has not been created in this account. This is resource
inventory evidence, not an inference about Access from a public URL's status.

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
The UI stays **disabled** with a missing public site-key placeholder until reviewed.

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
3. Create a **managed Turnstile widget** restricted to `jl42r.github.io`. Put its
   public site key in the isolated `src/guide-hosted-config.js` `turnstileSiteKey`
   field, leaving `enabled:false`. The action is supplied by code as `core-guide`.
   Do not use dummy testing keys for release.
4. Only after deployment approval, deploy the production Worker **disabled and
   unrouted first**. Confirm the newly created GuideBudget SQLite namespace is
   separate from staging `729cba6777304894bc65bb6b73f26db0`. Use a dedicated
   PowerShell window in the integration worktree:

   ```powershell
   Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
   if ((git branch --show-current) -ne 'codex/ai-guide-launch-integration') { throw 'Wrong branch.' }
   $env:CLOUDFLARE_ACCOUNT_ID = 'e098ee5f6ce13cd7dc6ad6630c286a82'
   $env:WRANGLER_SEND_METRICS = 'false'
   & .\worker\node_modules\.bin\wrangler.cmd deploy --config worker/wrangler.jsonc --name rutgers-core-guide
   if ($LASTEXITCODE -ne 0) { throw 'Disabled production upload failed.' }
   ```

5. With paid flags still `0`, install production-scoped **Worker secrets** in the
   Cloudflare dashboard's encrypted secret fields: `OPENAI_API_KEY`, a new random
   `GUIDE_CLIENT_HASH_SECRET` (at least 32 characters), and the widget's
   `GUIDE_TURNSTILE_SECRET_KEY`. Never paste private values into chat, commands,
   logs, repository files or `VITE_*` variables. Do not overwrite staging secrets.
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
   Git push/PR/merge and Pages publication. None is implicit in local preparation.

Emergency backend rollback after an authorized launch: use the account-pinned
production command above with the committed config (both flags `0`, route off).
Disable the frontend switch and publish only after separate approval. Retain the
same Worker name, class, object name, namespace, secrets and ledger. Staging rollback
remains its own disabled staging configuration; never use its namespace as a public one.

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
