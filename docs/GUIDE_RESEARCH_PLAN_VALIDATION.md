# Confirmed research-plan validation failure: local repair

For the subsequent confirmed **web_search / search_output_unsafe** incident,
the current repair and guarded release procedure are in
[GUIDE_SEARCH_OUTPUT_VALIDATION.md](GUIDE_SEARCH_OUTPUT_VALIDATION.md).
This document records the earlier planner incident; its seals are historical.

November 30, 2026. Professor demonstration December 1, 2 PM Eastern.
Integrated main `672f8eab83cd50a1902321427c031964d165e4e0` by fast-forward from
`c1031ae`; no merge conflict, overwrite, teammate-branch edit or PR. This repair
is local only: no push, deployment, paid request, budget change or ledger reset.

## Proven failure boundary

Owner's new receipt: HTTP 503, `question_planner / plan_research_invalid`,
provider HTTP 200, one dispatch, elapsed 3,721 ms, pinned full GPT-5.4.
The inactive paid upload's code hash still matches reviewed `c1031ae`:
`77be9147545a342664e007e7bfd0bd5ba95b1bee790842b12e189393e4167b8e`.

This proves MORE than the first incident: the first full-model request passed
HTTP/Responses-completion checks, assistant-text extraction, JSON parsing,
root-shape validation and approved-evidence validation, and selected research.
The research-specific validator then rejected at least one field. This is not
the previous evidence-pair rejection, lexical spelling matching, mini search,
citation retrieval or website availability. Those later stages were not reached.

The exact rejected original value remains UNKNOWN. The deployed version emits
only the grouped reason, with no retained plan body; do not invent which field
failed or claim a raw live-response reproduction.

Every condition producing this exact grouped reason in the reviewed code:

| Research field | Old wire schema permits | Runtime rejected |
| --- | --- | --- |
| answerText | null OR any string | Any non-null value, including empty/whitespace string or a draft answer |
| researchPolicy | null OR either registered policy | null or an unregistered policy; unregistered strings already violate the schema |
| researchQuestion | null OR any string | null/non-string, empty/whitespace, >300 characters, or unsafe operating intent |

A missing JSON key would have failed earlier as `plan_shape_invalid`; a present
null query could produce the observed `plan_research_invalid`. A fabricated topic
or fact ID would have produced `plan_evidence_invalid`. The new receipt rules out
those earlier branches for THIS request. Unsafe intent remains a deliberate policy
rejection; the contract cannot safely permit it merely to avoid an error.

Before editing, fabricated completed-response fixtures reproduced HTTP 503 with
one dispatch and precisely `plan_research_invalid` for each rejected field case.
A valid research decision returned verified external output after three calls.
Safe report: `tmp/guide-research-fields-baseline.json`; all upstreams were mocked.

## Contract correction

The earlier repair constrained evidence pairing but left nullable fields shared
across incompatible outcomes. This repair aligns schema, instructions and runtime:

- Root is an object containing `decision`, whose nested `anyOf` has distinct
  outcome branches. Root is NOT a union. Shared approved evidence uses `$defs`.
- Matched: exactly outcome, non-null approved evidence, answerText. No research
  fields. Same 1-4 unique same-topic approved facts and independent grounding check.
- Research: exactly outcome, nullable approved evidence, NON-NULL registered
  researchPolicy and a nonempty single-line query bounded to 300 characters.
  **No answerText property exists in the research schema.** The server supplies
  its internal null; it never accepts/displays/discards a model draft as research.
- Clarify/unsupported: outcome only. The server fills internal nullable fields.
- All object branches require their fields and forbid extras. Topic IDs are
  enumerated; fact IDs remain strictly checked against authoritative topic data.
- Runtime only collapses query whitespace and trims it, then rechecks nonempty,
  length and existing unsafe-intent rules. It does not truncate words, infer a
  missing policy, repair evidence IDs, accept extra answer fields, or retry.

The model now cannot conform to the new research schema while emitting an empty
answer field, null policy/query or an overlong query. Malformed provider output
is still rejected. Unsafe queries still fail, now with a precise safe detail.
No question-specific spelling exception. Original questions and bounded follow-ups
still reach full GPT-5.4; unfamiliar general engineering can research with null
local evidence and existing trusted source policies.

