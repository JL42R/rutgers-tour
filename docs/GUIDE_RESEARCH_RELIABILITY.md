# Complete automatic research reliability audit

For the subsequent local overview failure and explicit unsupported-claim research
verdict, use [GUIDE_LOCAL_AND_EVIDENCE_FIRST.md](GUIDE_LOCAL_AND_EVIDENCE_FIRST.md).
It supersedes this document's automatic three-call flow and release seals.

December 1, 2026. Professor demonstration today at 2 PM Eastern.
Baseline: published main `95664cba15de68e410735ad05696bbb4cffcc9a9`.
During final review, fetched and fast-forwarded teammate PR #95, main
`b7b93f0502a605b9b1b61d7be70fb12057de5b04`, preserving all nine teammate files
exactly. The only overlapping local changelog entry was backed up and reapplied;
no teammate branch was modified. New welcome/directional changes supplement PR #94.
This review authorizes local repair/testing/commit only. No push, deployment,
paid model call, spending-limit change or production ledger mutation occurred.

Publication preflight subsequently found PR #96 merged at
`bdab4156bf7572be55834d3bb0846323f0ebf6d8`. The expected-main guard stopped the
authorized push of `0368296` before publication. A local merge now preserves
PR #96's Room 116 completion tracking alongside the reviewed repair. Research
Worker code is unchanged from `0368296`; all teammate dialogue/UI files match
new main exactly. Only CHANGELOG.md conflicted; both entries were preserved.
The new local integration SHA needs review before publication. Use the updated
expected-main guard below, never force the older commit over PR #96.

The first integrated run found one pre-existing PR #96 test regression: it
compared the correctly asserted Reagan faculty presentation with a historical
CORE Guide snapshot. The correction retains all faculty assertions, normalizes
only the approved presentation fields before comparing historical geometry,
and preserves all PR #96 completion tests. No product code is changed by this
correction. The audit permits only the exact before/after blobs
285de282f4d6837eb61586465e41186e8135f30b ->
dfb2307d0c9c7bd5a61afef92524d911c0721396 for that one test file.

PR #96 integration validation: **1,228 tests passed**, including its completion
tracking cases and the unchanged research regressions. Production build, isolated
Chromium automatic flow and all four Worker dry-runs passed. Research Worker code
is byte-identical to reviewed `0368296`. The only new non-documentation correction
is the historical test expectation described above. No publication occurred.

## What the latest receipt proves

Owner reports HTTP 200, research decision, three provider calls, upstream 200,
research_verification / evidence_rejected, 9,898 ms. Compared with earlier
one-call planner and two-call prose failures, this request reached fetched
evidence and the independent full-model check. It did not deliver verified
research to the visitor. HTTP 200 and a completed provider call are insufficient
acceptance criteria.

The historical search answer, source URLs/excerpts and verifier output were not
retained. The exact original rejection is UNKNOWN. The old code could emit this
grouped failure for verified:false, an omitted/duplicate/unknown evidence ID,
a correct sufficient subset, malformed JSON/shape, or incompatible citation
associations. Irrelevant or incomplete excerpts could legitimately cause a
negative model decision. These possibilities cannot be distinguished retroactively.
Provider timeout/HTTP/incomplete-envelope errors already have distinct diagnostics;
the supplied receipt does not establish one of those transport failures.

## Confirmed defects and corrections

