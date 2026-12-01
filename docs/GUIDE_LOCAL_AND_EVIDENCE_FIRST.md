# Approved local answers and evidence-first research

December 1, 2026; professor demonstration today at 2 PM Eastern.
Baseline main/local release: 90887219a458669eea2b29a41674d3bde9b773c7.
During final review, fast-forwarded teammate PR #97 at
a7c5ddb103db802d8eafa4bef926108c33ce6524. Its tour-completion screen, tracker,
navigation and tests are preserved exactly alongside PRs #94/#95/#96. Only the
local changelog entry overlapped; it was verified-backed-up and reapplied.
Its integration exposed two stale test assumptions: the frozen pre-faculty NPC
snapshot needed the existing approved-presentation normalization, and the captured
production frame needed inert completion UI dependencies. Those exact two test
changes are allowlisted by before/after blob hashes in the preservation audit;
no geometry, navigation or product logic is changed. The isolated full-tour
harness now follows current numbered welcome choices and PR #95 automatic room
guidance before testing the manually opened room selector.
Preparation and local commit only. No push, deployment, paid request, budget
change or production ledger mutation is authorized by this work.

## Proven findings and residual uncertainty

Local receipt: matched/model-directed, generation succeeded, verification rejected,
two provider calls, 3,730 ms. This establishes a completed generated proposal and
negative local check, not the exact original verifier JSON. Original selected
facts, generated answer and verdict were not retained. It could have included an
unsupported claim, omitted fact IDs, or invalid fields; do not claim otherwise.

Confirmed local contract defect: grounded-guide-answer.js instructed the model
to return only needed IDs but required their number to equal ALL supplied facts.
A completed grounded:true/answersQuestion:true result selecting one sufficient
fact from two is rejected by the old module and accepted by the repaired one.
Reproduction: tmp/guide-local-subset-baseline.mjs/json, loading the immutable
9088721 module and injecting fake HTTP. No historical response is invented.

The old local verifier wording also ambiguously rejected mechanisms/names even
when approved. It now explicitly allows supplied approved content and rejects
unsupported claims. A model's negative judgment is not automatically a false
positive. The separate all-claims and answers-question requirements remain.

Research receipt: three calls, research_verification/evidence_rejected,
unsupported_claim, HTTP provider 200, 7,871 ms. The model rejected claim support;
this is distinct from JSON/schema/ID rejection. Without the retained draft and
source excerpts, the specific unsupported statement cannot be recovered. Earlier
parser/subset repairs do not prove that this was a false verdict. The remaining
design problem is drafting from search context that can contain claims absent
from the independently fetched excerpts.

## Actual approved Room 116 knowledge

All 116 approved facts and their source references remain immutable. In particular:

- room116-project-overview / fact-room116-confirmed-projects names Max Powers' P2
  tennis- and golf-ball collectors, Dr. Elsayed's P3 continuous sheet folding, and
  states that P1/P4/P5/P6 placeholders do NOT identify additional projects.
- script-room116-project-2 covers collector purposes and mechanisms, with proposed
  evaluation metrics distinguished from measured results.
- continuous-sheet-folding covers a flat sheet, rollers, forming components,
  repeating folds and the actual P3/Room 116 location.
- folding-elsayed-connection covers Dr. Elsayed's approved role/research/advising;
  it does not claim that he built this particular machine.
- Other approved folding topics preserve material/quality qualifications and
  distinguish related technology/history from this exhibit's demonstrated features.

The single overview fact already answers a broad room question. Cross-topic
selection is useful when a visitor also asks what a project does or which guide
can explain it. No placeholder identity, extra equipment or documentation is added.

## Local question-to-answer flow

1. Existing origin, Turnstile/proof, request, admission and durable budget guards.
2. Full GPT-5.4 receives the original question, bounded previous question/context
   and all approved catalog facts. Same outcome-specific schema and <=600-character
   answer. It may select 1–4 immutable facts across at most THREE relevant topics.
   Its primary topic must occur in the selected facts. Unknown/duplicate IDs,
   >3 topics and fabricated primary topics are rejected. Research anchors still
   require one topic so actual-unit identity is never blended across machines.
3. Backend constructs a temporary model evidence projection from those approved
   records; it does not write a new topic or alter the knowledge release. Mixed
   overviews do not inherit one project's specialist/directions. Existing single-
   topic canonical handoffs remain separate and server-owned.
4. Independent full-model verifier must find EVERY factual claim supported and
   the question answered. A nonempty, unique, known sufficient fact subset is
   accepted; returned references are pruned to that verified subset. Historical
   claims cannot establish current equipment details. Irrelevant evidence and
   unsupported placeholder claims are rejected.
