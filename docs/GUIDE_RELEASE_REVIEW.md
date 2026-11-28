# AI Guide release preparation — November 28, 2026

**Subsequent authorization update:** 116 eligible real facts are now released
locally, including the Room 116 folding machine. See [the current report](GUIDE_PRODUCTION_RELEASE.md)
and [authorization audit](GUIDE_PUBLICATION_AUTHORIZATION.md). The earlier record
below describes the preceding draft-only stage; empty-release and second-review
requirements are superseded. Deployment and paid testing remain off.

The independent AI path is implemented and locally testable. Public activation,
real paid API testing, content approval and teammate integration remain separate
decisions. Nothing was pushed or deployed. This report supersedes older Guide
stage documents where they describe search as local-only or Wrangler as absent.

## Launch unblock packet

The follow-up selected **20 of the existing 112 facts** for first-release review;
no fact was approved and the other 92 remain unchanged. Use the
[human approval packet](GUIDE_FIRST_RELEASE_APPROVAL.md) and paired
`knowledge/guide-first-release.candidate.v1.json`, the
[one-request Spring 2027 test instructions](GUIDE_ONE_SEARCH_TEST.md),
[account-specific staging setup](GUIDE_STAGING_SETUP.md), and
[minimum shared-file integration proposal](GUIDE_NPC_INTEGRATION_PROPOSAL.md).
These are review/setup artifacts, not authorization or a deployment. The exact
requested search question is now fixed in the existing one-call smoke command.

## Knowledge review bundle

| Corpus | Facts | Release status |
| --- | ---: | --- |
| `knowledge/rutgers-public.draft.v2.json` | 18 | Original wording/IDs preserved; draft |
| `knowledge/professor-projects.draft.v1.json` | 41 | Original bytes, six archive hashes and page/slide references preserved; draft |
| `knowledge/main-dialogue.draft.v1.json` | 41 | Exact selected main-script wording with speaker attribution and immutable node references; draft |
| `knowledge/rutgers-supplement.draft.v1.json` | 12 | Official-source paraphrases, exact sections; draft |
| **Total unique candidates** | **112** | **0 approved real facts** |

The original 59 facts are unchanged. Earlier versions and synthetic test fixtures
are not additional real facts. Every new record has `approval: null`; none is
loaded into the empty production release. The 30 public/tour proposals comprise
28 university-page candidates and two repository-behavior candidates. Source
inspection establishes support, not publication approval.