| Location | Reproduction | Correction |
| --- | --- | --- |
| guide-research-evidence.js, verifier return validation | Old verifier instructions say return exactly the IDs needed; a completed verified:true result selecting one sufficient source out of two returns false because runtime demands equal array lengths | Permit nonempty, unique known IDs forming a sufficient subset; independently require ALL claims and retained attributions supported; remove unselected citations from the public result |
| Old researchDocumentText, now guide-evidence-text.js | Public Inria HTML has an unrelated commented-out caption. Old extraction includes it; abstract starts at character 1,175 and first 2,000 bytes omit the anisotropic method paragraph | Skip complete HTML comments, scripts, styles, navigation and other passive-excluded content. Find actual main tags while parsing, not inside comments/scripts. Preserve real paragraph boundaries, not HTML source line wrapping |
| fetchResearchEvidence excerpt selection | A valid late article paragraph can lie beyond the first 2,000 bytes | Select up to three relevant whole paragraphs/sentences across the SAME bounded document. Total remains <=2,000 UTF-8 bytes; discontinuities are marked. No word/byte truncation of a claim, no generated summaries. Relevance selection is not evidence approval |
| guide-web-search.js partial-source branch | Existing fallback replaces every surviving native span with 0..rawAnswer.length, requiring each distinct source to support every claim | Preserve original URL/offset associations; remove failed sources from eligible citations; verifier must still find all claims supported by the remaining native attributions. Missing sole support rejects the whole answer |
| guide-research-evidence.js + provider diagnostics | JSON errors, model rejection and local ID/shape rejection collapse to one reason | Validate a strict reason field and report allowlisted condition details. Keep provider/timeout diagnostics distinct and do not overwrite a detailed verifier failure with a generic search-layer event |
| documentPrefix / excerpt bytes | A byte cap can bisect a valid UTF-8 character | Drop only an incomplete trailing character at the document cap, retain fatal decoding of invalid interior bytes. Excerpts use complete Unicode text/passages |

Reproduction script/report in ignored local artifacts:
tmp/guide-reliability-baseline.mjs and tmp/guide-reliability-baseline.json. It loads
the original module from Git HEAD before repair, uses completed fake model output,
and measures saved public HTML. Old sufficient-subset acceptance: false; repaired:
true. No real model output is claimed.

## Source measurements: no paid calls or expanded limits

Four public primary pages were fetched with manual redirects, a five-second bound
and at most 131,072 bytes, matching production policy. These are examples, NOT
recovered historical citations. No provider API was used.

| Sample | HTTP / bytes read | Finding |
| --- | --- | --- |
| Inria Gaussian project | 200 / 24,198 | Old prefix contains hidden unrelated caption, misses core method. Repaired query-specific excerpt is 1,534 bytes, includes the method, excludes the comment |
| NIST additive manufacturing | 200 / 108,146 | Readable text exists within the current cap; passage selection avoids prefix-only dependence |
| Rutgers ISE home | 200 / 94,081 | Main/article content is inside the cap; official-only policy remains mandatory |
| Prusa PLA article | 200 / 131,072, capped | This sampled document yields no usable article text within the cap. HTTP 200 is not evidence. It remains unavailable; alternatives must come from the existing source registry |

Local parsing/selection averaged about 0.2–1.5 ms per saved sample over 50 runs;
this is a local CPU measurement, not Cloudflare or model latency. Bounded HTML
cannot guarantee access to JavaScript-only, PDF-only, redirected or paywalled
content. No automatic retry, second search, domain expansion or larger read is
introduced. See the actual [Inria primary project](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/).

## Verifier contract and citation integrity