5. A failed verifier returns unavailable with generation/verification quality
   headers, never silently promoted canonical text. No web retry or local paid
   retry is added. Legacy development canonical behavior is separate.

Safe local diagnostics: stage local_verification, reason local_evidence_rejected;
detail verifier_json/verifier_shape/verifier_ids, unsupported_claim,
question_not_answered or verifier_input. Provider/timeout categories remain
separate. grounded:false is a model grounding rejection; answersQuestion:false
is a relevance rejection. No raw prompts, questions or verdicts are exposed.

## Automatic research: evidence before final prose

1. Full planner decides research and supplies a bounded self-contained query.
2. Pinned mini performs ONE domain-restricted source search. Its prose is
   source-discovery notes, not the final answer. Native URL annotations, source
   trace, allowed domains and safety/size checks remain mandatory.
3. Fetch <=3 cited pages concurrently; same manual redirects/no credentials,
   five-second source timeout, 128 KiB read and 2,000-byte excerpt limits. Passage
   selection uses original/reformulated questions, not proposed unsupported claims.
4. NEW pinned full-model writer sees ONLY retrieved excerpts, their exact IDs/URLs,
   bounded question/context and separate approved anchors. It does not receive
   mini search prose. It returns 1–3 short sentences and the supporting IDs for
   each sentence, or explicitly declines if excerpts cannot answer. Unknown IDs,
   unsafe text, unsupported equipment attribution and malformed output reject.
   Server computes exact sentence spans and maps IDs only to fetched cited URLs.
5. Existing separate full-model verifier checks the whole proposed/displayed
   answer and each source association. Every claim needs appropriate support;
   each retained citation must support an attributed claim. It may reject a
   plausible but unsupported writer answer. Unused sources are pruned only after
   verification. No unfinished/unverified draft is displayed.

Automatic successful body carries researchGeneration:evidence-first-v1,
external-evidence-v1 (technical) and researchVerification:retrieved-evidence-v1.
Frontend validation/rendering remains compatible and unchanged. Legacy optional
research and direct module fixtures retain their earlier path; production disclosed
automatic submissions always use the excerpt writer. No checkbox is reintroduced.

New failure stage research_generation covers writer provider errors and safe
draft_rejected details. Verification remains research_verification with the existing
strict reason/ID validation. No correction retry is performed.

Alternative evaluated: search draft -> negative verdict -> correction -> another
independent check could require FIVE provider calls/$0.996860 reserved, retaining
the initial unsupported prose and adding latency. Evidence-first uses FOUR calls
without waiting for an initial failed verdict: full planner -> mini search -> full
excerpt writer -> full verifier. It adds $0.096040 to the old three-call reservation,
while preserving independent verification. It does not guarantee that arbitrary
webpages are readable or that a model's judgment is always right.

## NPC, room and conversation context boundary

Current stop and zone labels are displayed by Dialogue/PR #94 in the browser.
They are NOT transmitted as trusted backend NPC/current-location facts.
The hosted client sends request{schemaVersion,requestId,question,temporaryContext},
webConsent, researchAuthorization and bounded previousQuestion (<=300 chars).
Temporary topic/specialist/destination IDs are derived from previous validated
answers, catalog-validated and relationship-checked on the backend. They represent
conversation references/destinations, not proof of the visitor's physical location.
No arbitrary transcript, raw NPC label or private data is newly transmitted.

An allowlisted NPC/zone hint could improve deictic questions, but a browser value
cannot attest actual occupancy. Adding it safely would require an explicit
untrusted-hint contract and more frontend/backend compatibility work. This release
keeps the current boundary: explicit room/topic questions and bounded follow-ups
work from approved evidence; ambiguous “this machine” should clarify. Visitor-
claimed locations never create installation facts or override the catalog.

## Tests and limits

All model transports are fake; no claim of real model quality is made. New local
integration tests use the actual 116 facts and an evidence-sensitive verdict,
cover the requested room/guide/Elsayed/follow-up questions, accept sufficient
subsets and reject fabricated placeholders, malformed verdicts, unknown IDs and
out-of-bound selections. Passing paraphrase fixtures prove protocol/evidence
plumbing, not that a live model always chooses the right facts.

Research tests show an unsupported search detail excluded from the writer input,
a supported excerpt-derived final answer, rejected unsupported final prose,
writer refusal, injection/unit-claim rejection, source mapping and a ledger that
can fund the draft but denies final verification. The unverified draft is never
returned. Local SQLite tests create their own history via actual reservations;
no production ledger is read/reset/seeded. Native Worker and isolated Chromium
use local fake transports and disposable state. All teammate product files,
three zones, 12 NPCs, privacy, Turnstile and knowledge remain unchanged.