The new official-source proposals cover ISE laboratories, engineering introduction,
Max Powers' role and Elsayed/Ezzat expertise. The inspected pages are the
[ISE laboratory register](https://ise.rutgers.edu/research-laboratories-and-facilities),
[Engineering undergraduate program](https://soe.rutgers.edu/academics/undergraduate-engineering-program),
[Powers](https://soe.rutgers.edu/staff-directory/max-powers),
[Elsayed](https://ise.rutgers.edu/elsayed-elsayed), and
[Ezzat](https://ise.rutgers.edu/ahmed-aziz-ezzat). Each fact names its page section.
Named departmental laboratories are not new walkable tour environments and are
not equated with the toured printing room or Room 116.

The external intake at `C:\dev\rutgers-ai-intake` was inspected read-only,
including its original extraction, public draft, upload manifest and 17 video
observations. The six actual professor originals are still absent there. No
original document, raw media, contact list or legacy Wi-Fi code was imported.
Historical project dates, limitations, uncertain attribution and absence of
confirmed Room 116 mappings remain in force.

`dev/prepare-guide-release.js` now produces a paired backend snapshot and browser
catalog from genuinely approved records. It never approves records, invents
review metadata or changes source lifecycle state. It rejects synthetic/empty
releases, validates joins, withholds remaining drafts, computes artifact hashes,
and writes only to a new directory under workspace `tmp`. Reviewers must record
real `reviewedBy`, `reference`, `reviewedAt` metadata through the existing intake
workflow; increase record/corpus versions after exact source review.

After an authorized reviewer has prepared a schema-valid approved snapshot:

```powershell
node dev/prepare-guide-release.js tmp/reviewed-guide.json tmp/guide-release-reviewed
```

The resulting `approved.v1.json` and `browser.v1.json` must be reviewed and released
together. Do not substitute fake test approvals. The local server's new
`--profile released` reads `worker/knowledge/approved.v1.json` and fails closed
until real approved facts exist.

## Assistant behavior

`/guide-assist` combines approved local answering with optional public search.
Sufficient local evidence uses the existing retrieval/grounding pipeline and
authoritative citations. Local context remains bounded IDs. Grounded mode is
now the prepared local/staging default: generation followed by an independent
evidence check, with canonical fallback if generation/verification fails. The
underlying runtime's default remains canonical for compatibility. Set
`GUIDE_ANSWER_MODE=canonical` to roll back conversational wording.

Missing public Rutgers/engineering questions can offer search beyond the local
topic database. Calendar, chair, faculty, courses, admissions and current-information
queries use the freshness path, avoiding stale local claims. Every search needs
fresh visitor consent. Conflicts, ambiguity, private information, exhibit mapping
and equipment-operation permissions do not become web-search escape hatches.
Search failures do not trigger retries or invented dates/counts/requirements.

Responses `web_search` is constrained to Rutgers domains, one tool call, low
search context, 500 output tokens and a finite deadline. Answers require a
completed trace and URL citations in that trace. Embedded URLs must also occur in
the trace. Web text never becomes approved knowledge or an AI route. Both local
and web renderers use DOM text and vetted links. Approved local sources and live
information have distinct labels. The browser supports a small set of explicit
web follow-ups by retaining just the prior public question, not transcripts or
web answers; reset clears it. Arbitrary pronoun resolution is not claimed.

The exact existing snapshot, `gpt-5.4-mini-2026-03-17`, is documented as supporting
Responses web search, with a 400,000-token context and $0.75/$4.50 per million
input/output tokens. These were checked against the
[official model page](https://developers.openai.com/api/docs/models/gpt-5.4-mini),
[web-search documentation](https://developers.openai.com/api/docs/guides/tools-web-search)
and [pricing](https://developers.openai.com/api/docs/pricing). Documentation and
fake responses do not establish actual account/model/runtime compatibility or
source accuracy. A real search test is still required and was not authorized.

## Hosting and spending

Wrangler **4.169.0** is pinned in the separate AI-owned `worker/package.json` and
lockfile. Both default and staging configurations build with `deploy --dry-run`.
Neither exposes a route, workers.dev address or preview URL; `GUIDE_ENABLED=0`.
Search is separately off. Backend secrets remain `OPENAI_API_KEY` and a strong
`GUIDE_CLIENT_HASH_SECRET`, never frontend environment variables or files in Git.

Existing exact-origin CORS, HMAC client identifiers, bounded bodies, admission,
provider concurrency/call limits, UTC daily/lifetime accounting and conservative
reservations remain. Search additionally requires the exact reviewed model and
prices at least the checked rates. Each search reserves two full 400k input
contexts (before/after one tool), 600 output tokens and one $0.01 search charge:
**612,700 micro-USD ($0.6127)** at those rates. It never refunds using provider
usage. The prepared staging proposal has **$1/day and $2 lifetime** reservations;
these are disabled configuration values, not approved spending or a cost estimate.
The default production budget stays $0.50/day and $1 lifetime, so it intentionally
cannot admit a search unless a sufficient budget is separately reviewed.

Low search context is not a numeric input-token cap. Reservations deliberately
exceed likely cost. Provider calls explicitly select the standard `default`
service tier so a project's priority setting cannot silently change this price
assumption; see the [Responses reference](https://developers.openai.com/api/reference/resources/responses/methods/create).
Prices, model bounds and billing must be rechecked before
activation; app accounting is not an OpenAI billing guarantee. Edge/WAF controls
and Cloudflare billing limits still need account-specific review. Keep the same
durable namespace/name across releases; never reset spending by deleting it.

## Offline preview and checks

The independent preview runs separately from the 3D tour, with explicit simulation
labels and no provider credentials:

```powershell
node dev/guide-offline-preview-server.js
# In a second PowerShell window (reuse an existing server if already running):
npm.cmd run dev -- --host 127.0.0.1 --port 4179 --strictPort
```

Open `http://127.0.0.1:4179/dev/guide-assistant.html`. Port 4189 is the isolated
offline backend; stop any owned live server before choosing this mode. Do not kill
another person's process to free a port. This demo never trains or publishes facts.

```powershell
$guideTests = @(git ls-files -- 'test/*.test.js' 'tests/*.test.js')
node --test @guideTests
node dev/evaluate-guide-assistant.js
node dev/check-guide-search.js --offline
node dev/check-guide-workerd.js
npm.cmd run build
$env:WRANGLER_SEND_METRICS = 'false'
npm.cmd --prefix worker run check
worker/node_modules/.bin/wrangler.cmd deploy --config worker/wrangler.staging.jsonc --dry-run --outdir tmp/guide-staging-dry-run
git diff --check
```

For a fresh clone, use `npm.cmd ci` at the root and `npm.cmd ci --prefix worker
--ignore-scripts` for the separate Worker tools. Workerd checks inject only
fictional released test data and fake HTTP; they exercise actual SQLite Durable
Object reservations and persistence across runtime restart. Test artifacts stay
in ignored `tmp`, with no credential or raw provider body.

The existing 52-question target plus 12 new cases pass **64/64 publication/routing
checks**, with zero provider calls and 112 drafts withheld. This is not a real-model
accuracy score. Source-based answer evaluation remains pending. Browser-client
harnesses check consent, source links, context, cancellation, deadlines, invalid
responses and release version mismatches. Actual browser rendering/NVDA acceptance
is unverified: the browser-control runtime failed to start, including after reset.
The independent page and transformed JS were served successfully by the existing
loopback Vite server; that does not establish visual/accessibility acceptance.

The complete automated suite passes **909/909**, zero failures, skips or
cancellations. The production build passes with its existing bundle-size warning;
frontend JS remains byte-identical to the starting build, SHA-256
`33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`.
Both Worker dry-runs and the local workerd/SQLite persistence check pass.

## Remaining publication sequence for December 2

1. Obtain factual/permission approval for a useful subset of the 112 proposals;
   prioritize public/tour facts and reviewed P2/P3/printing explanations. Retrieve
   professor originals and confirm mapping before approving historical exhibit
   claims. Build the paired release and review its exact hashes/version.
2. Obtain explicit authorization for a bounded paid search test and backend
   credential use. Existing masked-key instructions are in `GUIDE_RUNTIME.md`.
   The prepared one-call smoke command is below; it enforces one provider attempt,
   the exact model, no retry and a 12-second deadline. Its validated result goes
   to ignored `tmp/guide-search-smoke-live-*.json` for human source checking.
3. Review real answers/citations against source pages for all relevant questions
   in the 64-case target, including calendar dates, faculty counts/definitions,
   admissions, follow-ups, technical explanations and injection attempts. Approve
   further paid evaluation only with its own request/spending allowance.
4. Authorize the separate team integration described in
   `GUIDE_INTEGRATION_REPORT.md`. Reconcile current main in a reviewed stage,
   implement consent/clickable citations in the shared NPC UI, and retest mobile,
   focus, pointer lock, scripted conversations, tracker and D1/D3 preservation.
5. Select the Cloudflare account and exact staging hostname. Review origin/WAF,
   budgets, model/prices, secrets and retention. Obtain explicit staging deployment
   approval before binding a route or publishing. Configure strong backend secrets
   with `wrangler secret put`, through its prompt; never command-line literals.
6. With the approved corpus, deploy staging under the approved account/hostname;
   run real browser/keyboard/NVDA and abuse/failure/budget acceptance. The local
   workerd result does not replace account-level staging acceptance.
7. Obtain explicit push/PR/merge/public-deployment approval. Publish reviewed Worker
   and Pages integration together, set exact release version, then enable the
   backend/browser and separately enable search. Preserve a rollback commit/version.

After step 2 is explicitly approved, in the credential-bearing backend terminal:

```powershell
$env:GUIDE_ENABLE_OPENAI = '1'
$env:GUIDE_ENABLE_WEB_SEARCH = '1'
$env:GUIDE_OPENAI_MODEL = 'gpt-5.4-mini-2026-03-17'
node dev/check-guide-search.js --allow-paid
```

This paid command was **not run**. It searches public information without loading
drafts, reads the key only for that request and cannot approve knowledge. The
server-only search reservation bound for this one call is $0.6127 at the inspected
rates, excluding Cloudflare charges. A real result must still be read and checked.

Rollback: set `GUIDE_ENABLED=0`; turn off search and the browser activation config;
rebuild/redeploy only after approval. For wording-only rollback, select canonical
mode. Restore a reviewed prior Worker/Pages version if needed while preserving
the durable spending ledger. The scripted tour remains available independently.