The developer instructions use exactly these branch meanings. They were shortened
without dropping any of the 116 fact texts or 33 topic labels, preserving the
32 KiB request bound with maximum escaped/Unicode visitor text AND six longest
valid context topic IDs. Root object, nested union, references and string patterns
follow [OpenAI's supported structured-output subset](https://developers.openai.com/api/docs/guides/structured-outputs).
Actual paid API acceptance of the NEW schema remains unverified.

## Diagnostics, compatibility and preservation

Existing failure stage/reason/status headers remain. An optional
`X-Guide-Failure-Detail` now gives only one of:
`answer_text`, `policy`, `query_type`, `query_empty`, `query_length`, `query_unsafe`.
It identifies the first failed condition, never its value. Arbitrary detail strings
are discarded. No question, source URL, body, key, proof, IP or provider response
is exposed or logged. No observability settings changed.

The private provider schema is not the public frontend schema. The existing
`/guide-assist` envelope, authorization/disclosure, context IDs, response markers,
source validation and rendering are unchanged. All PR #94 files remain byte-for-byte
equal to main, including src/main.js, src/dialogue.js, touch navigation, index.html,
hallway dialogue, portrait, zones and teammate tests. The all-NPC stop label remains
browser-only as PR #94 specifies; no unreviewed NPC context is sent to the model.
Worker/browser knowledge and the 116 approved facts are unchanged.

## Validation and spending

- Full tracked suite: **1,164 passed**, including PR #94 universal access,
  Randy A. Reagan, adaptive welcome, restoration and navigation regressions.
- Focused tests cover explicit new research output, schema requirements/patterns,
  valid/invalid field variations, whitespace normalization, follow-ups, folding
  answers, diagnostic sanitization, false equipment claims and maximum input size.
- 58 automatic language protocol cases; native automatic Worker + SQLite with
  17 fake dispatches; professor missing/invalid/expired/replay/security checks;
  production build and preservation/secret audit. All model transports mocked.
- Professor/expo compile dry-runs, exact sealed live-profile dry-runs and matching
  source/code seals. Native/public browser acceptance of REAL model output is
  still pending; fake selections are not proof of semantic reliability.
  Both sealed bundles have SHA-256
  `aeae6c014303fc79b03ed1f40a0e453d87888cb45682b5b909dbccf6316ceada`.

No new provider call or retry. Local remains two full calls, conservative
$0.192080 reservation; research remains full planner + mini search + full check,
$0.804780. Planner still full `gpt-5.4-2026-03-05`, reasoning none, <=600 output
tokens, <=6 seconds. Same 32-second automatic/45-second browser deadlines.
Changed prompt/schema can affect actual latency; no real timing claim is made.
Both event policies remain exact: professor $9/$9/80 cumulative, expo $90/$90/600.
Existing failed/successful reservations remain. Current durable headroom and
current prepaid balance are not inferred or reset.

Read-only production checks found 100% known rollback
`c3dec7ab-f201-4abf-bd62-32caed7c3ced`, verification-only=1, paid AI/search=0,
same namespace `160d2698e5404b4fbefc0c125ed5295f`. No backend activation occurred.

## Exact guarded next steps: separate authorizations required

After reviewing the new local commit and separately authorizing publication:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne '672f8eab83cd50a1902321427c031964d165e4e0') { throw 'STOP: review newer teammate changes' }
if (git status --porcelain) { throw 'STOP: dirty worktree' }
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: main not preserved' }
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale professor seal' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: unexpected production state' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: publication failed; never force' }
# Verify Deploy to GitHub Pages succeeds for the exact reviewed HEAD SHA.
```

Only after separate paid deployment authorization, current funding/project/model
review and acknowledgement of durable-capacity uncertainty:

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; shut down if activation may have occurred' }
```

The script checks seals and known paid-off predecessor, hardcodes the professor
config, uploads without rebuilding and inspects the result. No Expo selection,
model substitution, ledger reset or extra spending permission is implied.

Only after paid-test authorization, ask ONE original engineering question once
on the actual public site with a fresh proof. Require research decision, three
dispatches, retrieved/external verification markers, relevant readable supporting
citations and practical latency. Local folding success does not establish real
mini-model search compatibility. Missing markers/invalid citations remain
fail-closed in the frontend. Source availability is a remaining NEXT-stage risk,
not the cause of the confirmed pre-search validation failure.

On any failure, retain only safe headers/status/timing, stop and use backend-first
shutdown. Do not automatically retry or run the large acceptance suite:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

This restores verification-only, inspects it and preserves durable history.
In-flight calls can finish. Both event seals must remain identical for later
separately authorized, funded Expo promotion.