Release validation after PR #97 integration: **1,261 tests passed**, including 16 new approved-local
overview/subset cases and 34 research reliability cases. Offline evaluations:
58/58 language, 52/52 production and 144/144 expo comparisons; all model outcomes
are synthetic. Native conditional research accepted supported output and rejected
unsupported output (8 fake calls); automatic/native budget/replay regression used
22 fake calls, and public security rejected missing/invalid/expired/future/wrong-
host/action proofs and replay with no real provider requests. Isolated Chromium
automatic and combined-tour flows, production build and all four Worker dry-runs passed. The existing
bundle-size warning is unchanged. Real paid acceptance remains pending.

Both professor and expo seals have code SHA-256
`b08ee59febd18d9d323631f802e17e1cce3e2ff05bb8f2320b43082dad24df4b`
and source SHA-256
`1794eabec3ef4109d52bbc46cf7ed7f39bb3777f49b3760efc851c9591422dbc`.
Ignored proposal/bundle files remain necessary for the guarded deployment.

Local answers remain TWO full calls/$0.192080 maximum reservation. Automatic
research now uses FOUR calls/$0.900820. Failed attempts keep reservations; no
refund/reset. Professor $9/$9/80 and expo $90/$90/600 remain exact. Current credit
and durable headroom are unknown and must be reviewed; do not assume a fresh cap
because the date changed. The unchanged per-client limit is 20 provider calls/min:
at most ten local or five complete research questions in that rolling window,
including prior attempts from that client/campus IP. Native tests confirm the
next request fails closed rather than weakening that protection.

The writer has a six-second per-call limit. Overall 32-second automatic and
45-second browser deadlines remain. Stage maximums can exhaust the overall
deadline; it aborts fail-closed. Relative latency adds one full-model generation
to the observed 7.871-second failed research path. About 10–15 seconds is a planning
estimate, NOT measured acceptance; source/provider delays can still time out.
Incomplete/PDF/JavaScript-only sources and excerpts lacking the needed statement
must still yield an honest refusal. Both pinned models have owner-confirmed access
and prior real responses. This repair's writer schema acceptance, end-to-end answer
quality, useful citations and live latency remain unproven.

## Guarded release: separate publication authorization required

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedRelease = Read-Host 'Exact separately reviewed local repair SHA'
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne 'a7c5ddb103db802d8eafa4bef926108c33ce6524') { throw 'STOP: review newer teammate changes' }
if ((git rev-parse HEAD) -cne $guideReviewedRelease -or $guideReviewedRelease -notmatch '^[0-9a-f]{40}$') { throw 'STOP: wrong reviewed release' }
if (git status --porcelain) { throw 'STOP: dirty worktree' }
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: main not preserved' }
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale professor seal' }
node dev/prepare-guide-expo.js --check-bundle
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale expo seal' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'STOP: preservation/secret audit failed' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: paid-off production not confirmed' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: never force' }
gh run list --repo JL42R/rutgers-tour --workflow deploy.yml --commit $guideReviewedRelease --event push --limit 1
# gh run watch <run-id> --repo JL42R/rutgers-tour --exit-status
# Require successful validate/deploy jobs for the exact SHA, then recheck production.
```

Only after publication/Pages success, separate paid deployment authorization,
current funding/project/model review and sufficient existing ledger allowance:

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; shut down if activation may have occurred' }
```

The unchanged script pins professor config and the exact sealed bundle. Action
Professor cannot select expo; it checks the known off predecessor and live state.

Real acceptance after separate paid-test authorization: one natural Room 116
overview (two calls, generation succeeded, verification passed, actual approved
references/placeholder qualification), then one Gaussian research question
(FOUR calls, answered payload, evidence-first generation and independent verification
markers, useful explanation and manually checked supporting primary citations).
Two-question maximum reservation: $1.092900 and six attempts, subject to EXISTING
headroom. Do not claim acceptance from HTTP 200 or fake tests. No automatic retry.

On failure, stop and use backend-first shutdown:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

This restores known verification-only c3dec7ab-f201-4abf-bd62-32caed7c3ced and
inspects it without a build/ledger reset; in-flight work can finish. Reliable
degraded demo fallback is the preserved scripted NPC tour: Max Powers P2 collectors,
Dr. Elsayed P3 folding and explicit placeholder status. Return to normal NPC
dialogue; do not call scripted/canonical content a successfully generated AI answer.
This fallback preserves the tour but does not establish the required real-AI milestone.
