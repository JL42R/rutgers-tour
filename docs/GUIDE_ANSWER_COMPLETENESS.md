# Final answer-completeness repair

December 1, 2026; professor demonstration at 2 PM Eastern. Local implementation
only: no push, deployment, paid OpenAI call, budget change or production ledger write.
Started from calendar repair `d249d0c6cf9030947cea992851fb51f07fc2d56a`, fetched
expected main `f25a98f17d66bc4a4e6e647108406b2c24a12cf0`, and merged PR #100.
Only the changelog required routine concatenation; no material product conflict.
PR #100 DESIGN.md and PR #99 AGENTS.md are preserved exactly. PRs #94–#100,
three scenes, all 12 Guide entry points, portraits, dialogue, navigation, mobile,
completion/progress and feedback functionality remain intact.

## Confirmed defects and correction

The owner's collector comparison/challenges question returned a 527-character
source extract that reproduces four immutable approved mechanism/design facts.
It omitted the separately approved tennis-challenges fact and did not address
all requested challenges. It was not truncated. The original rejected draft is
unavailable; its label alone cannot establish unsupported_claim versus
question_not_answered. The old choice verdict collapsed grounding/completeness
into one selection and did not expose independent booleans for both candidates.

1. grounded-guide-answer.js now requests generatedGrounded/generatedComplete and
   extractGrounded/extractComplete separately in the existing second local call.
   Each is a required boolean. Selection must agree with both verdicts and prefer
   a valid generated draft. A selected grounded-but-incomplete candidate rejects
   with question_not_answered even if selection says to use it. A complete but
   ungrounded candidate rejects. Missing/extra keys, inconsistent choices/reasons,
   unknown/duplicate/empty support IDs still fail closed. Complete approved-source
   extracts remain available, explicitly labeled "AI draft not accepted".
   Identical draft/extract keeps the existing grounded/answersQuestion schema;
   answersQuestion is explicitly defined as coverage of ALL material parts.
2. Planner instructions require all requested dimensions to be supported before
   choosing matched. Descriptions do not stand in for requested challenges or
   tradeoffs. Missing general reasoning selects the existing research branch;
   selected approved facts must represent every subject. No question string,
   collector-specific inference, new fact, synonym list or extra model call.
3. automaticResearchPlan keeps the planner's validated fact IDs, bounded to four
   unique facts in one approved topic and <=800 characters. No substitution of
   arbitrary first-two topic records. Unknown, duplicate, cross-topic, excessive
   or overlong evidence blocks safely. Local/external source identities remain
   separate. Existing identity/permission and Room 116 safety guards stay fixed.
4. The excerpt writer still drafts external claims ONLY from independently fetched
   evidence. With technical anchors, it addresses missing GENERAL reasoning while
   approved facts are displayed separately. The independent verifier checks
   completeness of that combined display, with local claims supported only by
   approved facts and external claims supported only by their cited excerpts.
   No assumed manufacturer, project failure, unit specification or measured result.
5. Failed research now says it could not verify a complete answer to every part
   from the available sources. It returns no unverified draft or citations. No
   correction/research retry follows a rejected local answer: a mistaken local
   plan fails closed, rather than silently becoming a five/six-call operation.

The grounding and completeness decisions remain model judgments, not formal
proofs. Explicit fields prevent accepting a declared negative verdict; they
cannot prevent the model from incorrectly declaring an answer complete. Live
acceptance is necessary and mocked tests must never be described as that acceptance.

## A–E regression evidence (all model responses synthetic)

| Question | Tested behavior and evidence boundary |
| --- | --- |
| A: collector differences and challenges | The exact four-fact 527-character extract is rejected when completeness is false. A simulated research decision preserves tennis AND golf facts, supplies cited general considerations separately and passes a source-sensitive independent fixture check. Four calls, not a local attempt plus retry. Missing external support rejects. |
| B: "Okay, but how would we measure which one performs better?" | Same-client A→B test carries the original question/context. Two local calls use approved proposed metrics and retain "not reported" qualifications; no invented measured comparison. |
| C: "Can you tell me what's in Room 116?" | Existing source-sensitive tests accept supported generated wording or independently checked complete extracts. P2/P3 and P1/P4/P5/P6 placeholder limits remain; invented laser/project/results and malformed verdicts reject. |
| D: Rutgers New Brunswick Spring 2027 official-calendar request | Four-call official-domain fixture fetches a table containing the actual stated start date and preserves citation association. A source without the date declines before verification. Legacy decoding/table extraction repair is retained and separately tested. |
| E: "How does Gausian splating turn photos into a 3D view?" | Existing four-call evidence-first, citation mapping, source-subset, unsupported-claim and missing-source regressions remain. The owner previously reported real visible success; this build has no new paid acceptance. |

The model-selection fixtures choose outcomes; they do NOT prove that live GPT-5.4
will make the same semantic decisions. External engineering references in fixtures
are synthetic, not assertions that those public URLs contain the fixture claims.
Real read-only Rutgers HTML GETs in the calendar investigation established that
the repaired extractor retains January 19, 2027 on both supplied official pages;
this completeness change does not alter that decoder or the table-text extractor.

## Preservation, validation and seals

