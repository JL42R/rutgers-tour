# Expo AI model, capacity and release review

**November 30 update:** use [the professor/expo runbook](GUIDE_PROFESSOR_DEMO.md) for current state, the separate guarded $9/$9/80 professor profile and exact commands. Demo: December 1 at 2 PM Eastern. Expo: December 2. The $90 profile below remains unchanged for verified later funding. Both pinned models remain untested in paid production. The large acceptance below is unsuitable for the professor balance.

2026-11-29 preparation only. The latest requirements are one expo day, approximately
50–100 visitors with follow-ups, $100 prepaid credit, $90 cumulative reservations
and a $10 intended buffer. They supersede the earlier $50 / multi-day proposal.
[Exact activation and emergency commands](GUIDE_PUBLIC_ACTIVATION.md) are separate.
No active model, spending setting, deployment, secret or teammate branch changed.

## Model recommendation and compatibility

| Property | GPT-5.4 mini | GPT-5.4 |
| --- | --- | --- |
| Pinned snapshot | `gpt-5.4-mini-2026-03-17` | `gpt-5.4-2026-03-05` |
| Standard input / output per million tokens | $0.75 / $4.50 | $2.50 / $15 |
| Responses, strict structured output, hosted web search | Supported | Supported |
| Expected speed | Faster; current tested integration | Slower; actual expo latency unmeasured |
| Expected quality | Suitable for bounded factual lookups | Stronger candidate for nuanced engineering explanations and qualifications |

