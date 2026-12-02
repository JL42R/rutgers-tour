# Research search-output validation repair

For the subsequent three-call **research_verification / evidence_rejected**
incident and full-pipeline review, use
[GUIDE_RESEARCH_RELIABILITY.md](GUIDE_RESEARCH_RELIABILITY.md).
This document's code/source seals describe the previous published release.

November 30, 2026. Professor demonstration: December 1 at 2 PM Eastern.
Local preparation only. No push, Cloudflare deployment, paid request, budget
change or Durable Object history mutation is authorized by this review.

## Evidence and reproducible cause

Owner's live receipt: HTTP 200, research decision, two provider dispatches,
web_search / search_output_unsafe, upstream 200, elapsed 7,746 ms. The planner
succeeded and the completed mini search response reached the grouped prose
validator. Source fetching and full-model evidence verification were not reached.

The exact historical output was not retained. Which individual predicate fired
is **unknown**, and none of the fixtures below is the original provider output.
The old grouped rejection combined five independent conditions:

| Old predicate | Reproducible legitimate rejection |
| --- | --- |
| Raw response text >1,600 characters | Citation-heavy text with 1,657 raw characters but <=1,600 displayed characters |
| Broad UNSAFE_ANSWER regex | “coordinate system:”, “without training a new model”, “ignore the background”, camera turning left |
| Visitor unsafeGuideResearchIntent applied to generated prose | Conceptual algorithm steps: start with photographs, optimize scene elements, project a new view |
| Technical this/our/your/that/the actual machine/printer/unit/equipment regex | Intentional rejection of unsupported unit attribution; retained |
| Any angle bracket or disallowed control character | Ordinary mathematical comparison such as 0 < alpha < 1 |

Before repair, completed fake Responses fixtures with native URL annotations and
search source metadata reproduced these failures with zero source fetches and
zero independent checks. Ordinary Gaussian prose reached both. The repaired
fixtures reach both for benign prose; actual unsafe outputs remain blocked.
Ignored-background and training examples demonstrate architecture-level false
positives without hardcoding a visitor question or spelling correction.

