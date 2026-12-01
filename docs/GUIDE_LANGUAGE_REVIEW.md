# Natural-language quality repair: local review

**Superseded flow:** [GUIDE_AUTOMATIC_RESEARCH.md](GUIDE_AUTOMATIC_RESEARCH.md)
records the owner's subsequent automatic-research requirement. Its model-directed
two-call local / three-call research flow, disclosure, frontend-publication gate
and latency/capacity figures replace the rollout assumptions below. This document
retains the original measured operate/work root cause and repair history.

Prepared from `41cadcb`, after the owner's real paid A/B test. No deployment,
push, ledger change or additional paid request is included. The real question A
failed; B displayed approved wording. Neither output alone proves model success.

## Measured cause

`node dev/trace-guide-language.js` reproduces the legacy path with fake HTTP and
semantic resolution disabled. It instruments the unchanged retrieval algorithm
locally; instrumentation is not shipped. Evidence is saved in
`tmp/guide-language-before.json` and `tmp/guide-language-trace.log`.

| Legacy stage | A: “How does the folding machine in Room 116 operate?” | B: same question ending “work?” |
| --- | --- | --- |
| Best topic | `continuous-sheet-folding` | same |
| Highest score | 25.852180 | 25.852180 |
| Top passage BM25 component | 9.133065 | 9.133065 |
| Specific term outside topic identity | `operate` | `work` |
| Specific-term evidence coverage | 0 | 1 |
| Answerable passages | none | `fact-script-room116-project-3-process` |
| Retrieval outcome | `insufficient_specific_evidence` | matched |
| Generation calls in local reproduction | 0 | 1 |
| Answer-verifier calls | 0 | 0 |

The reviewed profile includes `work` in its answerability phrases. The index
correctly recognizes the topic, but exact token coverage gates the response before
the model. It also requires 100% specific-term coverage for a passage, so merely
reducing the first threshold would not solve general paraphrases. No synonym or
threshold change was made to make A pass.

Research policy accepts A as educational engineering, not hazardous operating
instructions, and can construct an approved folding anchor. With research consent
off, the assistant returns the unsupported local outcome without calling search
or GPT. With consent on, existing reputable-source technical research remains a
separate path. This was not a Turnstile, provider-permission or model-quality
rejection for A.

B's legacy handler invokes generation but retains canonical wording whenever a
route has directions. That branch skips verification; a generation error also
silently falls back to canonical wording. **The historical real B generation
success cannot be determined retrospectively from that answer.** Owner provider
records correlated with the original request time could establish it; no such
records were supplied, and no success is claimed here.

## Repair and evidence boundaries

Professor/expo production runtimes now use bounded semantic evidence selection
when lexical retrieval returns no match, insufficient evidence/answerability, or
ordinary multiple-topic ambiguity. The full pinned GPT-5.4 sees a compact catalog
of all 33 approved topics and the content of all 116 approved facts. It returns
only an outcome, one topic ID, and up to four fact IDs. It does not write answers,
new knowledge, source URLs, locations or permissions at this stage.

The server checks exact shape, known topic, fact membership, same-topic membership,
deduplication and cardinality. Conflict, explicit reviewed ambiguity, excluded
evidence and deterministic safety rejection cannot be overridden. Unknown units
must remain unsupported; an unidentified “this machine” without context needs
clarification. A contextual educational “How does this machine operate?” may use
the validated remembered topic. “How do I operate/start/repair it?”, exact settings
and bypass requests remain blocked. Model-assisted checking is not guaranteed
entailment or a complete safety classifier.

A lexical match now nominates a bounded approved topic rather than limiting the
generator to the one passage winning a word-score tie. Its original selected facts
are first, followed by that topic's remaining approved facts (at most nine in this
release). Generation chooses the minimal relevant evidence for the **original**
question. Independent verification checks both entailment and whether that evidence
answers that question. Semantic fallback uses its selected facts only. Conflicting
retrieval outcomes do not reach this expansion.

