# One-call automatic-research failure: evidence and local repair

**Subsequent confirmed research-field failure:**
[GUIDE_RESEARCH_PLAN_VALIDATION.md](GUIDE_RESEARCH_PLAN_VALIDATION.md) supersedes
this report's five-field private planner schema and seal. The new evidence proves
the later call reached research validation; it is distinct from the earlier
unclassified one-call incident preserved below.

November 30, 2026; prepared from `2a803cbbb1e689e46ae17d4acc1e04472f19b271`.
Professor demonstration: December 1, 2 PM Eastern. No paid request, push, deployment,
project-budget change, secret write or production ledger mutation in this repair.

## What is proven, and what is not

Owner evidence: the automatic engineering question failed with HTTP 503,
`guide_unavailable`, elapsed 3,321 ms, one provider dispatch and pinned full
`gpt-5.4-2026-03-05`. No generation/verification/research success headers.
The previous two local folding questions reportedly succeeded in about 4 seconds.
Do not infer a successful provider completion merely from dispatch count.

Read-only Cloudflare inspection confirmed:

- Active 100% version `c3dec7ab-f201-4abf-bd62-32caed7c3ced`, verification-only=1,
  paid AI=0, search=0. Original namespace `160d2698e5404b4fbefc0c125ed5295f`.
- Latest uploaded paid version `a4b0baa7-efb0-4e7b-9944-a92dfc3152a3` is INACTIVE.
  Its JavaScript SHA-256 is `76a36d05ced0ea681df0df05a1c68be3bcd360a378f3037e3ab20cc0ac32cc53`,
  matching the previously reviewed release exactly.
- Latest-upload settings: observability disabled, Logpush disabled, no tail
  consumers. Reviewed production code captures provider failure enums in memory
  but emits them only in staging; it does not persist/log them in production.
  No retained provider-status/plan record is available through this configuration.
  Starting a live tail now cannot recover a past event; it was not started.
  No raw visitor/provider log bodies, keys, tokens or private responses were read.

The **exact historical live cause remains unproven**. We cannot establish whether
OpenAI returned 200/completed with an invalid plan, 200/incomplete, a refusal,
invalid JSON, HTTP 400/401/429/5xx, or a transport failure. Those paths originally
collapsed into the same generic response. No paid reproduction was authorized.

## Code trace and bounded local reproduction

1. Production authenticates origin/Turnstile, consumes a single-use proof and
   reserves the full-model attempt before dispatch. One counted dispatch confirms
   this boundary was passed; a pre-dispatch 32 KiB payload rejection would count 0.
2. `guide-question-planner.js` sends the original spelling plus bounded previous
   question/context and the full 33-topic/116-fact catalog to full GPT-5.4.
   Ordinary lexical failure does not veto this question. The first call has no
   web tool. The API client checks HTTP, bounded JSON, completed status and output.
3. Previously the API schema permitted any string `topicId` and independently an
   empty `factIds` array. Runtime then demanded an existing approved topic paired
   with nonempty facts, OR exactly null/empty. The prompt did not clearly separate
   an external research topic label from an optional local-equipment anchor.
4. A general research decision can therefore satisfy the OLD JSON schema yet be
   rejected by server-only cross-field rules. This is a proven contract defect,
   not proof that the failed live model actually produced that decision.
5. `guide-assistant.js` catches that planner rejection and returns generic 503
   before `automaticResearchPlan`, mini search, citation GETs or research verifier.
   A valid research plan with null local evidence proceeds through all three calls.

Baseline fixture results on the exact original code, with ALL upstreams fake:

| Completed first model response | HTTP | Provider calls |
| --- | ---: | ---: |
| Research, topic=null, facts=[] | 200, verified external answer | 3 |
| Research, external topic label, facts=[] | 503 guide_unavailable | 1 |
| Research, remembered folding topic, facts=[] | 503 guide_unavailable | 1 |

The first request was 29,445 serialized bytes in that reproduction, below 32,768.
Safe local report: `tmp/guide-planner-baseline-reproduction.json`. This report is
a fabricated response experiment, not a captured live response. It proves the
failure pattern is reproducible without any website, mini-model or citation fault.

One-call 503 does not implicate source fetching: a successful mini search would
be at least dispatch 2 and verification dispatch 3. Existing search failures are
normally returned as `live_web/status:unavailable`, not the planner's generic 503.
The 3,321 ms observation is below the 6-second planner timeout and 32-second total
deadline; neither configured deadline explains it by itself. Earlier network/API
failures remain possible. A blanket schema incompatibility is less consistent
with successful automatic local questions using that same planner schema, but
their success does not establish the failed request's upstream status.

## Correction

The provider plan now has five fields: outcome, evidence, answerText,
researchPolicy, researchQuestion. `evidence` is an atomic nullable field:

- null for general external research without approved local equipment evidence;
- otherwise an object containing an ENUMERATED existing topic ID and 1-4 fact IDs.
  Same-topic membership, uniqueness and entailment checks remain server-enforced.

There is no standalone external-topic label to confuse with an approved topic.
The strict schema prevents the empty-anchor combination; runtime still rejects
malformed responses, unknown IDs, cross-topic facts and unregistered source
policies. Invalid model output is never silently repaired into approved evidence.
Internal validated decisions retain the existing topic/fact representation, so
research planning, approved equipment anchors and independent verification keep
their established behavior. No spelling-specific synonym or fallback search.

