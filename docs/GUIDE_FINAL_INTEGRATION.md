# Complete local AI integration review - November 28, 2026

> Superseded interface acceptance, November 29: the manual test exposed that
> `enabled=false` also suppressed NPC chat registration. The fix keeps paid
> requests off while registering chat, adds immediate Ask/Close actions and a
> loopback-only offline preview. See [the exact manual retest](GUIDE_CHAT_ACCEPTANCE.md).
> The latest local commit in the handoff supersedes the prior integration SHA.
> Original verification below is retained with the current state updated.

The combined candidate preserves the AI implementation and the latest team's tour.
It is ready for review on `codex/ai-guide-launch-integration`; this report does not
supply authorization to push, publish, deploy or enable paid AI. The agreed order
remains Cloudflare verification, reviewed direct integration into main without a
pull request, then separately authorized public AI activation.

## Git baseline and recoverable backups

| Item | Verified value |
| --- | --- |
| Latest fetched main / integration base | `4b9ffab0c10e64b024be8e491f98ecc541e9126b` |
| Untouched AI development head | `3ce16c9e4623fd4a62e70c31ff98685fadeae64d` |
| Integration head before this review | `e9a20cd13fc0ee0f1bae6e42b357b98f775ebc25` |
| AI backup ref | `backup/ai-live-20261128-212847` |
| Integration backup ref | `backup/ai-integration-20261128-212847` |
| Working directory | `C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration` |

The verified complete-history bundle is
`C:\dev\rutgers-tour-ai-live\tmp\guide-integration-backups\20261128-212847\complete-ai-branches.bundle`.
It includes both original AI branch heads and both backup refs. The adjacent
`heads-before.txt` and `worktrees-before.txt` record pre-review refs/worktrees.
Keep this ignored backup directory locally; it is not part of the outgoing code.
`git bundle verify <bundle-path>` verifies it without restoring or changing refs.

Only `origin/main` was refreshed. Main has not advanced beyond the existing
integration base, so no new merge, rebase or cherry-pick was needed. Local main,
teammate branches/worktrees and the AI development branch were not changed.
The original review commit contained the audit/browser tools and documentation.
The subsequent chat fix also changes the reviewed hallway registration, optional
dialogue hooks and AI-owned client/adapter, with a dev-only preview and tests; obtain its full reviewed
SHA with `git rev-parse HEAD` and the final handoff. A file cannot contain its own
commit SHA.

## Complete implementation and compatibility audit

The entire `worker/` and `knowledge/` trees match the preserved AI development
branch byte for byte. They retain all 116 approved facts, their source/review
records, the real Room 116 folding-machine information, approved-only retrieval,
conversation context, current-question Rutgers web search, the OpenAI Responses
adapter, citations, Turnstile validation/replay prevention, safe errors, durable
rate limits and spending history. All 112 draft facts remain drafts; synthetic
fixtures remain test data. No fact or reviewer authorization was invented.

A blob comparison protects 62 teammate files against the exact fetched main.
These include every `public/` asset, dialogue JSON, portrait, splat and zone file;
all existing `.github/` workflows; package/lockfiles, Vite config and HTML; and
non-AI runtime modules other than the two explicitly reviewed hooks below.
Controls, mobile navigation, collision, transition policy, Room 116 transforms,
boundaries, exclusions, D1/D3 behavior, NPC placements and Tour Progress are intact.

### Shared hooks and reconciled overlaps