Every answered local response in these two profiles requires successful generation,
valid approved fact IDs, a safe bounded answer, and the independent full-model
verifier. This includes route answers; canonical directions are still attached
unchanged by the server. Generation/verification errors or rejection now return
unavailable instead of a plausible canonical success. Legacy/default development
and offline fixtures retain their existing behavior.

Research spelling tolerance uses bounded edit distance only for **source-policy
routing**, including Gaussian-splatting misspellings. It neither identifies actual
equipment nor approves facts, and sends the original question unchanged. Official
university questions stay Rutgers-only; technical research still requires consent,
the existing reputable registry, retrieved citations, bounded source GETs and the
independent technical verifier. External claims never enter the 116 facts.

## Cost, limits and latency

No cap, reservation price, namespace, stable object name, secret or model setting
was changed. Professor remains **$9 cumulative / required daily $9 / 80 cumulative
attempts**. Expo remains $90/$90/600. Original lifetime history still counts and
exact current balances remain unknown, now including actual paid acceptance usage.

| Path | Maximum reservation | Attempts |
| --- | --- | --- |
| Lexically matched local generation + verification | $0.192080 | 2 |
| Semantic selection + generation + verification | $0.288120 | 3 |
| Rejected/unknown semantic selection, without generation | $0.096040 | 1 |
| Direct official Rutgers research | $0.612700 | 1 |
| Technical research + evidence verification | $0.708740 | 2 |

The resolver uses the existing full-model dispatch reservation even though output
is capped at 350 tokens. Its complete payload is checked against 32 KiB; generation
and verification retain existing byte/token price bounds. No retry/refund occurs.
Previously route answers could cost one call; requiring their verifier adds one.
An unsupported lexical question can now consume one interpretation reservation.
If a non-current Rutgers question first receives unsupported semantic selection
and then uses its consented official-search fallback, both reservations count:
$0.708740 / two attempts. Current official and eligible technical lookups retain
their direct research paths, without a preliminary semantic call.
With hypothetical empty history, 80 attempts allow at most **26 complete three-call
local turns**, not 80 questions. Partial turns may consume reservations before a
later stage hits the cap. Do not assume empty history or spend the whole allowance
on language evaluation.

Semantic selection is capped at 6 seconds; its generation and verifier stages at
12 seconds each. Total local provider stage allowance is at most 30 seconds,
plus up to five seconds Siteverify and network overhead, within the existing
45-second client bound. Ordinary two-call local stages remain 15 seconds each.
Source research timing remains unchanged. Actual latency and resolver performance
are pending paid acceptance; a large model input can still time out.

The durable 20 calls/IP/minute and six leases remain unchanged. Three-call turns
mean only six complete turns fit in an otherwise unused IP minute; a seventh can
fail partway through. Pace submissions at least **12 seconds apart**, wait for
each answer, and keep smoke in a separate minute from the demonstration. Shared
campus traffic and previous calls can still consume headroom.

## Tests and honest limits

`node dev/evaluate-guide-language.js` covers **58** diverse questions: folding,
Room 116, printers/materials, Gaussian/additive/CAD research, Rutgers ISE/university,
professor/project history, poor spelling/grammar, context, ambiguity, unknown units
and hazardous requests. Equivalent mechanism questions require the process fact;
alignment/history/material questions require their different evidence. The unknown
build date may receive the approved explicit qualification that the patent date
does not establish the machine's build date; it must not invent a date.

The evaluation uses explicit expected semantic selections and fabricated model/
verification responses. **58/58 is a protocol/evidence-routing result, not a real
GPT language-understanding score.** It proves the fallback is reachable, constraints
are enforced and the right evidence can pass through generation/verification. It
does not prove the real selector will choose correctly on all those questions.
The original 144-case offline expo evaluation also passes. Paid human acceptance
is still needed, with questions improvised by the reviewer rather than only these
fixtures.

