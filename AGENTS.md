# PROJECT CONTEXT — Rutgers CORE Virtual Tour (paste this at the start of every AI session)

You are helping a 4-person senior design team (no prior 3D/web experience) build a web-based Gaussian-splat virtual tour of the CORE building first floor at Rutgers. Deadline and schedule live in `docs/PLAN.md` — do not hardcode dates here. All architecture decisions are ALREADY MADE and documented in `DESIGN.md` — do not re-litigate them; if you believe one is wrong, say so explicitly and wait for approval before deviating.

## Where to look
- `docs/PLAN.md` — schedule and gates
- `DESIGN.md` — architecture and technical decisions
- `CHANGELOG.md` — what changed and when (read the newest entry before touching anything)
- `docs/ONBOARDING.md` — teammate setup (Node + Vite only)
- `docs/SETUP_TRAINING.md` — WSL2/CUDA/Nerfstudio setup, Johnny's laptop only. Holds the venv patches (`weights_only=False` in `eval_utils.py`, `MAX_JOBS=2`, `.wslconfig`) that are NOT version-controlled and must be reapplied if the venv is rebuilt
- `.claude/skills/capture-protocol/SKILL.md` and `.claude/skills/training-pipeline/SKILL.md` — pipeline procedures
- GitHub Issues — current task state

## Confirmed current scope (2026-10-30; AI direction added 2026-11-02; AI and NPC state re-verified 2026-12-01 against main `c65e8c1`)