1,316 full tracked tests pass, including separate completeness/grounding rejection,
missing/nonboolean verdicts, selected-anchor bounds, A→B history and exact calendar
wording. All tests use fake model transports. Production Vite build passes with
the pre-existing large-chunk warning. Native workerd verifies legacy HTML decoding,
strict declared UTF-8, Gaussian research accept/reject, automatic research and
provider limits. Professor and verification-only security tests cover missing,
invalid, expired/future, wrong-host/action, malformed/redirected proofs and replay.
Disposable SQLite tests preserve prior reservations through restart, shutdown and
expo promotion; production history is never seeded, reset or changed.

The automatic Chromium fixture now explicitly SELECTS its folding location fact;
it no longer relies on the removed first-two-facts substitution. The production
contract and assertions remain strict. Automatic and combined-tour Chromium,
all four Worker dry-runs and preservation/secret checks passed. Final post-commit
audit and seal checks are still required before publication. All teammate
product files and the 116-fact knowledge release remain unchanged.

Prepared professor and expo seals have identical code SHA-256
`c279e6607c0790c20539e1a757bf0416d8dc86b6a3fc9d4c6f6a87fc23542656` and source SHA-256
`0fddc133c320f11ab96dcb42949a6b760f6277beda3269165d787386b82a4e37`.
Ignored local proposal/bundle files are required by the deployment guard; they
are not public deployments. PR #100's product documentation is not rewritten.

Calls/reservations are unchanged: local TWO full calls/$0.192080 maximum;
research FOUR attempts/$0.900820 maximum. Choosing research instead of an incomplete
local answer uses two additional attempts/$0.708740 reserved, within the EXISTING
profile. Professor remains $9/$9/80, expo $90/$90/600. Existing historical attempts
still count; current prepaid balance and durable headroom are unknown. Do not
assume funding or renewed capacity. No price, rate limit, timeout or cap increase.

The local choice adds four boolean fields inside the same 200-token output cap.
Input-byte maximum tests pass; planner still fits the 32 KiB request bound at the
maximum escaped visitor/context inputs. New schema acceptance and actual latency
are not live-tested. Prior observed local ~4 seconds and research ~10 seconds are
baselines only. Stage/overall limits remain; any incomplete output still rejects.

## Exact guarded publication after SEPARATE authorization

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedRelease = Read-Host 'Exact separately reviewed completeness release SHA'
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw 'STOP: fetch failed' }
if ((git rev-parse origin/main) -cne 'f25a98f17d66bc4a4e6e647108406b2c24a12cf0') { throw 'STOP: review newer teammate updates' }
if ($guideReviewedRelease -notmatch '^[0-9a-f]{40}$' -or (git rev-parse HEAD) -cne $guideReviewedRelease) { throw 'STOP: wrong reviewed release' }
if (git status --porcelain) { throw 'STOP: dirty worktree' }
git merge-base --is-ancestor origin/main HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: main not preserved' }
git merge-base --is-ancestor d249d0c6cf9030947cea992851fb51f07fc2d56a HEAD
if ($LASTEXITCODE -ne 0) { throw 'STOP: calendar repair missing' }
git diff --exit-code origin/main HEAD -- DESIGN.md AGENTS.md
if ($LASTEXITCODE -ne 0) { throw 'STOP: teammate instructions/design changed' }
node dev/prepare-guide-expo.js --check-bundle --professor
if ($LASTEXITCODE -ne 0) { throw 'STOP: professor seal failed' }
node dev/prepare-guide-expo.js --check-bundle
if ($LASTEXITCODE -ne 0) { throw 'STOP: expo seal failed' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'STOP: preservation/secret audit failed' }
node dev/prepare-guide-expo.js --inspect-previous-verification
if ($LASTEXITCODE -ne 0) { throw 'STOP: paid-off production not confirmed' }
git push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'STOP: never force' }
gh run list --repo JL42R/rutgers-tour --workflow deploy.yml --commit $guideReviewedRelease --event push --limit 1
# gh run watch <exact-run-id> --repo JL42R/rutgers-tour --exit-status
# Require successful Pages validation/deployment for the exact published SHA.
```

No command in that publication block was executed for this preparation. Paid
Worker activation/test still needs separate authorization and owner verification
of CURRENT project credit/model access/security and existing durable capacity:

```powershell
$guideCurrentCredit = [decimal](Read-Host 'Actual CURRENT verified prepaid balance, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
if ($LASTEXITCODE -ne 0) { throw 'STOP; use shutdown if activation may have occurred' }
```

Emergency backend-first shutdown, only when authorized:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

## Release decision before 2 PM

Publish only after all automated/native/browser/security/preservation/seal checks
pass and the owner separately authorizes the final local SHA. Code publication
does not activate paid traffic. For paid activation, require one controlled real
comparison question A first: both documented designs, relevant supported general
challenges, four calls, independent verification and useful matching citations.
If authorized and funded, B checks the natural follow-up without measured-result
invention; D checks the calendar fix in production. Do not automatically repeat E
or run a large paid suite. A+B+D reserves at most $1.993720/ten attempts, subject
to EXISTING allowance; A alone $0.900820/four attempts. No automatic retry.

If validation or separately authorized real acceptance cannot be completed with
time to recover before the demonstration, retain the known published build and
the scripted tour instead of making an unverified last-minute paid change. The
public frontend can be reviewed independently while the backend stays paid-off.
