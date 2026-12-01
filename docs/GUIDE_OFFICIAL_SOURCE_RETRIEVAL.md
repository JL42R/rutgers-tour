# Targeted official-source retrieval review

December 1, 2026. Baseline main/local `1f015c035aff3ba409fe72011c2493e3016e2bfd`.
Local correction only; no push, deploy, paid request, budget change or ledger write.
Read-only inspection independently confirmed verification-only version
`c3dec7ab-f201-4abf-bd62-32caed7c3ced` at 100%, GUIDE_ENABLED=0,
GUIDE_ENABLE_WEB_SEARCH=0, GUIDE_VERIFICATION_ONLY=1. The latest inactive upload
was `c1bfe3d8-58d9-4a50-aa13-65b20c89b6f0`; active paid traffic remained off.

## Proven findings versus historical uncertainty

Owner's failed semester-date receipt: research, source_fetch/source_unavailable,
two provider calls, 5,187 ms. Planning and mini search reached source retrieval;
the writer and independent final verifier were not reached. This generic category
does not identify the failed URL, response status, encoding or timeout. No retained
source list/body establishes that either supplied page was cited in that request.
The elapsed time is consistent with a five-second source deadline but does NOT
prove a timeout. Do not substitute today's reproduction for historical evidence.

Read-only GETs used the same manual redirect/credentials/Accept settings and actual
bounded source extraction, not OpenAI, a browser session or a deployed new Worker:

| Official page | Actual HTTP result | Baseline extractor | Repaired extractor |
| --- | --- | --- | --- |
| https://nbregistrar.rutgers.edu/undergrad/s27ugcal.htm | 200, text/html, no redirect, 13,696 bytes, no declared charset | Fatal UTF-8 decode error | Accepted, 2,000-byte excerpt includes FIRST DAY OF CLASSES and January 19, 2027 |
| https://scheduling.rutgers.edu/academic-calendar/ | 200, text/html; charset=UTF-8, no redirect, about 110 KiB | Accepted, date already retained | Accepted, 1,994-byte excerpt retains Spring Semester Begins and Tue, January 19, 2027 |

The Registrar document contains isolated byte A0 for nonbreaking spaces, a valid
legacy Western HTML representation that is invalid standalone UTF-8. The old
fatal UTF-8-only decoder therefore rejects the complete valid source. Decoding
alone reveals a second defect: missing table-row boundaries merge most rows into
one oversized passage that is skipped. The old three-passage ceiling can then
retain only headings and an earlier row. No January date is hardcoded in runtime.
Raw public HTML, before/after receipts and excerpts are ignored local artifacts
under tmp/guide-calendar-*. These are diagnostic source documents, not a visitor
answer cache. No provider response or visitor text was captured.

## Narrow correction and source-selection path

The original automatic path remains full planner -> mini domain-restricted search
-> independent cited-source GETs -> full excerpt writer -> separate full verifier.
Rutgers date/policy intent selects rutgers-official-v1 and allowed_domains rutgers.edu.
Search trace/native annotation URLs, titles and spans must validate first. At most
three unique cited HTTPS URLs are fetched, concurrently. There are no discovered
uncited alternatives, network retries or automatic redirect following.

1. Preserve the 128 KiB prefix cap and five-second per-source deadline. Support
   UTF-8 and Windows-1252/standard alias declarations from HTTP or passive initial
   HTML metadata. HTTP declaration wins; unsupported declarations fail closed.
   Explicit UTF-8 corruption is NEVER reinterpreted as another encoding. For HTML
   with no declaration, try strict UTF-8 first, then the legacy Western HTML
   fallback. Undeclared plain text remains strict UTF-8. Comments/scripts cannot
   supply a fake encoding declaration. This is a small supported encoding set,
   not a browser's full encoding-detection implementation.
2. Preserve table/row boundaries as passive text paragraph boundaries. Fill the
   SAME 2,000-byte excerpt cap with whole ranked passages instead of stopping at
   three small headings/rows. Keep source order and explicit omission markers.
   No conclusion, date, policy, semester or project-specific rule is added.
3. All source failures still return unavailable before unverified text reaches the
   visitor. Safe X-Guide-Failure-Detail classifications now distinguish source_url,
   source_http_status, source_redirect, source_content_type, source_encoding,
   source_text_short, source_timeout, source_cancelled, source_network and
   source_all_failed. Multiple different failures aggregate to source_all_failed;
   surviving sources retain their original IDs/URLs. No raw exception, page,
   visitor question, hostname, token or credential enters public diagnostics.