Focused tests additionally reject invented/cross-topic/duplicate IDs, extra output
fields, failed generation and rejected verification; preserve nonrefundable cost;
reject unsafe requests and invalid proofs before models; and verify A/B evidence
equivalence and real production-handler headers. Native workerd/SQLite checks run
the three-stage A path with fake upstreams, alongside replay, restart, budget and
technical-citation checks. The full suite, 55 Room 116 checks, builds, release
evaluations, source/credential audits and Worker dry-runs are recorded in CHANGELOG.

## Runtime success evidence

After a separately authorized rollout, inspect the real POST in Chrome Network:

- `X-Guide-Resolution: semantic` for A, normally `lexical` for B.
- `X-Guide-Generation: succeeded` and `X-Guide-Verification: passed` for **both**.
- `X-Guide-Provider-Calls: 3` for A, normally `2` for B.
- `X-Guide-Local-Model: gpt-5.4-2026-03-05`.
- HTTP 200, `approved_local`, outcome `answered`, relevant original fact references,
  a useful answer and unchanged canonical directions.

These server-generated headers reflect validated real Responses completions and
the independent check; no model-supplied status is trusted directly. HTTP 200 or
canonical-looking text alone is insufficient. A mismatch/unavailable response is
a failed acceptance. Headers contain no key, proof, visitor text or provider body.
Correlate times/model usage in the owner project records if further confirmation
is needed. Technical research uses its existing `external-evidence-v1` marker and
opened supporting citations; do not substitute these local-generation headers.

## Guarded rollout and rollback, only after separate authorization

Read-only inspection during this repair found a rollback to verification-only
`c3dec7ab-f201-4abf-bd62-32caed7c3ced` active. This agent did not perform that
rollback. The inspector previously mixed the newest uploaded paid code/settings
with active deployment history. It now reads active-version bindings. For the
known rollback only, it verifies the immutable version and previously inspected
script ETag; unknown mixed-source versions fail closed. A focused regression
guards against treating a newer paid upload as the active rollback.

Prepare/seal both profiles using the existing commands in
[GUIDE_PROFESSOR_DEMO.md](GUIDE_PROFESSOR_DEMO.md). Regenerate old seals after this
source change. The reviewed files must pass `--check-bundle --professor` and
`--check-bundle`; the same new Worker bundle serves professor and expo.

After separate rollout authorization, confirm the **current** credit after the
already-paid test; do not reuse a stale $9.98 observation as a new measurement:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideCurrentCredit = [decimal](Read-Host 'Actual current prepaid credit, USD')
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Professor -Approval 'DEPLOY PROFESSOR 9/9/80' -VerifiedCreditUsd $guideCurrentCredit -ModelAccessVerified -PublicSecurityVerified -LedgerCapacityReviewed
```

The unchanged deployment script requires the known verification-only predecessor,
exact sealed source/config, professor profile and original production namespace.
It uploads the exact sealed bundle without rebuilding and inspects the new live
state. It cannot select the expo profile through the Professor action. If another
deployment occurred meanwhile, stop; do not bypass that predecessor guard.

Only after separate paid-test authorization, ask A, B, then an improvised misspelled
technical research question with consent. Maximum for those three: **$1.188940 /
seven attempts**, before prior history. Do not run all 58 paid. For a natural
follow-up instead of B, conservatively allow one additional selection: at most
**$1.284980 / eight attempts** for A + follow-up + technical research. No automatic
retry or fourth question. Check response status/evidence/headers, relevance and
latency, not identical wording. Manual browser replay remains inconclusive, not
a passed real-world security test.

On any failed rollout inspection or critical answer/citation/provider failure:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'
```

This is backend-first verification-only rollback, with no ledger reset/refund.
In-flight calls may finish. No push or Pages deployment is needed for the server
repair; shared spelling-policy changes will reach the published browser only in
a separately authorized future frontend publication, but server routing already
applies them to the original submitted questions.