The prompt explicitly separates external research subjects from local evidence,
retains original visitor wording/context and preserves new-topic precedence.
All 116 facts and all 33 topics remain in the prompt. Maximum valid question and
previous-question inputs, including escaped/Unicode cases, stay within 32 KiB.
The corresponding repaired fixture request is 30,396 bytes (+951 from baseline),
still below the unchanged bound; no larger reservation or output allowance.
The schema uses a supported nested nullable object/enum/array contract; root stays
an object, every property required, additional properties forbidden. References:
[OpenAI structured output](https://developers.openai.com/api/docs/guides/structured-outputs),
[Cloudflare real-time logs](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/).
Documentation/schema inspection does NOT prove actual paid API acceptance.

## Safe diagnostics

Public failures now expose only server-owned enums and an integer provider HTTP
status. Generic visitor UI/body messages remain. No logging/configuration change
or request identity, question, IP, proof, key, raw message or response body added.
Use DevTools Network; no browser automation or clipboard procedure is required.

| Header | Meaning |
| --- | --- |
| X-Guide-Failure-Stage | question_planner, research_plan, web_search, source_fetch, research_verification, local_generation or local_verification; unexpected request errors use request_validation |
| X-Guide-Failure-Reason | Allowlisted HTTP/transport/JSON/incomplete category or plan_shape_invalid, plan_evidence_invalid, plan_local_invalid, plan_research_invalid, plan_outcome_invalid, policy_rejected, source_unavailable, evidence_rejected |
| X-Guide-Upstream-Status | Known provider HTTP status only; absent if no status is known |

For example, `question_planner / plan_evidence_invalid / 200` proves HTTP 200 and
completed output reached local plan validation. `question_planner /
rate_or_quota_limited / 429` proves upstream rejection. HTTP 200 with
`output_limit_reached`, `content_filtered` or `incomplete_response` does NOT prove
completed generation. `invalid_json` can mean invalid HTTP JSON or invalid JSON
inside the completed message; both fail safely. Timeouts/cancellation are explicit.
Research-policy blocks retain their existing unsupported result; source/research
verification failures retain existing unavailable envelopes, even when HTTP 200.
Read status/body AND failure headers. Never mistake an unavailable envelope for
success. Upstream status on source fetch/verification is the known MODEL status,
not a leaked source URL or an assertion of source HTTP success.

## Validation and cost

- **1,157 full-suite tests passed** with bounded test concurrency. Exact
  incident/paraphrase/follow-up protocol cases,
  malformed/valid plans, API 400/401/403/429/503, refusal, incomplete output,
  JSON failure, source failure, rejected verification, bounded timeout and cancel.
- Schema/corpus/max-input size bounds, sanitization of all diagnostic fields,
  unchanged unknown-equipment policy and no canonical-success fallback.
- Native Worker/SQLite automatic research; missing/invalid/expired/reused proofs;
  replay/restart and budget history preservation; frontend build, release
  evaluations and professor/expo dry-runs/seals.
- 58 automatic language contract cases and 144 release comparisons passed with
  fabricated model selections; native automatic Worker used 17 fake dispatches.
  Four dry-runs passed, including each sealed live profile with `--no-bundle`.
  Both event seals share code SHA-256
  `77be9147545a342664e007e7bfd0bd5ba95b1bee790842b12e189393e4167b8e`.

All model responses in tests are fabricated. Paraphrase fixtures prove the
question reaches the planner unchanged and a valid research decision can proceed;
they are NOT new evidence of real GPT spelling comprehension. The owner's two
local successes are live evidence for those questions only.

No extra provider call or retry. Local still two full dispatches, reserved
$0.192080; research still full plan + mini search + full check, $0.804780.
Same 600-token planner limit, reasoning none, 6-second planner deadline, 32-second
automatic deadline and 45-second frontend timeout. Schema changes add bounded
input metadata inside the existing conservative reservation; no price reduction.
Failed attempts retain existing reservations; do not reset/refund their history.
Professor remains $9/$9/80 cumulative, expo $90/$90/600 with the original DO.
Exact remaining durable capacity and current owner credit remain unverified here.

## Rollout only after separate authorization

Frontend is already compatible and unchanged. No new Pages publication is needed
to run this backend repair. Current GitHub main remains the reviewed frontend;
this fix is committed locally, not pushed. Refresh BOTH profiles/seals after final
source changes; same AI bundle is used for both events. Check profile/source seals,
known verification-only predecessor, current actual credit/project limit, model
permissions and existing durable capacity/uncertainty before activation.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale or invalid professor seal' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: unexpected production state' }
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; use Shutdown if paid activation may have occurred' }
```

Do not execute without separate paid deployment authorization. The script locks
Professor to its exact $9/$9/80 config and sealed code, inspects it after upload,
and cannot accidentally select Expo. No ledger seed/reset or reservation refund.

Only after separately authorized paid testing, first repeat ONE original failed
engineering question on the actual public site with a fresh proof. Require
research decision, three provider calls, pinned models, retrieved-evidence and
external-evidence verification markers, readable supporting citations, relevance
and practical latency. Failure headers identify the failed stage; retain only safe
status/enums/timings, never HAR/keys/proofs or raw provider bodies. Stop on failure;
do not automatically retry or run the full mocked question set live. The later
three-question acceptance ceiling from the automatic-research review still applies.

Immediate backend-first shutdown, separately authorized, no build/seal dependency:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

This restores the known verification-only version and inspects it; the original
durable history remains. In-flight requests may finish and keep reservations.