| File | Required compatibility change |
| --- | --- |
| `src/main.js` | Register the `hallway-guide` chat independently of hosted requests, which remain disabled; add the guarded dev-only offline preview. Keep automatic scripted welcome. Preserve main's mobile/door/room navigation and harden only the existing development-only loopback connector. |
| `src/dialogue.js` | Immediate optional Ask/Close chat, provider label, unchecked per-question web-search consent, optional challenge mount, safe rendering and keyboard access to the challenge iframe. Preserve scripted text/completion, cancellation, focus, narration and stale-response checks. |
| `test/dialogue-local.integration.test.js` | Keep main's newer Room 116 P2/P3 and touch cases while retaining the AI-provider registration regression. The earlier copy/apply overlap was reconciled by adding the missing AI case instead of replacing teammate cases. |
| `src/guide-hallway-hosted.js` | New AI-owned adapter uses the existing provider contract, renders validated text/source links and canonical directions, preserves follow-ups and distinguishes live sources from approved tour facts. |
| `src/guide-hosted-config.js` | Public endpoint and site key are configured; `chatEnabled: true` opens the interface while `enabled: false` still blocks hosted requests. No URL flag or visitor input can activate production AI. |
| `test/guide-hallway-local.test.js`, `test/guide-knowledge-release.test.js` | Retain original AI coverage while asserting hosted-provider precedence and the configured public endpoint/site key with activation still false. |

The original latest-main compatibility resolutions preceded the manual retest. The initial review found no further runtime overlap. The subsequent manual
acceptance found a missing UI registration, now fixed in the two shared hooks
without changing any scripted text, geometry or navigation. No feature was removed to make the
integration pass. Main's scripts still run when the AI is disabled.

The full changed-file inventory is at the end of this report. It includes the
complete pre-existing AI implementation, rather than only this review's auditing
and browser tools and documentation refreshes. Historical phase documents
remain evidence of what happened at that time; current state is recorded here.

## Cloudflare and publication state

The user independently passed real browser connectivity from
`https://jl42r.github.io/rutgers-tour/` to
`https://rutgers-core-guide.hhe7.workers.dev/guide-assist`: readable HTTP 503 with
`error.code=guide_disabled`. This proves the disabled public route's browser CORS
path; it does not prove a real Turnstile-protected paid NPC exchange.

Read-only production inspection during this review confirmed:

- Account `e098ee5f6ce13cd7dc6ad6630c286a82`, subdomain `hhe7` and Worker `rutgers-core-guide`.
- Current/latest version `e1127eff-aba0-4428-8cb5-17883a0c4176`, deployed at 100%.
- Production routing on; preview URLs off; `GUIDE_ENABLED=0` and `GUIDE_ENABLE_WEB_SEARCH=0`.
- All 116 approved fact IDs/texts match the local release; all three required secret names exist. Secret values were not read.
- Original production namespace `160d2698e5404b4fbefc0c125ed5295f` retained.
- Existing caps retained: $1/day, $2 lifetime and 20 provider attempts. These are application provider caps, not a guarantee covering all Cloudflare/account charges.

Staging stays a separate Worker, `rutgers-core-guide-staging`, with namespace
`729cba6777304894bc65bb6b73f26db0`, paid/search off and previews off. Its existing
hostname-based Access application/personal Allow policy are not changed. No
Worker upload, deployment, secret write, namespace migration/reset or ledger edit
was performed in this review. No paid provider request ran.

The committed production `worker/wrangler.jsonc` intentionally remains the
route-off/paid-off rollback profile. The ignored generated
`worker/tmp/guide-production-route.jsonc` represents route-on/paid-off. Do not
redeploy either merely to integrate GitHub: GitHub Pages does not deploy Workers.
The hosted-request switch remains false. Chat availability is separate and true,
so the NPC form opens and explains the intentional paid-off state. The local offline
preview is development-only; see GUIDE_CHAT_ACCEPTANCE.md.

**A push to main automatically publishes the static site.** The unchanged
`.github/workflows/deploy.yml` runs `npm ci`, the Room 116 `npm test` subset and the
production build, then deploys GitHub Pages. It does not run the full AI suite or
upload a Worker. Therefore future explicit authorization to push this candidate
must also cover the resulting static website publication. No PR is planned.

## Tests and concrete evidence

