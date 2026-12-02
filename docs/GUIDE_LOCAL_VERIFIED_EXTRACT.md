# Final local reliability review

December 1, 2026, professor demonstration at 2 PM Eastern. Preparation only:
no publication, Cloudflare deployment, paid requests or production ledger writes.
Fast-forwarded main to `c65e8c1c0ceafe36faf8c00382675d30d5b0fd50` (PR #98).
PRs #94–#98 and their feedback/progress/navigation/NPC functionality are ancestors;
their product files and all 116 approved facts are unchanged.

Publication integration: the owner subsequently authorized publishing reviewed
`71743b724980068726a56942deb9f71cd5a2f651` while incorporating PR #99 at
`bf77047d2accafd2bedd393cdefe3bcce35481ff`. PR #99 changes only AGENTS.md and the
changelog. Its instructions are preserved exactly; the changelog retains both
entries. No reviewed runtime, test, knowledge, profile or bundle changes are
needed. The guarded expected-main check below now pins that reviewed PR #99 main.
Publication authorization does not authorize Worker deployment or paid requests.

## What the real receipts prove

Room 116: matched/model-directed, generation succeeded, local_verification /
local_evidence_rejected / unsupported_claim, two calls, 4,189 ms. In the reviewed
verifier, `unsupported_claim` occurs ONLY after valid JSON, exact keys, boolean
verdicts and unique known IDs pass, when grounded is false. This is a model claim
rejection, not the old subset-length defect. The original draft, selected IDs and
verdict are unavailable in retained diagnostics; neither an actual hallucination nor a false-positive
judgment can be identified from these headers. Do not claim the verifier was wrong.

The planner sees all 116 immutable catalog facts. Its selected 1–4 facts across
at most three topics are projected unchanged into the local handler and verifier.
Generation and verification do NOT receive different versions of those records.
The already approved `fact-room116-confirmed-projects` identifies P2 tennis/golf
collectors, P3 continuous sheet folding and undocumented P1/P4/P5/P6 placeholders.
It already supports a modest room overview. It cannot establish other projects,
extra equipment, machine specifications or operating permission.

Gaussian research: owner supplied a visible 200 answer, four calls, 10,162 ms and
an original-paper citation. This is meaningful live success, not a mock result.
The published automatic client requires researchVerification:retrieved-evidence-v1
and technical verification:external-evidence-v1 before rendering. Their passage
through the normal UI is consistent with those gates; the exact historical body,
URL, evidence spans and verification markers were not independently recovered.
The original primary project/paper is accessible at
https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/ . This does not prove that
every claim in the unseen historical answer was supported by its exact citation.

## Small bounded correction

Keep the generated local draft as the preferred answer. Before the SAME second
full-model call, the server builds one <=600-character candidate from WHOLE
selected immutable facts, primary topic first. Skip facts that would exceed the
bound or fail the existing plain-text guard; do not truncate or summarize them.
No new facts, topics, question exceptions, provider retries or calls are added.

When the candidate differs from the draft, the independent verifier receives both
and the same question, previous-question reference and evidence. A strict private
choice schema selects generated, approved_extract or neither. A selected answer
must address the actual question and have EVERY claim supported. Extracts are not
automatically relevant or complete. Backend validates exact keys, choice/rejection
relationships, nonempty unique known support IDs and extract-only ID bounds.
Candidate text must equal whole supplied facts; the handler accepts only its exact
server-built text. Invalid output, refusal, timeout, provider failure, unsafe input
or rejection of both candidates still fails closed. No unchecked canonical success.
When draft and extract are identical, retain the existing boolean verifier schema.

Accepted extract: X-Guide-Generation:rejected, X-Guide-Verification:passed,
X-Guide-Answer-Source:verified-approved-extract; wrapper answerSource has the same
value. UI and narration say "Verified approved source extract" and "AI draft not
accepted". Normal accepted paraphrases still report generation:succeeded. Neither
case changes canonical directions. No raw verdict/question/draft enters diagnostics.

## Mixed questions and official Rutgers research

Planner instructions now require ALL material question parts to be answered before
choosing matched. Missing institutional course/access details call for the existing
official Rutgers research branch with the local approved anchor. No post-verifier
search retry is added. This is a general completeness rule, not eye-tracker syntax.

No approved fact establishes which named courses use the eye trackers. Read-only
official-source review confirms the Human-Machine Laboratory's equipment:
https://ise.rutgers.edu/research-laboratories-and-facilities . A Rutgers graduate
handbook also describes instructional areas and eye-trackers, but that does not
establish that a particular named course uses them. This research does NOT amend
the approved catalog. The current bounded source retriever accepts HTML, not PDF;
it must find an accessible supported official alternative or state the limitation.
The live planner's new completeness judgment still needs real acceptance. Mocked
plan fixtures prove routing/contracts, not natural-language model behavior.

## Preservation, costs and remaining limits

The existing four-call research implementation is byte-identical to main: full
planner -> mini source search -> bounded independent source GETs -> full excerpt
writer -> separate full verifier. Source restrictions, citation-to-excerpt mapping,
source subset handling and refusal behavior remain intact. No research retry.
All models, Turnstile, data boundaries, credentials, tour features and budgets stay
fixed: professor $9/$9/80, expo $90/$90/600. Durable namespace/history unchanged.

Local still reserves at most $0.192080 / two full attempts; research $0.900820 /
four attempts. A compound question newly choosing research instead of local adds
two attempts and $0.708740 reservation. The candidate check adds bounded input and
choice reasoning within the existing full-call reservation and output limit of
200 tokens, not a third local call. Stage/overall timeouts are unchanged. Real
latency for the new choice schema is unmeasured; prior observed local 4.189 seconds
and research 10.162 seconds are baselines, not guarantees for the new release.

Historical failed reservations still count. Current prepaid balance and production
ledger headroom are not established by this review. The current Durable Object
exposes only mutating POST operations, not a read-only balance endpoint; none were
called to probe allowance. Owner-side read-only Cloudflare storage inspection or
an existing authoritative reservation history is needed before asserting capacity.
Do not assume that switching
profiles or a new date renews allowance. Existing per-client limits remain.

## Validation

All tests below use fake provider/source/challenge transports, except explicitly
identified read-only Cloudflare inspection and public-source browsing. No real
OpenAI requests were made. The final tracked full suite passed 1,273 tests,
including the compound-course routing case; 85 focused tests also passed. Focused
tests cover supported overview subsets, real fact content, follow-ups, draft
invention rejection, verified extract selection, neither choice, malformed choices,
unknown/duplicate/empty IDs, whole-fact bounds, tampered candidate rejection and
the original research success/failure paths. Maximum request-byte bounds pass.

Native research acceptance/rejection, automatic research/rate-limit regression,
professor proof/replay/expiry tests and verification-only tests pass. Isolated
Chromium automatic flow passes with the new visible and narrated extract label,
unsupported draft hidden, follow-ups, privacy and independently verified research.
Production Vite build passes; the pre-existing large-bundle warning remains.
Both profile builds and exact sealed live-profile dry-runs pass (no upload).
Combined-tour Chromium passed with all three environments and 12 NPCs. Native
SQLite tests preserved prior attempts through restart/shutdown/expo promotion,
without seeding history. Offline language/production evaluations passed 58/58 and
52/52. Preservation/secret audit passed: 65 protected files, 116 approved facts,
zero mismatches, forbidden paths or secret-pattern findings. PR #98 main remains
`c65e8c1` on the final fetch. Only pre-existing Git CRLF notices and the Vite size
warning occurred; no new failures remain.

Both professor and expo release seals match:
code SHA-256 `bf8ba644f3ee664d65e11a9baa38e4169f1f6f86761ad4bc727e2b7ef192171f`;
source SHA-256 `f893cf548ac957c7040488486779c011ec9f7830c17c09c87121cc34ade1ab04`.
These are ignored local prepared artifacts, not production deployments. Read-only
production inspections before/after development confirm version
`c3dec7ab-f201-4abf-bd62-32caed7c3ced` at 100%, GUIDE_ENABLED=0,
GUIDE_ENABLE_WEB_SEARCH=0, GUIDE_VERIFICATION_ONLY=1, same durable namespace.

## Guarded release after SEPARATE publication authorization

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedRelease = Read-Host 'Exact separately reviewed repair commit SHA'
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne 'bf77047d2accafd2bedd393cdefe3bcce35481ff') { throw 'STOP: review newer teammate work' }
if ($guideReviewedRelease -notmatch '^[0-9a-f]{40}$' -or (git rev-parse HEAD) -cne $guideReviewedRelease) { throw 'STOP: wrong reviewed release' }
if (git status --porcelain) { throw 'STOP: dirty worktree' }
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: main not preserved' }
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: professor seal failed' }
node dev/prepare-guide-expo.js --check-bundle
if ($LASTEXITCODE -ne 0) { throw 'STOP: expo seal failed' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'STOP: preservation/secret audit failed' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: production not confirmed off' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: never force' }
gh run list --repo JL42R/rutgers-tour --workflow deploy.yml --commit $guideReviewedRelease --event push --limit 1
# gh run watch <exact-run-id> --repo JL42R/rutgers-tour --exit-status
# Require successful Pages deployment for the exact SHA before backend activation.
```

## Backend activation only after SEPARATE authorization

Review actual current credit/project/model access and EXISTING durable allowance,
then use the unchanged script; do not assert the review flags without doing so.
Professor requires credit ABOVE $9; if depleted below that, stop for owner review,
never falsify the value or relax the guard.

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; use shutdown if activation may have occurred' }
```

One separately authorized Room 116 question first. Require truthful P2/P3 content,
correct references, no invented placeholders, two provider calls and verification
passed. A verified extract is an explicitly labeled source fallback, NOT proof of
successful generated AI prose; require generation:succeeded for that stronger
acceptance claim. No automatic repeat. The working research receipt need not be
spent again just to prove this local change; any separately authorized research
regression must retain four calls, evidence-first/retrieved/external markers and
manually checked supporting primary citations. One local plus one research reserves
$1.092900 and six attempts, subject to the existing ledger and current balance.

Immediate backend-first shutdown on failure, only when authorized to change state:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

Shutdown restores inspected verification-only version c3dec7ab-f201-4abf-bd62-32caed7c3ced
without a new build, profile seal or ledger mutation. Professor cannot accidentally
select expo: action/approval/config are pinned; both events use the same sealed
bundle. No commands in these publication/activation sections were executed here.