- Exactly three active environments: `hallway`, `printing-room`, `project-studio` (Room 116).
- Machine Shop and Computer Lab are excluded from this team's deliverable. Do not plan, capture, train or implement additional environments. Preserve their historical research for future cohorts.
- **AI interaction is a required deliverable (faculty direction, 2026-11-02).** Since PR #94 (2026-11-30) one AI, the **CORE Guide**, is available from every NPC stop: the dialogue shows it as "CORE Guide (AI)" with "Current stop: <NPC> · <room>" (`registerTourQuestionProvider` in `src/dialogue.js`). It **supplements** the scripted NPCs and never speaks as them: the five printing-room guides, the hallway welcome (Dr. Randy Reagan, PR #95) and the six Room 116 project guides keep their scripted dialogue. Hamza and Vishan lead this work (#47).
- NPCs represent real Rutgers people (faculty, staff and the team). Never invent dialogue, facts or portraits for a real person; new content goes through `docs/GUIDE_KNOWLEDGE_INTAKE.md` and content approval (#20).
- Open work: Room 116 P1, P4, P5 and P6 content (#56), real-model acceptance of the AI guide, then quality/performance on the three environments. Current task state is in GitHub Issues.
- Room 116 navigation/alignment/boundaries/exclusions/sign/arrival are approved and published. **Never alter approved Room 116 transforms, geometry or D3 behavior without explicit authorization.** Future NPC work must preserve D1/D3, the hallway welcome, existing printing-room conversations and Tour Progress.

## Locked decisions (do not change without explicit approval)
- Training: Nerfstudio `splatfacto` (gsplat backend) on a laptop RTX 5060 (8 GB VRAM, 16 GB RAM), in WSL2 Ubuntu 24.04. COLMAP via `ns-process-data` (currently CPU-only).
- Scene is split into exactly **three active zones**, trained and shipped separately. **Star topology: the hallway is the hub.** Every transition is hallway↔room, never room↔room, so the hallway is the shared reference frame every other zone aligns against. Convention: 1 unit = 1 meter, floor at y=0.
- COLMAP/splatfacto output is in an arbitrary coordinate space. Correction is NOT baked into the splat file — `rotation` (Euler degrees), `scale` (uniform), and `origin` are per-zone fields in `public/zones.json`, applied at load time by `src/zones.js` as scale, XYZ Euler rotation, then origin. Editing JSON and reloading is the iteration loop.
- Cleanup in SuperSplat. Delivery format is **Compressed PLY**, confirmed loading in Spark 2.1.0 and committed to the repo. Size target is < 50 MB per zone; the shipped printing room is 62 MB, so the target is not met yet and SH band selection is the lever. See "Known blockers" — `.spz` remains unloadable.
- Web: Vite + Three.js + Spark (`@sparkjsdev/spark` ^2.1.0). `SplatMesh` is a `THREE.Object3D`; NPCs/colliders live in the same scene graph.
- Navigation: first-person, WASD + Pointer Lock mouse-look, eye height 1.65 m. Hallway/printing-room collision uses hand-authored AABBs in `zones.json`. Room 116 has its separately approved oriented walking-boundary/exclusion solver in `src/room116-boundary.js` and `src/room116-exclusions.js`. Collision is NEVER against splat geometry.
- NPCs: 2D portrait + DOM dialogue overlay (visual-novel style), proximity-triggered via markers placed at coordinates in `zones.json`. Dialogue = JSON node graphs in `public/dialogue/`. NO 3D characters.
- Hosting: the tour itself is static files on GitHub Pages, built and deployed by `.github/workflows/deploy.yml` on every push to `main`; Cloudflare Pages remains a fallback. The **only** server-side component is the AI guide's Cloudflare Worker (`worker/`, name `rutgers-core-guide`), which holds the OpenAI API key as a secret so it never ships in browser code. The browser endpoint and switches are in `src/guide-hosted-config.js`. CI does **not** deploy the Worker; it is deployed separately, so a push to `main` can update the browser side without updating the Worker.
- Scripted dialogue is frontend JSON. AI guide (verified 2026-12-01, main `c65e8c1`):
  - Approved knowledge is `worker/knowledge/approved.v1.json` (classification `production`, version `core-production-2026-11-28-v1`): 116 facts, 29 sources, 33 topics. `knowledge/` holds drafts, reviews and evaluation records, not live knowledge.
  - Flow: a planner selects supported approved facts → if they don't cover the question, automatic research restricted to `rutgers.edu` or the reviewed `TECHNICAL_SOURCE_DOMAINS` list in `src/guide-research-policy.js` → the answer is drafted only from approved facts or fetched excerpts → an independent verification call checks it → it is shown with sources, or the Guide says it has no verified answer. Visitors see `GUIDE_RESEARCH_DISCLOSURE` (`src/guide-research-authorization.js`) before asking.
  - Models are pinned in `worker/src/guide-deployment-policy.js`: `gpt-5.4-2026-03-05` for planning, drafting and verification; `gpt-5.4-mini-2026-03-17` for web search. OpenAI calls are sent with `store: false`.
  - Abuse and cost controls: a Turnstile challenge on every public question; one `GuideBudget` Durable Object ledger that reserves the worst-case cost of each call. Live caps come from the deployed profile in `guide-deployment-policy.js` (professor `core-professor-2026-v1`: $9 / 80 provider attempts; expo `core-expo-2026-v1`: $90 / 600), not from the tracked `wrangler.jsonc` defaults (`GUIDE_ENABLED` "0").
  - **No answer is saved or reused.** There is no answer cache; research results are never written back into knowledge. Adding a saved-answer cache would change the rule under Current limitations below and needs explicit team approval first.
  - The development-only previews (`?guideOffline=1`, or `?guideMock=1&guideBackend=local` with `npm run dev`; see `docs/GUIDE_LOCAL_BROWSER.md`) are excluded from the production build.

## Repo layout
src/{main,zones,controls,collision,npc,dialogue,interaction-tracker,room-navigation,npc-guidance,tour-completion,tour-feedback,touch-navigation}.js · src/room116-*.js · src/equipment-*.js · src/guide-*.js (AI guide, browser side) · worker/src/ (Cloudflare Worker: handler, planner, research, verification, budget) · worker/knowledge/ (approved live knowledge) · dev/guide-local-server.js (localhost bridge) · knowledge/ (drafts, reviews, evaluation fixtures) · public/{splats,dialogue,portraits,zones.json} · test/ and tests/
(Printing room has five NPC placements; the hallway has one guide (`hallway-guide`, Dr. Randy Reagan); Room 116 has six project guides P1–P6. Portraits are in `public/portraits/` and `public/portraits/room116/`; every portrait and dialogue file referenced in `zones.json` exists as of 2026-12-01.)

## Current limitations (verified 2026-12-01 against main `c65e8c1` unless dated otherwise)

- Room 116: P2 (Max Powers) and P3 (Dr. Elsayed) have real dialogue. P1, P4, P5 and P6 are still one-node "coming soon" placeholders (#56) and are excluded from completion tracking (PR #96). Do not invent their projects; the approved catalog deliberately has no facts for them.
- Printing-room permanent equipment collision boxes are unfinished (#66, verified 2026-11-02); PR #65 shipped mapping/debug/draft tools, not measured production boxes. Preserve its five wall AABBs.
- Tests: `npm test` runs the 55 Room 116 tests (`tests/room116-boundary`, `-exclusions`, `-entry`); CI runs it plus the build on every pull request and push to `main` (#68). Then run `npm.cmd run build`. The full tracked suite (`node --test` over `git ls-files -- 'test/*.test.js' 'tests/*.test.js'`) has 1,264 tests. Off Windows, 3 PowerShell release-script tests are skipped. On a fresh clone, `test/guide-hosted-failure-diagnostics.test.js` fails until the gitignored `tmp/` folder exists — run `mkdir tmp` first. Hash-bound knowledge and fixture files are pinned in `.gitattributes`; don't change their line endings.
- AI guide: per `CHANGELOG.md` (2026-12-01), real-model acceptance of the latest research flow is still pending; actual latency and cost per question have not been measured. Never let model output, research results, visitor text or story drafts become approved knowledge; new facts go through `docs/GUIDE_KNOWLEDGE_INTAKE.md` and content approval (#20).
- NVDA/Chrome dialogue announcements failed in the recorded actual screen-reader test (#33); visible keyboard passes and narration do not resolve that failure.
- Quality, lower-SH visual comparisons and current three-zone load/FPS measurements remain planned (#8/#23/#24/#25/#34). Do not trade image quality for the size target without side-by-side testing and user approval.

## Known blockers (verified — do not "fix" by guessing)
- **`.spz` from SuperSplat does not load in Spark — do not retry it.** Root cause confirmed 2026-09-11 by inspecting the file header: SuperSplat (v3.0.0-alpha) exports SPZ **v4** (`NGSP` magic, ZSTD streams). Spark's WASM decoder only reads gzip-wrapped SPZ v1–v3 and fails with `Worker error: Invalid gzip header`. The original investigation recorded upstream `sparkjsdev/spark` PR #332 as unmerged in Aug 2026; that is historical evidence, not a current upstream release audit. The installed project decoder remains the tested baseline; do not change dependencies or retry SPZ by assumption. **Resolved in practice by Compressed PLY**, which Spark 2.1.0 loads; `.spz` itself is still dead. Issue #8.
- **Zone files are over the size target.** All three shipped assets are SH3: hallway 19,617,110 bytes, printing room 62,132,080, Room 116 68,849,656. The latter two exceed the target. The shipped `printing-room-updated.compressed.ply` is 62,132,080 bytes against a < 50 MB target. The file is band-3 spherical harmonics: 1,013,854 splats × (16 + 45 bytes) ≈ 61.85 MB plus chunk metadata, so **SH is 74% of the file**. Projected: band 1 ≈ 26 MB, band 0 ≈ 16.5 MB. Decision pending — test band 1 and band 0 side by side and compare visual cost before setting a project standard. SH Bands is SuperSplat's export setting, default 3. Issue #8.
- **Raw `.ply` and raw capture video never enter Git.** The raw printing-room export is ~240 MB, over GitHub's 100 MB hard limit. `.gitignore` excludes `*.ply` and re-includes `public/splats/*.compressed.ply` by pattern, so a zone named `<zone>.compressed.ply` is tracked automatically and raw exports are not. Raw captures live in the Drive folder linked in `docs/ONBOARDING.md`.

## Zone 1 — printing room (official CORE zone, done; verified in browser 2026-09-14)
- Not a test zone. Captured 2026-09-09 (451/452 frames registered, 99.78%), trained 30k iterations, aligned, collision authored, shipped as `public/splats/printing-room-updated.compressed.ply`.
- Hallway-aligned transform in `public/zones.json`: `origin: [0.7237599145844933, 0.074344140921842, 2.7959428682414633]`, `rotation: [-180, 1.7888941037375379, 0]`, `scale: 2.881555849683783`. A data-driven doorway transition connects the two captured zones.
- Five collision wall boxes preserve the measured 12.43584 × 4.35864 × 3.29184 m room boundary while leaving the aligned hallway doorway open. `debugCollision: false` keeps their cyan wireframe hidden in the current build.
- Runtime rotation, uniform scale, and origin are confirmed working in the browser. Compressed PLY loads in Spark 2.1.0 with LOD enabled (`lodSplatCount` 500000, pixel ratio 1). A fresh clone renders this zone with no download step.
- SuperSplat cleanup was **skipped** on this zone: the team observed visual quality getting worse when they cleaned it. Cause unknown and uninvestigated.

## How to behave in sessions
- The team are beginners: explain what code does in one or two sentences when writing it, prefer small working increments over big rewrites, and always give the exact commands to run.
- When editing the repo, follow existing conventions in the files; don't restructure.
- If a task involves the capture/train/export pipeline, follow `.claude/skills/capture-protocol` and `.claude/skills/training-pipeline` exactly.
- Windows laptop; Nerfstudio runs in WSL2 Ubuntu. Give WSL commands for training, PowerShell/Windows for everything else unless told otherwise.
- Before claiming something is "not built yet" or "still broken", check `CHANGELOG.md` and GitHub Issues — not this file, which holds no task state.
- Never deploy the Worker, write secrets, change budget caps or profiles, reset the budget ledger or send a paid OpenAI request without explicit authorization from the Worker's owner. Fake model transports are the default for tests.

## Task state
**Task state lives in GitHub Issues, not here.** The milestone board is the only maintained record of what is open, done, or in progress; any checklist in a Markdown file will be stale.

This file holds locked decisions and verified blockers only. `CHANGELOG.md` records what changed and when.