| Check | Result |
| --- | --- |
| Full combined `test/` + `tests/` Node suite | 1,063 passed; zero failures/skips after the chat fix |
| Full untouched AI development suite | 1,027 passed; zero failures/skips |
| Production Vite builds in both workspaces | Passed; existing large-bundle warning remains |
| Approved release evaluation, mocked provider | 52/52 passed |
| Draft/publication negative evaluation | 64/64 passed; 112 drafts withheld; zero provider calls |
| Public rollback, staging and public route-only Wrangler dry-runs | Passed; both paid flags 0 and previews off |
| Native workerd `--second` | Search schema/citations, native redirect handling, upstream 401, preserved prior allowance and nonrefundable cap across restart passed; local fake transport |
| Native workerd `--released` | Real approved folding exhibit, simulated search, budget exhaustion and SQLite persistence across restart passed; local fake transport |
| Actual Chrome disabled CORS mode | Readable `guide_disabled` for missing/invalid/repeated proof; zero provider/Siteverify calls |
| Actual Chrome enabled-mock dialogue mode | Preflight/POST and browser CORS denial, keyboard-reachable widget, safe deduplicated citation, folding-machine answer and follow-up passed |
| Actual Chrome combined-tour mode | Real main initializes, all three compressed PLY zones load through Spark, welcome/room chooser works, all 12 NPCs and all 176 scripted nodes render unchanged; injected AI test then passes |
| Source/history/path audit | 62 protected files match main; AI-owned preservation checks pass; 116 facts; no forbidden paths or unmatched high-confidence credential patterns |

Browser transport is fully intercepted at a simulated `https://jl42r.github.io`
origin. Every model and Siteverify response is local fake data. No Access cookie,
service token, private key or real provider key is used. These checks complement
the user's real public connectivity result; they do not repeat the paid search.
The calendar mock is visibly labelled as a mock and cites only its provided
Scheduling URL. Earlier successful real hosted search is preserved as user
acceptance evidence; no alternative attribution is fabricated.

The combined mode runs actual tour code in a test-only in-memory bundle. Its
inspection hook is never written to `src/main.js` or the published Vite bundle.
It checks initialized SplatMesh instances, WebGL draw calls and positive active
splats after asynchronous sorting under software rendering. The captured hallway
and cited AI overlay render together. This is not approval of 3D visual quality: software rendering,
async splat sorting and programmatic zone switches do not establish hardware FPS,
visual alignment or walking through real doors. It does not replace mobile-device,
pointer-lock, NVDA or visual walkthrough acceptance. Geometry and controls also
have their existing deterministic Node regression coverage.

Safe local evidence is under ignored integration `tmp/`: `integration-full-tests.log`,
`guide-production-evaluation.json`, timestamped `guide-integration-audit-*.json`
and `public-browser-*/{report.json,combined-tour.png,calendar.png}` as applicable.
Root `tmp/ai-full-tests-integration-review.log` records the independent AI suite.
Do not add these browser profiles, screenshots, local ledgers or backups to Git.

