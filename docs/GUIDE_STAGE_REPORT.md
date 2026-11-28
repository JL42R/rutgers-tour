# AI Guide development stage report — November 24, 2026

Branch: `codex/ai-live-development`. Starting commit:
`77dfe025485a476c6bfa675e9a33985e1819cb19`. Main inspected: `d08a502`, fetched
without merging. Existing commits and external intake originals are preserved.
No push, merge, deployment, credentials or paid API calls were performed.

Local stages:

1. `32dfda9` — source-grounded draft corpus and publication-gate evaluations.
2. `6c29523` — opt-in conversational answers, grounding verification and fallback.
3. `ef6af5f` — opt-in search transport and disabled durable hosting preparation.
4. Development search preview packaging — run `git log -1 --oneline`.

## Implemented behavior

Canonical answers remain the default. Server-only grounded mode can paraphrase
selected approved evidence, then requires a separate semantic verification call.
Rejected/invalid/unavailable wording falls back to canonical facts. Explicit
explanation follow-ups reuse validated topic IDs; presentation filler is removed
from retrieval. Topic changes remain fresh queries. Retrieval remains lexical and
arbitrary pronouns/unsupported technical details are not guessed. Directions and
citations retain server authority. A second model can still make factual mistakes;
human semantic acceptance is pending.

Separate local search requires a server switch and per-question visitor consent.
It uses one Responses web-search call over official Rutgers domains, with low
context and bounded output/time/attempts. Validated links must appear in the
returned search trace. A standalone development page renders clickable citations
as safe text/DOM. Live information is not locally approved knowledge and cannot
write to the corpus. Search is absent from the production Worker.

The disabled Cloudflare Worker has exact-origin CORS, backend-only secrets, a
strict release-manifest gate and one shared transactional Durable Object for
anonymous ingress, provider concurrency/call limits, and conservative daily and
lifetime monetary reservations. Its release manifest is empty, flags are off and
there is no public route. The existing frontend still has no hosted connector.

## Knowledge and evaluations

| Material | Prepared | Publication status |
| --- | --- | --- |
| Official public/tour candidates | 18 facts, including the original eight | All draft, null approval, unloaded |
| Professor archive candidates | Original 41 facts, six projects/six document references | Preserved exactly; all draft, unloaded |
| Public source support | Eight official-page evidence records, 16 university-backed facts; two further facts describe repository behavior | Source inspection, not content approval |
| Main dialogue inventory | 15 files, every text-node ID/hash/opening, seven files differ from worktree | Discovery/review only, no approved fact IDs |
| Video intake | 17 observations acknowledged | Not imported as knowledge; mappings remain tentative |
| Real-source evaluation target | 52 questions | Publication gate/source checks automated; human/live-model accuracy review pending |

Original professor documents are not in the provided intake folder. This stage
preserves their existing extraction/references but cannot independently verify the
original slides, reports, permissions or clinical/performance claims. Nothing
establishes that a historical project is currently displayed in Room 116.

## Validation

- Complete tracked suite plus new search/production tests: **841 passed**, zero
  failed/skipped/cancelled. This includes the Room 116 regression files.
- Vite production build passes with the existing large-bundle warning.
- A temporary local Vite server serves the separate consent preview and compiles
  its inline module successfully. No provider call or rendered-browser acceptance
  is implied by this asset/compilation check.
- Browser-platform esbuild Worker bundle passes. Wrangler is not installed, so no
  workerd, Cloudflare storage/runtime acceptance or staging deployment is claimed.
- Frontend JS SHA-256 remains
  `33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`.
- Drafts, backend/search files and credential configuration markers are excluded
  from the public artifact. Existing scripted `*-guide.json` files remain expected.
- Zone configuration, splats, calibrated geometry, collision, controls, navigation,
  NPC/dialogue implementation and scripted dialogue files match the starting commit.

PowerShell reproduction after this commit:

```powershell
$guideTests = @(git ls-files -- 'test/*.test.js' 'tests/*.test.js')
node --test @guideTests
npm.cmd run build
node_modules\.bin\esbuild.cmd worker/src/production-guide.js --bundle --format=esm --platform=browser --outfile=tmp/guide-worker.bundle.js
git diff --check
git log -4 --oneline
```

## Changed files

Project records and safeguards:
`.gitattributes`, `.gitignore`, `CHANGELOG.md`, `DESIGN.md`, `docs/PLAN.md`,
`docs/GUIDE_NEXT_STAGE.md`, `docs/GUIDE_HOSTING_PREPARATION.md`,
`docs/GUIDE_STAGE_REPORT.md`.

Knowledge/review artifacts:
`knowledge/professor-projects.draft.v1.json`,
`knowledge/rutgers-public.draft.v2.json`,
`knowledge/guide-source-review.v1.json`,
`knowledge/guide-source-grounding.review.v1.json`,
`knowledge/guide-script-coverage.review.v1.json`,
`knowledge/guide-rutgers-evaluation.review.v1.json`.

Runtime/development/search:
`dev/guide-local-server.js`, `dev/guide-search.html`, `src/guide-web-result.js`,
`worker/src/guide-handler.js`, `worker/src/guide-runtime.js`,
`worker/src/openai-guide-model.js`, `worker/src/openai-response-client.js`,
`worker/src/grounded-guide-answer.js`, `worker/src/http-bounds.js`,
`worker/src/guide-web-search.js`.

Hosting preparation:
`worker/knowledge/approved.v1.json`, `worker/src/guide-budget.js`,
`worker/src/production-guide.js`, `worker/wrangler.jsonc`.

Tests:
`test/guide-real-knowledge.test.js`, `test/guide-grounded-answer.test.js`,
`test/guide-web-search.test.js`, `test/guide-production.test.js`.

## Real testing and release blockers

The local runtime, opt-in grounding mode and separate search preview are ready for
a separately authorized real OpenAI smoke test after selecting a compatible model
and supplying a backend credential. The current local profile is still fictional.
Real Rutgers local answers require actual content approval and a reviewed server
profile; no switch makes drafts answerable.

Before public release: approve a small corpus with real reviewer metadata, verify
archive permissions/mappings where needed, select/review model pricing, run the
52-case source-based real-model evaluation, add the hosted browser connector and
approved source catalog, reconcile current main, test Wrangler/Cloudflare staging,
configure the exact hostname/secrets/edge controls, and complete browser/keyboard/
accessibility acceptance. Deployment still requires explicit permission.

The highest-impact next implementation is the reviewed real-knowledge server
profile plus hosted hallway connector/source catalog, followed by end-to-end
evaluation. See GUIDE_NEXT_STAGE.md for local flags and
GUIDE_HOSTING_PREPARATION.md for limits, configuration, release steps and rollback.