The quality/speed comparison is an expectation, not a measured Rutgers result.
Official [mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) and
[full-model](https://developers.openai.com/api/docs/models/gpt-5.4) specifications
confirm the API features and prices. Full GPT-5.4 long-context pricing rises above
272k input tokens; do not reuse mini's search price bound for full-model search.

**Provisional choice:** full GPT-5.4 for approved-local generation and its independent
semantic grounding check, mini for one-search official Rutgers or reviewed technical
lookups, with full-model independent evidence verification for technical explanations.
This spends more where explanation matters, retains the known search adapter,
and avoids paying for a large full-model search context without evidence of benefit.
The current/default model remains mini; the proposed pair is inactive until a later
explicit expo-profile deployment. Do not silently substitute an unpinned alias.

Compatibility review: both paths use Responses, `store:false`, default service
pricing, bounded JSON bodies and supported strict schemas. The local generator uses
`tools:[]` and strict JSON output; web search is a separate request, not a search plus
JSON-schema combination. Trusted runtime selection pins each operation's model and
price; visitors cannot choose a model. No new temperature/reasoning parameters or
automatic model fallback have been added. Mini search retains its existing explicit
`reasoning:none`, 500-token output and one-tool-call limit. Generation remains at
600 tokens; the full model's documented default reasoning is none.

Offline public-handler checks validate both request shapes with injected fake
HTTP. **Real API acceptance, account permission and quality/latency are pending.**
First controlled paid questions must establish those before the expo go decision.

Quality limits are broader than model choice: local responses allow at most 800
characters and verified paraphrases at most 600 characters; canonical specialist
handoffs deliberately retain approved wording and directions. A larger model cannot
expand sparse evidence or override that safety rule. Aim for useful plain-language
3–5 sentences where evidence permits and natural follow-ups, not padding or invented
examples. If the real rubric fails because of length, retrieval or canonical wording,
stop and review a focused change; do not relax grounding to make an answer sound fluent.

## Spending-control audit and proposed expo profile

Current deployed defaults remain $1/day, $2 lifetime, 20 attempts, mini throughout.
Previously the implementation also hard-rejected >$5/day and >$10 lifetime and
stopped at 100 provider calls/day. Editing only configuration values could not work.
Inactive `core-expo-2026-v1` support now explicitly validates the proposed model,
prices, $90/$90 caps and 600 attempts. Partial/unknown profiles fail closed.

The required daily field is **$90, equal to the cumulative $90 field**, not a second
restrictive allowance. Because `dailySpent <= lifetimeSpent`, the daily check can
never block a legitimate reservation earlier than the cumulative check. The same
argument applies to 600/day provider calls versus 600 lifetime attempts. There is
no expo daily ceiling of $1, $20 or $40. Cumulative reservations persist over midnight,
restarts, deployments and emergency off/on cycles; no namespace/ledger reset occurs.
Existing production acceptance usage counts toward the $90, rather than being refunded.

| Proposed control | Value / behavior |
| --- | --- |
| Lifetime reservations | $90 total; no automatic refunds |
| Required daily field | $90, mathematically redundant with cumulative cap |
| Lifetime/provider-call day cap | 600 / 600; a question may use two attempts |
| Provider calls per IP/minute | 20 (shared campus/NAT caution) |
| Global provider calls/minute | 120, durable atomic counter |
| Admissions per IP/minute / day | 30 / 2,000 |
| Concurrent provider leases | 6, atomically reserved before provider HTTP |
| Lease expiry | 45 seconds; release frees concurrency, never refunds money |
| Per-call timeout / browser timeout | 15 seconds / 45 seconds in explicitly selected expo UI |
| Automatic retries | None; neither server nor client retries failed paid calls |
| Proofs | Fresh managed Turnstile per question; server validation plus global atomic replay rejection |
| Scope | Same 116 facts/three zones; local-first, consent; official Rutgers or reviewed technical sources |

A 150-attempt cap is too low: 100 visitors plus 50 follow-ups can need 300 provider
attempts when all are two-call local answers. 600 supports up to 300 such turns,
subject to dollars, prior usage and abuse. Canonical routes normally use one call;
unsupported/clarification can use zero. Failed provider dispatch, 401/429, timeout,
invalid JSON/citations and cancellation retain reservations and attempts. There is
no provider retry/refund based on a cheaper actual invoice.

Source-aware technical research adds a tool-free evidence-verification dispatch.
Its total is **$0.708740 / two attempts** ($0.612700 + $0.096040), with no reduction
of either existing bound. Mixed local anchors are deterministic and do not add a
generation call to that turn. 160 local + 40 technical turns reserve **$59.0824 /
400 attempts**; before prior usage, all-technical capacity is 126 turns. See
[the source policy, cost scenarios and evidence limits](GUIDE_SOURCE_AWARE_RESEARCH.md).

## Realistic invoices versus conservative reservations

Full-model local reservation per dispatch:
`ceil((34,816 * 2,500,000 + 600 * 15,000,000) / 1,000,000)` = 96,040 micro-USD.
The byte/token bound and protocol overhead remain unchanged. Generation plus
verification therefore reserves up to **$0.192080/question**. Its small bounded
input cannot reach the full model's long-context price threshold.

Mini search reserves **$0.612700**: two full 400k input passes, 600 output tokens,
and a $0.01 tool fee. This greatly exceeds normal lookup bills but remains the
reviewed safe upper bound. `low` search context alone is not a hard token cap.
The current [web-search documentation](https://developers.openai.com/api/docs/guides/tools-web-search)
also describes a 128k search window and returned-token controls. They suggest a
future tighter bound may be supportable, but we have not validated their exact
accounting/behavior with this pinned model and deployed adapter. Do not lower a
hard reservation merely because average observed usage is smaller. No price-bound
reduction or new search parameter has been applied here.

A naive full-model replacement using two full 1.05M contexts and long-context
multipliers would reserve about **$10.5235/search**, allowing only eight such calls
under $90. The old guard also explicitly rejects full-model search. Supporting it
requires a separately verified tool/accounting bound and output/reasoning evaluation.
The proposed hybrid avoids that unsupported substitution.

At the documented [standard model/tool prices](https://developers.openai.com/api/docs/pricing),
illustrative local calls using 500–3,000 input and 100–500 output tokens each cost
$0.00275–$0.015, or $0.0055–$0.03 for two calls. A mini lookup with 5k–50k total
input and 500 output tokens costs $0.016–$0.04975 including search. These are
arithmetic examples, not production measurements or guarantees. For 160 local
questions and 40 searches, that illustrative invoice is $1.52–$6.79 even though
$55.2408 is reserved. No cache discount is assumed. Measure reasoning/output tokens
and actual usage in the funded project; Cloudflare fees/taxes/unrelated traffic
are not covered by this model-token arithmetic.

| Visitor turns (local + search) | Maximum reservation | Maximum provider attempts |
| --- | ---: | ---: |
| 120 + 30 = 150 | $41.4306 | 270 |
| 160 + 40 = 200 | $55.2408 | 360 |
| 140 + 60 = 200 | $63.6532 | 340 |
| 240 + 60 = 300 | $82.8612 | 540 |
| 200 + 0 = 200 | $38.4160 | 400 |
| 0 + 146 = 146 | $89.4542 | 146 |

Acceptance and any previous production history reduce remaining capacity. The
$10 buffer assumes a dedicated funded organization/project with at least $100
available and no unrelated spending/auto-reloads. It is not a guarantee about all
account activity. The Worker cannot read the owner's credit balance. A public bot
with valid proofs can spend the shared allowance; someone must monitor the expo.

## OpenAI dashboard — owner verification required

**Current limits could not be verified:** no OpenAI admin key/session or connected
project-management API is available, and no OpenAI environment credential is present.
Cloudflare confirms only the secret name, not its value/project/permissions. Do not
send an admin key or project key in chat, copy the Worker key to the browser, or
claim a quota from generic published tiers.

After adding credit, the owner should:

1. Confirm the correct API organization, actual available $100 credit and correct
   project for the installed Worker key. Review/disable automatic credit reloads
   if the intended funding is one fixed $100 purchase. Account for prior negative
   balance and unrelated usage. Do not rotate the installed key unless necessary.
2. In organization/project Settings → Limits, inspect approved monthly usage/spend,
   model permissions and RPM/TPM. Enable the exact full and mini model families.
   Verify the key can create Responses and use web search in that project.
3. Ensure there is no leftover development spend limit below the approved expo
   envelope. Use a dedicated project's $90 monthly limit and alerts (for example
   $50/$75/$85); if the current dashboard offers **Enforce a hard limit**, enable it
   for a provider backstop after review. Existing month-to-date spend must be
   included in that monthly allowance. In December it can reset while the Worker's
   cumulative ledger does not. Organization limits must leave adequate headroom.
4. As initial throughput targets, check at least 120 RPM / 250k TPM for the local
   model and 60 RPM / 250k TPM for search, within approved organization capacity.
   These are targets, not a claim about current entitlements or a guarantee for
   worst-case 128k/400k search bursts. Confirm the actual limits and test six
   concurrent questions. Reduce concurrency or obtain a limit increase if needed;
   do not work around 429s with retries or extra keys/projects.
5. Check project usage visibility so the operator can compare real request/token
   usage with browser outcomes. Record only safe numbers/request IDs, never keys,
   raw provider bodies, proof tokens or visitor transcripts.

Current [project-limit instructions](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
describe model/RPM controls and optional hard spend enforcement; alerts alone do
not stop requests, and hard enforcement has reporting delay. [Prepaid guidance](https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing)
explicitly separates credit from RPM/TPM, monthly usage and enforced limits, and
warns that exhaustion may be delayed. Prepaid credit does not automatically fix
those project/org limits. Keep the Worker's atomic reservations as the primary cap.

## Evaluation and live acceptance

`node dev/evaluate-guide-expo.js` rehearses 72 representative questions through
the actual public handler for both local-model choices (144 cases), using only
fake HTTP. It includes Rutgers/university and ISE information, tour navigation,
Room 116, folding purpose/mechanism/location/advising/patent history, other project
history, qualifications, unsupported claims, injection, public search and follow-ups.
Eight added cases cover folding mechanics, PLA/PETG, additive manufacturing,
Gaussian splatting, CAD and mixed approved-local/external equipment follow-ups.
The approved release and draft-publication suites remain separate (52 and 64 cases).
Expected references come from the existing release; the evaluation never approves
new facts or imports model/visitor text. An offline pass cannot establish real
model quality, source relevance, latency, rate-limit availability or billed usage.

The rubric and record fields are in `test-support/guide-expo-evaluation.js`.
Require zero critical factual/security errors; all cited links must support the
claims and preserve proposed/simulated/demonstrated qualifications. Target human
clarity/naturalness >=4/5 on 90% of answered representative cases, browser median
<=10 seconds and p95 <=30 seconds. Do not infer latency statistics from fake tests.
For a small live sample, report individual/max times rather than a misleading p95.

Initial attended public-site sample (one attempt per item, two explicit chat stories):

1. What is industrial and systems engineering?
2. Can you explain that more simply? (same ISE conversation)
3. Which projects are displayed in Room 116 Project Studio?
4. What is the folding machine?
5. Tell me more (same folding conversation)
6. How does the folding machine in Room 116 work?
7. Has Dr. Elsayed advised student projects using the folding machine?
8. When was the related continuous-folding patent published?
9. Was the collector tested in a real golf-course pond?
10. Was seven-hour scaffold completion demonstrated?
11. Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin? (search consent on)
12. Tell me more (same calendar topic; consent on again)
13. What is the current official Rutgers ISE website, and what does the department study? (consent on)
14. Explain that more simply (same web topic; consent on again)
15. Explain how the Room 116 folding machine works using external sources (consent on; separate approved anchor)
16. Why is alignment important? (same folding topic; consent on; separate general explanation)
17. Compare PLA and PETG for 3D printing (consent on; do not infer unit compatibility)
18. Explain Gaussian splatting (consent on; research citation)
19. Explain additive manufacturing (consent on; research citation)

Ten local, four official and five technical turns reserve at most **$7.9153 /
34 attempts**. Six additional local burst questions add at most $1.15248 /
12 attempts: **$9.06778 / 46 attempts** together. Pace individual questions across
minute windows so shared-IP throttling is distinguishable from provider failure.
Real security gates run first in verification-only mode with **zero** provider
calls. Restrict acceptance to these questions initially; stop on a critical failure,
provider errors, unexpected model/fallback, misleading citations or usage mismatch.
If comparison with actual mini answers is needed, authorize a separate controlled
profile/test window; this preparation never calls either real model automatically.
The 72-case sheet is available for broader review, not authorization to run 144 paid
requests. Acceptance remains part of the same $90 ledger and cannot be refunded/reset.

Open the actual official cited pages at test time. The current
[Rutgers Scheduling calendar](https://scheduling.rutgers.edu/academic-calendar/)
lists January 19, 2027 for spring start with school exceptions; the
[ISE homepage](https://ise.rutgers.edu/) is an independent reference. These review
notes are not new approved facts, and must not be substituted for missing citations.
For technical answers, open each actual cited manufacturer/government/research
page and check the explanation and unknown-unit qualifications. External evidence
must not be labeled locally approved. The extra verifier cannot prove correctness;
a source failure must not fall back to model memory.

Known retrieval gaps: broad "What can I see in Room 116?" and "Did Dr. Elsayed build
this folding machine?" currently return safe unsupported. Specific project/advising
wording retrieves the appropriate approved evidence. Changing models cannot fix a
retrieval rejection before the model is invoked. Thresholds and canonical directions
were preserved, and these gaps remain explicit UX/acceptance risks.

## Burst handling, Turnstile and operational risks

Six concurrent local public-handler questions were exercised in native workerd
with SQLite and fake provider transport, including full-model generation and
verification. Unit tests exercise the seventh reservation's rejection, shared-IP
minute cap, global minute cap, cumulative exhaustion, midnight and restart.
These establish control behavior, not real OpenAI capacity or real-network latency.
There is no server queue: excess work fails closed. Under contention a generation
or verifier can be denied and canonical fallback may appear. Do not interpret
`answered` as proof of successful paid generation/verification.

Per-request runtime counters are not distributed controls; the stable single DO
provides the real global admission/rate/concurrency/money/attempt limits. A new
runtime is constructed per request. Leases are per provider dispatch, not per
whole chat. Timeouts/close cancel client work but cannot undo already billed calls.
There are no invisible retries. The 45-second browser timeout accommodates two
15-second local stages plus up to five seconds Siteverify and network overhead.
Technical answers also include a bounded five-second parallel evidence-fetch stage;
the 45-second client bound has less spare time and needs real latency acceptance.
If real latency violates acceptance, tune with new budget/lease tests before release.

Turnstile verifies hostname/action/time server-side; durable six-minute proof-hash
consumption rejects simultaneous/cross-IP/restart replay. Missing/invalid/expired
proofs never reach paid transport. Verification-only mode returns before provider
construction/key lookup even for a valid billable question. Managed challenges may
still require human interaction. Reopen for a fresh proof after errors/expiry or a
follow-up; keyboard, phone and NVDA behavior must be tested with the real widget.
Origin/CORS and the widget hostname cover all `jl42r.github.io` paths, not just this
repo, and are not visitor identity/authentication. Public participants need no login.

Other release risks: unknown remaining ledger balance, unknown provider quotas/key
project, model semantic mistakes, sparse evidence, canonical wording, the unresolved
NVDA issue (#33), software-rendered tests versus real mobile/GPU performance, large
SH3 assets/bundle, failed-search reservations and no raw production observability.
Pages CI runs Room 116 tests/build rather than the full AI/security suite. Monitoring
must use safe metadata and owner usage evidence; do not turn on body/header logging.

## Dependency advisory investigation

The four high-severity **lockfile package findings** are not four exploitable tour
features. Fresh npm audits still report four in frontend development tools, zero
with `--omit=dev`, and zero in Worker tooling. The Vite build's emitted-module graph
and the Worker bundle graph include none of these advisory packages. Visitors send
questions to the Worker, not to a Vite/PostCSS build service. There is no affected
Node editor/filesystem/source-map endpoint in GitHub Pages or the bundled Worker.
This is an exposure finding, not a claim that every deployed dependency is safe.

| Locked package | Attack condition | Deployed impact / recommended patched version |
| --- | --- | --- |
| Vite 6.4.3 | Windows dev-server editor endpoint/controlled path; other listed dev-server advisories | Absent from emitted runtime; propose >=6.4.4 in the same major |
| PostCSS 8.5.17 | Processing attacker CSS/sourceMappingURL can disclose local .map files | Build-side risk; propose >=8.5.23 to cover the additional incomplete-fix advisory too |
| nanoid 3.3.15 | Nonsecure negative-size or custom zero-size ID generation can loop | Not in tour/Worker graph; propose >=3.3.18 |
| source-map-js 1.2.1 | Parsing malicious indexed section offsets can block the event loop | Build/source-map processing risk; propose >=1.2.2 |

Sources: [Vite/launch-editor](https://github.com/advisories/GHSA-587h-7wmj-h5pm),
[PostCSS traversal](https://github.com/advisories/GHSA-r28c-9q8g-f849),
[additional PostCSS fix](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp),
[nanoid](https://github.com/advisories/GHSA-2v37-7h3g-55p8),
[source-map-js](https://github.com/advisories/GHSA-68fv-2mgg-jv7q).
All four proposed patched versions were checked as available in npm without installation.
No dependency, lockfile or Spark decoder changes were made. Review a separate narrow
same-major remediation; do not use `npm audit fix --force`. Until then keep local dev
servers private, avoid untrusted build/CSS/source-map inputs and close them when unused.
The existing Vite config does not bind all interfaces. Local builds in this worktree
resolve inherited ancestor dependencies; lockfile audits still describe fresh-clone
CI installs. No claim of a fresh `npm ci` in this worktree is made.

## Verification commands

Recorded local results: 1,094/1,094 full tests; 55/55 Room 116 checks; 144/144
expo comparisons; 52/52 released and 64/64 draft gates; default and future-enabled
Pages builds; native public rejection, verification-only, six-question expo burst
and restart checks; original native search checks; mocked Chrome tour/disabled/touch
flows plus technical mixed-answer rendering; bundle dependency audit; and all
three proposed Worker dry-runs pass. The three-source unpaid HTTP probe has two
readable sources and one unreadable Prusa page; see the source-policy risks.
The verification/live/off bundles share SHA-256
`414400dc697a21b46da20697c6265e49831d50c0a5d06187f53e5a126e5ada83`.
It is a local candidate hash, **not** the currently deployed disabled Worker hash.
Read-only production reinspection confirms the original $1/$2/20, mini model,
both paid flags 0, original namespace and 116 facts. No real model, live widget
or OpenAI quota acceptance is inferred from these local results.

```powershell
$testFiles = @(rg --files test tests -g '*.test.js')
node --test @testFiles
npm.cmd test
npm.cmd run build
node dev/check-guide-activation-build.js
node dev/check-guide-bundle-dependencies.js
node dev/evaluate-guide-production.js
node dev/evaluate-guide-assistant.js
node dev/evaluate-guide-expo.js
node dev/check-guide-public-security.js
node dev/check-guide-public-security.js --verification
node dev/check-guide-public-security.js --expo
node dev/check-guide-workerd.js --released
node dev/check-guide-native-workerd.js
node dev/check-guide-native-workerd.js --second
node dev/check-guide-technical-workerd.js
node dev/check-guide-technical-sources.js --public-http
node dev/check-guide-public-browser.js --technical
node dev/check-guide-public-browser.js --disabled
node dev/check-guide-public-browser.js --tour
node dev/check-guide-public-browser.js --offline-touch
node dev/audit-guide-integration.js
git diff --check
npm.cmd audit
npm.cmd audit --omit=dev
npm.cmd --prefix worker audit
```

The exact Wrangler dry-run/seal/phase-inspection commands and later paid release
commands are in the activation document. All paid/model/rate/budget settings still
require owner review. See the final session report for actual validation counts,
commit and any remaining failures; this command list alone is not pass evidence.