The full-model check still receives question, bounded previous question, approved
equipment facts separately, raw citationText, displayed answerText, original native
spans and fetched excerpts with exact URLs/IDs. Raw native indices are validated
before normalization. An annotation may locate attributed prose or its inline
source marker; the verifier checks the adjacent claim, not whether a link label
appears verbatim in a document. See [OpenAI citation output documentation](https://developers.openai.com/api/docs/guides/tools-web-search?api-mode=responses).

Search now explicitly requests a few directly supported mechanism claims, citing
each sentence to the page actually supporting it. It discourages unsubstantiated
numbers, comparisons and examples. General principles cannot establish actual
equipment manufacturer/model, capabilities or permissions. All prior answer
safety, approved-domain/source-trace, URL/body-link and native-span guards remain.

Overlapping/paragraph-wide citations are checked collectively claim by claim;
every claim needs appropriate support and every retained source must support an
attributed claim. A page about one sentence need not contain every other sentence.
This removes an unnecessarily strict old instruction, without accepting any
unsupported claim. Distinct native associations are still preserved.

Verifier wire result is exactly {verified, reason, evidenceIds}. The root object
forbids extras; IDs are enumerated from fetched evidence. reason is supported iff
verified=true. Success requires nonempty unique known IDs. A model's sufficient
subset permits removal of redundant sources, never unsupported claims or arbitrary
citations. Only citations whose URLs map to selected fetched IDs are displayed.
All original and normalized factual claims must remain supported and correctly
attributed by retained sources. Empty, unknown and duplicate IDs fail closed.

The full verifier's reasoning effort is explicitly none, matching the documented
[GPT-5.4 default and supported setting](https://developers.openai.com/api/docs/models/gpt-5.4).
It still uses the full pinned model, 200 output tokens and tools:[]. The separate
planner, local generation/verification path and mini search limits are unchanged.

X-Guide-Failure-Stage remains research_verification, reason evidence_rejected;
X-Guide-Failure-Detail now distinguishes:

- verifier_input: local invalid evidence/input, no successful verifier HTTP implied.
- verifier_json, verifier_shape, verifier_ids: completed upstream result failed the
  corresponding contract check.
- unsupported_claim, citation_mismatch, irrelevant_evidence, unsafe_content,
  equipment_attribution, normalization_changed, out_of_scope: independent model's
  principal rejection reason; this is a model classification, not a proven diagnosis.

Only allowlisted enums/status/timing/call counts are exposed. No question, URL,
excerpt, prompt, private response, key or Turnstile proof enters diagnostics.
HTTP 429, timeout, incomplete output and request-byte bounds retain the existing
provider categories and are not disguised as semantic evidence rejection.

## Full pipeline review A–J

| Stage | Finding / safeguard |
| --- | --- |
| A interpretation/schema | Published outcome-specific planner schema remains intact, all 116 facts supplied, original spelling/context preserved; malformed decisions reject |
| B local grounding/decision | Approved facts/independent local check retained; no lexical match required for general model-directed research; unknown unit identity and excluded/conflicting knowledge remain blocked |
| C mini search | Pinned gpt-5.4-mini-2026-03-17, one required web tool, low context, <=500 tokens, no retries |
| D response/citations | Completed envelope, one search trace, 1–6 bounded annotations, approved URLs, exact retrieved/cited membership, original bounds; displayed text <=1,600 characters |
| E source policy | Rutgers institutional claims official-only; general engineering existing 31-domain registry; no arbitrary host/private network/redirect exception |
| F source retrieval | <=3 parallel GETs, five seconds each, <=128 KiB each, no credentials, redirects manual; comments removed and excerpts remain <=2,000 bytes |
| G evidence quality | Whole relevant passages, no hidden comment evidence, all excerpts untrusted; overlap never approves a fact; irrelevant/missing evidence rejects |
| H independent full verification | Strict reason/ID schema, full answer coverage, per-source attribution, source subset pruning, raw/displayed consistency; no forced true |
| I frontend | Existing envelope, external-evidence-v1/retrieved-evidence-v1 gates and textContent/source links remain compatible; DOM rendering and actual Chromium regression tested |
| J timing/abuse/spending | 6-second planner + 10-second search + <=5-second parallel sources + 10-second verification fit the 32-second overall/45-second browser limits only with limited overhead. Abort remains fail-closed. Same admission/rate/concurrency and durable reservations |

No research-repair change to Turnstile, replay/expiry checks, server credentials,
privacy disclosure, automatic authorization, scenes, 12 NPCs, PR #94 or approved
knowledge. Latest main's PR #95 welcome, portrait styling and directional-distance
changes are preserved byte-for-byte, with refreshed source seals and validation.

## Validation and practical limits

25 new complete reliability tests use the real production handler, budget object,
automatic client and renderer with synthetic model/source transports. Their verifier
fixture examines ACTUAL extracted evidence and citation associations, selects a
sufficient subset and rejects absent/misattributed claims. It is an exact-entailment
test oracle, not GPT semantic reasoning. Tests include misspellings/awkward grammar
passing unchanged, actual second-turn context, Rutgers policy, printing materials,
multiple distinct sources, redundant sources, partial failures, irrelevant/comment
text, malformed verdicts and upstream failure. Existing safety/injection/unit-claim,
planner/local folding and budget/security regressions also remain required.

Native workerd/SQLite checks demonstrate both complete subset acceptance and
unsupported-content rejection; automatic regression and real isolated Chromium
tests intercept all model/Turnstile/source requests. These tests cannot establish
real model judgment, live source availability or current model permissions.

Final checks against integrated PR #95: **1,226 tests passed**, including 25 new
reliability cases; 58/58 automatic language contract cases, 52/52 production cases
and 144/144 expo comparisons passed (all model outputs synthetic). Native
conditional verification, automatic research, token/security and ledger restart/
shutdown/promotion checks passed. Isolated Chromium automatic flow, production
build and all four Worker dry-runs passed. Preservation and secret audits are
recorded locally; human real-model quality acceptance remains pending.

Both professor and expo seals have code SHA-256
`e423bc26812efc690b5e54f0e0e72a1f5bab52021be8480206be9fa3c65b9e60`
and source SHA-256
`36935a21537e871563ff974c766aabaa4b8ab78d2467086ae1d2f6c70cea1c65`.
The separate exact policies remain $9/$9/80 and $90/$90/600. Ignored local bundles
and proposal files are required for guarded deployment; stale historical seals
must never be substituted for these source-checked artifacts.

No new provider call or retry. Local remains two full calls/$0.192080 reserved.
Automatic research remains full planner + mini search + full verifier, three calls
and $0.804780 reserved. The small reason field changes actual output/input tokens
within existing limits; no token allowance, prices or reservation is increased.
The owner's latest failed attempt took 9.898 seconds; repaired live latency is
unmeasured. Professor remains $9/$9/80 cumulative, expo $90/$90/600. Existing
failed/successful reservations count. No exact production ledger headroom or current
prepaid balance can be inferred from configuration; no read/reset endpoint added.

Recommendation for today's demo: keep the current three-call architecture and
concise, directly attributable claims. Removing the verifier/independent retrieval
would increase apparent availability at the cost of evidence guarantees. Adding
another model/repair retry would increase latency and reservations. Neither is
implemented. A reviewed cached reference corpus could help later, but is a separate
content/release task, not a last-minute replacement for real research acceptance.

## Guarded release: separate publication authorization required

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedRelease = Read-Host 'Exact separately reviewed local repair SHA'
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne 'bdab4156bf7572be55834d3bb0846323f0ebf6d8') { throw 'STOP: review newer teammate updates' }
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
if ($LASTEXITCODE -ne 0) { throw 'STOP: production not verified off' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: never force' }
gh run list --repo JL42R/rutgers-tour --workflow deploy.yml --commit $guideReviewedRelease --event push --limit 1
# gh run watch <returned-run-id> --repo JL42R/rutgers-tour --exit-status
# Require the exact SHA's successful validate AND deploy jobs. Reinspect Cloudflare.
```

## Separately authorized activation, ONE paid acceptance, shutdown

After successful exact-SHA publication/Pages release, separate paid deployment
authorization, current project/model/funding verification and durable headroom review:

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; shut down if activation may have occurred' }
```

Script pins professor config, checks reviewed seal/current off predecessor, uploads
the exact sealed bundle with --no-bundle and inspects live flags/models/caps/code.
Action Professor cannot choose expo. Existing guards require CURRENT credit >$9;
review switches acknowledge external owner review, not an independent balance read.

With separate paid-test authorization, actual public Chrome site, fresh Turnstile
proof and disclosure visible before submission, ask ONCE:
“How does Gausian splating turn photos into a 3D view?”

Require: HTTP 200, research decision, exactly three provider calls, answered
live_web payload, external-evidence-v1 and retrieved-evidence-v1 markers, no failure
headers, a useful mechanism explanation, and readable primary citations actually
supporting all claims. Open the links manually and assess the explanation; status
and mocked tests alone are not acceptance. Capture only safe headers/status/timing.
Do not share request/proof bodies, automatically retry or run a large paid suite.
One attempt reserves up to $0.804780; both dollars and three remaining attempts
must be available within the EXISTING cumulative ledger.

On any failure or missing marker, stop and restore backend-first shutdown:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

Shutdown restores known verification-only c3dec7ab-f201-4abf-bd62-32caed7c3ced
and inspects it, without a build/seal dependency or ledger reset. In-flight work
can finish. Do not declare production ready until the real acceptance succeeds.