The 500-output-token limit never guaranteed 1,600 characters. OpenAI describes
[roughly four characters per English token](https://help.openai.com/en/articles/4936856-what-are-tokens),
a heuristic rather than a hard bound. Actual tokenization and historical text
length were not measured. A legitimate answer can exceed the display limit;
long substantive prose still fails closed rather than being cut mid-claim.

## Small repair and retained protections

- New guide-search-output.js centralizes **answer-prose** validation. The visitor
  query/unsafe operating-intent policy is unchanged. Physical operating steps,
  bypasses, approvals, credentials, role-injection directives, guessed tour
  directions and unsupported equipment attribution remain rejected. A coordinate
  system label or camera direction is not treated as a role header/tour direction.
- Search instructions ask for 2–4 short sentences and <=900 explanation characters,
  plain prose and native citations. Same pinned mini model, 500 output tokens,
  one search tool call, allowed domains, request/deadline limits and no retries.
- Original citation text has a separate 16,384-character representation bound.
  Native annotation indices, source-trace membership and approved URLs are
  validated against that original text **before** cleanup. Body URLs must be
  both retrieved and natively cited. Invalid spans, redirects/lookalike hosts,
  missing trace and missing citations still fail closed. Native annotation
  indices refer to original text, as the
  [Responses web-search documentation](https://developers.openai.com/api/docs/guides/tools-web-search?api-mode=responses)
  specifies.
- Presentation cleanup removes existing display markup, validated source URLs
  and redundant whitespace. It preserves link labels, including negative
  qualifications; it never truncates or paraphrases claims. Displayed text is
  still capped at 1,600 characters. It must be stable under frontend rendering.
  Real HTML/XML tags and control characters remain rejected; ordinary spaced
  mathematical comparisons are permitted. Rendering still uses textContent.
- Independent full-model verification receives BOTH original citationText and
  displayed answerText, original spans, fetched excerpts and approved facts.
  It must reject changed meaning, dropped qualifications or unsupported claims
  in either representation. Every citation must support its attributed claims.
  Source fetches and verification remain mandatory for automatic research.
  Partial-source fallback still requires surviving sources to support the entire
  answer. Public citations expose title/URL only; original raw indices stay
  internal because they cannot describe the normalized display string.
- Safe diagnostics distinguish answer_too_long (raw_length/visible_length),
  prohibited_content (prompt_injection/credentials/unreviewed_approval/
  unsafe_instructions/directions), equipment_attribution (unit_reference),
  invalid_characters (control_character/html_markup/formatting), and empty_answer.
  Existing stage and upstream-status headers remain. Only allowlisted enums
  cross the diagnostic boundary; no raw output, visitor question, key or proof.

## Validation, preservation and cost

All 1,195 automated tests passed, including the new completed Responses fixtures,
public production-handler research paths, planner/follow-up/local folding
regressions, citation rejection, untrusted source data and frontend validation.
Native automatic Worker/SQLite integration, professor public security and
verification-only security checks use fake provider transports. Production build,
both profile compile dry-runs and both exact sealed-bundle live-config dry-runs
passed. Preservation/secret audit passed with 116 facts and no findings. These
are not live-model acceptance results.

Both professor and expo release seals use code SHA-256
`b4f6df5bab50160ea678218e88edaf18a1ce67110fe58588f3825df9c7fc2b8d`
and source SHA-256
`a2505cdc0f497e6b3524f9a714c682c598ffaed0b4efdbcdd57c673cfcc0b21f`.
Local ignored proposal/bundle files remain required by the guarded deployment;
they must not be reconstructed from a stale historical seal.

PR #94 frontend/assets, universal access from all 12 NPCs, Randy A. Reagan,
adaptive welcome/mobile navigation, dialogue restoration, all three environments,
and all 116 approved facts remain unchanged. The audit adds only an exact test
file exception for the intentionally more specific diagnostic expectation.

No additional model call or retry. Local answers remain two full-model calls
with $0.192080 conservative reservation. Automatic research remains full planner
+ mini search + full verification: three dispatches, $0.804780 reservation.
Professor remains $9/$9/80 cumulative; expo remains $90/$90/600. No prices, token
budgets, secrets, Turnstile, spending counters or reservations changed.
Runtime cleanup is local string work; there is no meaningful new network stage.
Actual three-call research latency and real factual quality are still unproven.
Existing source availability, provider completion, deadlines and the bounded
32 KiB verifier request can still cause safe unavailability.

Read-only inspection independently confirmed known rollback
c3dec7ab-f201-4abf-bd62-32caed7c3ced at 100%, GUIDE_ENABLED=0,
GUIDE_ENABLE_WEB_SEARCH=0, GUIDE_VERIFICATION_ONLY=1. Latest uploaded paid code
can remain inactive. The durable namespace/history is preserved; exact remaining
reservations/capacity and current credit are **not** inferred from the cap.

## Guarded publication: separate authorization required

After reviewing the new local commit, substitute its exact SHA below. Stop on a
new teammate commit; never force. These commands are preparation, not permission
to publish or activate paid traffic.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedRelease = Read-Host 'Exact separately reviewed local release SHA'
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne '32a7a2a1f7d91b7569efa5810a86490c3af59e83') { throw 'STOP: review newer teammate changes' }
if ((git rev-parse HEAD) -cne $guideReviewedRelease -or $guideReviewedRelease -notmatch '^[0-9a-f]{40}$') { throw 'STOP: wrong reviewed release' }
if (git status --porcelain) { throw 'STOP: dirty worktree' }
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: main not preserved' }
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale professor seal' }
node dev/prepare-guide-expo.js --check-bundle
if ($LASTEXITCODE -ne 0) { throw 'STOP: stale expo seal' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'STOP: preservation or secret audit failed' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: unexpected production state' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: publication failed; never force' }
gh run list --workflow deploy.yml --commit $guideReviewedRelease --limit 1
# Watch the returned run: gh run watch <run-id> --exit-status
# Require success for the exact SHA, then recheck verification-only production.
```

## Guarded professor activation and ONE real test

Only after separate deployment authorization, successful exact-SHA Pages release,
verified current funding/project/model settings and review of durable headroom:

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; shut down if activation may have occurred' }
```

The existing script checks the professor seal/config and known off predecessor,
pins the $9/$9/80 config, uploads the exact sealed bundle without rebuilding,
then inspects state. It cannot select the $90 profile from Action Professor.
Current credit must exceed the $9 reservation cap; previous reservations count.
Flags acknowledge owner review, not an independent reading of private balances.

Only with separate paid-test authorization, use the actual public Chrome site
and a fresh Turnstile proof. Ask **once**:
“How does Gausian splating turn photos into a 3D view?” No checkbox is needed;
the existing pre-submit privacy disclosure authorizes automatic research.
Require HTTP 200, research decision, three provider calls, full local model
gpt-5.4-2026-03-05 and mini gpt-5.4-mini-2026-03-17, answered live_web payload,
external-evidence-v1 and retrieved-evidence-v1 verification markers, useful
explanation and genuinely supporting readable source links. Inspect Network
response/headers; a friendly fallback or HTTP 200 alone is not success.
One attempt reserves up to $0.804780; do not automatically retry. Safe receipt
only: status, allowlisted headers and timing. Do not share request/proof bodies.

On failure, stop and restore backend-first verification-only immediately:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

Shutdown rolls back to the known off version and inspects it without depending
on a build or release seal; in-flight work can finish. It never resets history.
Expo promotion remains separately authorized/funded and uses the same sealed AI.