HTTPS/domain/userinfo/port/control-character checks are unchanged. IP literals,
lookalikes, external domains and all redirects remain rejected. PDF/JSON/binary
content, blocked HTTP responses, short/unreadable documents and expired requests
remain unavailable. Readability does not approve a fact: sentence/source mapping
and the independent all-claims verifier remain mandatory. Search summaries are
still excluded from the evidence-first writer input. No canonical answer bypass.

## Separate collector comparison finding

No exact comparison question, fallback answer, selected fact IDs or original
verdict was supplied. The owner reports that descriptions were returned instead
of the requested challenges; that indicates incomplete coverage, not proof of
which selection/verifier step failed. No speculative collector runtime fix is made.

Actual approved P2 evidence includes:

- fact-script-room116-project-2-tennis-challenge: consistent pickup, maneuvering,
  capacity and reliability as ball positions change. This needs no external lookup.
- tennis-mech, golf-rake and golf-drive: mechanisms, including golf tracks for
  movement/turning on uneven ground. golf-path is a proposed boundary/inward
  routing plan, explicitly not verified pond performance.
- tennis-metrics and ise-metrics: suggested pickup/collection time, missed balls,
  balls retrieved and interruptions; NOT reported test results.

These support a limited grounded comparison. They do not establish exhaustive
golf design challenges, waterproofing failures, measured rates or successful pond
trials. Additional general engineering analysis may legitimately use the existing
technical-research branch, clearly separated from actual project claims. Research
cannot establish undocumented prototype tests. Descriptions alone should not count
as answering a requested comparison dimension. The existing planner/choice verifier
already requires all material parts; its live completeness judgment is fallible.
The exact text/IDs are needed to diagnose that reported partial answer further.

## Validation and reservations

Full tracked suite including new tests: 1,304 passed. Focused tests exercise legacy
and declared encodings, corrupted explicit UTF-8, metadata injection, whole rows,
different policy tables, source caps, all redirect statuses, blocked statuses,
PDF/nontext, unsafe URLs, cancellation, five-second timeout, partial failures,
safe diagnostics, four-call official research and correct citation associations.
Native workerd validates Windows-1252 behavior and strict explicit UTF-8 rejection
alongside accepted/rejected Gaussian research. Native automatic/budget/replay and
professor security checks pass. Isolated Chromium automatic flow passes. All model,
challenge and source fixtures in these regressions are fake; the two public-page
GETs are the separately identified real read-only checks. Zero real OpenAI calls.
Production build passes with the existing large-bundle warning.

Both profile compile dry-runs pass. Refreshed professor/expo code SHA-256:
`f86afe97e1bde2653b071c5357ab6a4817d9e1ec829b963d8ffe00493bd1653e`;
source SHA-256 `d9c3d7ef01faa549e60aff812b8219b2c2f1eae99ca67814dc279215bee74220`.
Exact sealed live-profile dry-runs, seal checks and the final preservation/secret
audit are required before future publication. No teammate product files, PR #99
instructions, approved facts, profiles, credentials or durable history are changed.

No provider call, reservation price or timeout increase. Research still uses four
attempts and at most $0.900820 reservation; a source failure stops after two paid
attempts. Current credit/ledger allowance is unknown and historical attempts count.
Public-terminal GET latency does not prove Cloudflare's network access or live
model behavior. Inaccessible/PDF-only sources, redirects, slow sites, dates outside
the bounded document prefix, excerpt relevance and model verification can still
fail closed. There is no guarantee that search will cite either tested page.

## Next release and acceptance

Separate publication authorization is required. Fetch main and stop unless it is
still `1f015c035aff3ba409fe72011c2493e3016e2bfd`; preserve any newer teammate work.
Require the separately reviewed new local SHA, clean worktree, main ancestry,
passing audit and both `node dev/prepare-guide-expo.js --check-bundle` variants
(with/without --professor), plus read-only verification-only production inspection.
Only then non-force `git push origin HEAD:main`, followed by exact-SHA Pages success.

After separate deployment/test authorization and current credit/durable review,
the existing guarded deploy-guide-event.ps1 Professor command may activate this
sealed $9/$9/80 bundle. One natural Rutgers Spring 2027 date question is warranted:
require four provider calls, answered payload, evidence-first/retrieved verification
markers, the correct date and actual supporting official HTML citations. Verify
the cited page manually; HTTP 200 alone is not acceptance. No automatic repeat or
large suite. The Gaussian path has fake regression coverage; a new paid Gaussian
test is not necessary just to repeat the previously successful live answer.

Emergency shutdown after authorization uses the unchanged command:
`powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\dev\deploy-guide-event.ps1 -Action Shutdown -Approval 'SHUTDOWN'`.