### Repeat offline verification

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideTests = @(rg --files test tests -g '*.test.js')
node --test @guideTests
if ($LASTEXITCODE -ne 0) { throw 'Full suite failed' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
node dev/evaluate-guide-production.js
if ($LASTEXITCODE -ne 0) { throw 'Release evaluation failed' }
node dev/evaluate-guide-assistant.js
if ($LASTEXITCODE -ne 0) { throw 'Draft gate failed' }
node dev/check-guide-native-workerd.js --second
if ($LASTEXITCODE -ne 0) { throw 'Native runtime check failed' }
node dev/check-guide-workerd.js --released
if ($LASTEXITCODE -ne 0) { throw 'Persistence check failed' }
node dev/check-guide-public-browser.js --disabled
if ($LASTEXITCODE -ne 0) { throw 'Disabled browser check failed' }
node dev/check-guide-public-browser.js
if ($LASTEXITCODE -ne 0) { throw 'Mocked browser check failed' }
node dev/check-guide-public-browser.js --offline
if ($LASTEXITCODE -ne 0) { throw 'Offline desktop check failed' }
node dev/check-guide-public-browser.js --offline-touch
if ($LASTEXITCODE -ne 0) { throw 'Offline touch check failed' }
node dev/check-guide-public-browser.js --tour
if ($LASTEXITCODE -ne 0) { throw 'Combined browser check failed' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'Integration audit failed' }
```

These commands require the already installed root/Worker dependencies and Chrome
for browser checks. Full checks are intentionally explicit because `npm test` and
existing CI cover only the Room 116 subset. Wrangler dry-runs can be repeated with
`worker/node_modules/.bin/wrangler.cmd deploy --dry-run --config <reviewed-config>`;
never omit `--dry-run` during this verification phase.

## Secret and artifact review

The new read-only auditor checks protected main blobs, AI-owned trees, forbidden
paths, ignore behavior, outgoing commit history and current candidate text. It
scans `.jsonc` configs as well as source/docs/scripts for long OpenAI-key markers,
private-key headers, JWTs and literal bearer credentials, returning only path,
category, revision and line metadata. One existing test-only bearer placeholder is
exempted only by its exact file, category and SHA-256 digest; no whole test file is
ignored. Three regression tests cover metadata-only output, the narrow exception
and forbidden-path handling. Raw captures, `.env*`, `.dev.vars*`, `.wrangler`,
`tmp/`, browser cookies/profiles, `.har`, private-key files and bundles are excluded.
Shipped `public/splats/*.compressed.ply` files remain allowed and unchanged.

Pattern scanning is not proof against every credential encoding. The outgoing
file inventory and targeted review of runtime/configuration changes provide
additional evidence. No actual secret or cookie value was requested, displayed,
committed or copied into the frontend. Only the public Turnstile site key ships.

## Remaining acceptance and release risks

1. Review this combined candidate and authorize a specific full commit SHA before
   any direct main push. If main advances, stop and review its new diff in this
   isolated branch; do not force-push or overwrite teammate changes.
2. Complete a human desktop/touch walkthrough of the combined site, including
   navigation, scripted NPCs, progress, portraits and dialogue focus. The headless
   script uses actual `switchZone` but does not physically navigate D1/D3.
3. Accessibility issue [#33](https://github.com/JL42R/rutgers-tour/issues/33) remains
   open in the read-only GitHub issue check. Actual NVDA/Chrome acceptance is still
   required; a DOM/focus check does not establish screen-reader announcements.
4. After reviewed website integration, separately authorize public AI activation
   and a tightly limited real Turnstile/NPC test on the real Pages hostname. Check
   live cited search and follow-up UX, then restore paid-off unless sustained
   public operation is explicitly approved. Do not reinstall secrets/reset budgets.
5. Existing large JavaScript bundle and over-target splat assets remain unchanged.
   No visual-quality, asset-size or performance tradeoff was made for integration.
6. Existing main CI runs a subset of tests. The full local suite must remain a
   mandatory pre-push step until a separately reviewed CI change is approved.

No code conflict requiring removal of AI or teammate functionality remains.
Public activation and the manual acceptance items above remain explicit gates.

## Future direct push - prepare only, after explicit authorization

This is a normal fast-forward push from the reviewed integration commit directly
to remote main. It does not check out, reset or modify local main. It creates no
PR and uses no force option. **Do not execute this block before authorization for
both the direct push and its automatic static website publication.** Replace the
placeholder with the exact full SHA in the final reviewed handoff.

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
$guideReviewedCommit = '<FULL_REVIEWED_COMMIT_SHA>'
$guideExpectedMain = '4b9ffab0c10e64b024be8e491f98ecc541e9126b'
if ($guideReviewedCommit -notmatch '^[a-f0-9]{40}$') { throw 'Paste reviewed full SHA' }
if ((git branch --show-current) -ne 'codex/ai-guide-launch-integration') { throw 'Wrong branch' }
if ((git rev-parse HEAD) -ne $guideReviewedCommit) { throw 'HEAD differs from reviewed commit' }
if (git status --porcelain) { throw 'Worktree/index is not clean' }
$guideRemote = git remote get-url origin
if ($guideRemote -notin @('https://github.com/JL42R/rutgers-tour.git', 'https://github.com/JL42R/rutgers-tour', 'git@github.com:JL42R/rutgers-tour.git')) { throw 'Unexpected origin; review without printing credentials' }
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
if ($LASTEXITCODE -ne 0) { throw 'Fetch failed' }
if ((git rev-parse origin/main) -ne $guideExpectedMain) { throw 'Main advanced; stop and review compatibility' }
git merge-base --is-ancestor origin/main $guideReviewedCommit
if ($LASTEXITCODE -ne 0) { throw 'Not a fast-forward candidate' }
node dev/audit-guide-integration.js
if ($LASTEXITCODE -ne 0) { throw 'Integration audit failed' }
$guideTests = @(rg --files test tests -g '*.test.js')
node --test @guideTests
if ($LASTEXITCODE -ne 0) { throw 'Full suite failed' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
node --input-type=module -e "import {HOSTED_GUIDE_CONFIG as c} from './src/guide-hosted-config.js'; if(c.enabled!==false||c.chatEnabled!==true) process.exit(1);"
if ($LASTEXITCODE -ne 0) { throw 'Chat must be available and hosted requests disabled' }
node dev/check-guide-cloudflare-production.js --inspect-route
if ($LASTEXITCODE -ne 0) { throw 'Production paid-off inspection failed' }
if (git status --porcelain) { throw 'Review changed files before publishing' }
# ONLY after the explicit push/publication authorization described above:
git push origin "${guideReviewedCommit}:refs/heads/main"
if ($LASTEXITCODE -ne 0) { throw 'Push rejected or failed; never retry with force' }
```

A competing main advancement after the fetch is protected by Git's normal
non-fast-forward rejection. If remote branch protection disallows direct pushes,
stop and report it; do not bypass protection or create a PR contrary to the user's
request. Following an authorized push, observe the existing Pages workflow and
repeat the disabled live-site/browser acceptance. This block never deploys a
Worker or enables AI.

Before any push, backups provide local recovery without changing teammate refs.
After an authorized public push, any website rollback must be a separately
reviewed forward revert; do not reset/force-push main. Preserve the production and
staging namespaces and spending histories during all later Worker operations.

## Full candidate changed-file inventory

Status is relative to fetched main `4b9ffab0`. Unchanged teammate assets are not
listed. The categories below describe each file's review responsibility.

| Status | File | Responsibility |
| --- | --- | --- |
| A | `.gitattributes` | Repository ignore/line-ending policy or changelog |
| M | `.gitignore` | Repository ignore/line-ending policy or changelog |
| M | `CHANGELOG.md` | Repository ignore/line-ending policy or changelog |
| M | `DESIGN.md` | Repository ignore/line-ending policy or changelog |
| A | `dev/audit-guide-integration.js` | Local development, release preparation or verification tooling |
| A | `dev/build-guide-production-release.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-cloudflare-production.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-cloudflare-search.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-cloudflare-staging.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-native-workerd.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-public-browser.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-search.js` | Local development, release preparation or verification tooling |
| A | `dev/check-guide-workerd.js` | Local development, release preparation or verification tooling |
| A | `dev/evaluate-guide-assistant.js` | Local development, release preparation or verification tooling |
| A | `dev/evaluate-guide-production.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-assistant.html` | Local development, release preparation or verification tooling |
| A | `dev/guide-cloudflare-admin.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-cloudflare-private-input.ps1` | Local development, release preparation or verification tooling |
| A | `dev/guide-cloudflare-test-client.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-hosted-diagnostics.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-integration-audit-rules.js` | Local development, release preparation or verification tooling |
| M | `dev/guide-local-server.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-offline-preview-server.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-production-private-input.ps1` | Local development, release preparation or verification tooling |
| A | `dev/guide-production-route.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-production-secrets.js` | Local development, release preparation or verification tooling |
| A | `dev/guide-search.html` | Local development, release preparation or verification tooling |
| A | `dev/prepare-guide-cloudflare-test.js` | Local development, release preparation or verification tooling |
| A | `dev/prepare-guide-release.js` | Local development, release preparation or verification tooling |
| A | `dev/prepare-main-guide-review.js` | Local development, release preparation or verification tooling |
| A | `docs/GUIDE_CHAT_ACCEPTANCE.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_CLOUDFLARE_FAILURE_2026-11-28.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_CLOUDFLARE_ONE_SEARCH.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_CLOUDFLARE_SECOND_SEARCH.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_FINAL_INTEGRATION.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_FIRST_RELEASE_APPROVAL.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_HOSTING_PREPARATION.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_INTEGRATION_REPORT.md` | Review evidence, procedures and acceptance gates |
| M | `docs/GUIDE_LOCAL_BROWSER.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_NEXT_STAGE.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_NPC_INTEGRATION_PROPOSAL.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_ONE_SEARCH_TEST.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_PRODUCTION_RELEASE.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_PROVIDER_DIAGNOSTICS.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_PUBLIC_BROWSER_RELEASE.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_PUBLIC_ROUTE_REVIEW.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_PUBLICATION_AUTHORIZATION.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_RELEASE_REVIEW.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_RUNTIME.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_RUTGERS_PUBLIC_DRAFT.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_STAGE_REPORT.md` | Review evidence, procedures and acceptance gates |
| A | `docs/GUIDE_STAGING_SETUP.md` | Review evidence, procedures and acceptance gates |
| M | `docs/PLAN.md` | Review evidence, procedures and acceptance gates |
| A | `knowledge/guide-assistant-evaluation.review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-first-release.candidate.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-main-integration.review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-production-release.manifest.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-publication-audit.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-rutgers-evaluation.review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-script-coverage.review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-source-grounding.review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/guide-source-review.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/main-dialogue.draft.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/professor-projects.draft.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/rutgers-public.draft.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/rutgers-public.draft.v2.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| A | `knowledge/rutgers-supplement.draft.v1.json` | Knowledge source/draft/review/evaluation data; publication status preserved |
| M | `src/dialogue.js` | Minimal shared dialogue/hallway compatibility hook |
| A | `src/guide-browser-release.json` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-hallway-hosted.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| M | `src/guide-hallway-local.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-hallway-offline.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-hosted-client.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-hosted-config.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| M | `src/guide-local-api.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-turnstile.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| A | `src/guide-web-result.js` | AI-owned client, contracts, conversation, rendering, preview or release data |
| M | `src/main.js` | Minimal shared dialogue/hallway compatibility hook |
| A | `test-support/guide-assistant-fixtures.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test-support/guide-production-fixtures.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| M | `test/dialogue-local.integration.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-assistant.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-cloudflare-acceptance.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-grounded-answer.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| M | `test/guide-hallway-local.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-hallway-offline.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-hosted-client.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-hosted-failure-diagnostics.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-integration-audit.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-knowledge-release.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-launch-readiness.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-live-browser.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| M | `test/guide-local-server.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-production-release.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-production-route.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-production-secrets.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-production.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-provider-diagnostics.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-public-access.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-real-knowledge.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-runtime.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-search-budget.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-second-cloudflare-search.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `test/guide-web-search.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| M | `test/openai-guide-model.test.js` | AI, UI compatibility or safety regression coverage and test fixtures |
| A | `worker/knowledge/approved.profile.v1.json` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/knowledge/approved.v1.json` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/package-lock.json` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/package.json` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/grounded-guide-answer.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-assistant.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-budget.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| M | `worker/src/guide-handler.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-provider-diagnostics.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-public-access.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-release.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-runtime.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-search-profile.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-staging-test.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/guide-web-search.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/http-bounds.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| M | `worker/src/openai-guide-model.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/openai-response-client.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/production-guide.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/src/public-guide.js` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/wrangler.jsonc` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |
| A | `worker/wrangler.staging.jsonc` | Worker runtime, model/abuse controls, release data or isolated deployment configuration |

Total: **127 changed paths**. Rerun the auditor after the final local commit to bind the evidence to its exact SHA.
