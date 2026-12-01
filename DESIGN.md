# Rutgers CORE Virtual Tour — Technical Design Document
**Group 9 · Senior Design · Locked July 2026**

This document records the final stack decisions and architecture for the project. These decisions were made after researching the July 2026 state of the Gaussian splatting ecosystem. Treat them as settled unless a hard blocker forces a change — every decision here has a documented fallback for exactly that case.

---

## Independently checked local source extract — 2026-12-01

Owner-requested reliability review permits a clearly classified approved-fact
fallback only with independent validation. For model-directed local answers the
existing second full-model call may select the generated draft, an exact bounded
extract of the selected immutable facts, or neither. Both candidates require
claim grounding and relevance; the extract is never displayed on provider error
or without an affirmative check. Its UI and diagnostics explicitly identify the
rejected draft. No added call, retry, fact mutation or research-path change. See
[GUIDE_LOCAL_VERIFIED_EXTRACT.md](docs/GUIDE_LOCAL_VERIFIED_EXTRACT.md).

## Approved local overview and evidence-first research preparation — 2026-12-01

The owner's local/research reliability audit requests bounded multi-topic
grounding and evaluation of evidence-first answers. The prepared local path
retains two full-model calls, up to four approved facts across three relevant
topics and independent subset-aware verification. Automatic research uses the
pinned full planner, mini source search, bounded page retrieval, a full-model
excerpt-grounded draft and a separate full-model verifier: four provider calls.
This replaces search-prose-as-final-answer in the automatic path. Legacy optional
research remains supported. No extra retry, knowledge mutation, model substitution,
budget/rate increase, ledger reset or deployment is authorized. Current-stop
display remains a UI hint, not trusted backend location. See
[GUIDE_LOCAL_AND_EVIDENCE_FIRST.md](docs/GUIDE_LOCAL_AND_EVIDENCE_FIRST.md).

## Disclosed automatic research authorization — 2026-11-30

The owner explicitly requested a model-directed question flow and replacement of
the per-question search checkbox with a visible pre-submission privacy/research
disclosure. The professor/expo runtime uses pinned full GPT-5.4 to interpret the
original question plus bounded conversation context and the 116 approved facts.
It either drafts a local answer for independent evidence verification or selects
bounded official Rutgers/general engineering research. Researched answers also
require independent full-model verification against fetched, cited excerpts.
Actual equipment facts remain separate from general research; canonical directions
remain server-owned. No new provider, facts, source domains, budget, ledger reset
or deployment is authorized by this preparation. Legacy clients remain supported
while the new frontend is published separately. See
[GUIDE_AUTOMATIC_RESEARCH.md](docs/GUIDE_AUTOMATIC_RESEARCH.md).

## AI publication preparation authorization — 2026-11-28

The user confirmed prior faculty/department/team content approvals and authorized
minimal shared UI integration on an isolated latest-main worktree. The approved
116-fact release includes the real Room 116 folding machine; synthetic fixtures
remain separate. See `docs/GUIDE_PUBLICATION_AUTHORIZATION.md`. Existing scripted
NPCs, three environments, geometry/navigation and progress rules stay intact.
Cloudflare preparation remains disabled; paid requests, pushing, merging and
public deployment still require explicit authorization.

## Source-aware engineering research preparation — 2026-11-29

The user authorized broadening technical searches beyond Rutgers while retaining
official-only Rutgers institutional lookups. Approved local equipment identity and
externally researched general principles stay separate; no web content enters the
116-fact release. Search consent, citation validation, independent technical
evidence verification, Turnstile and durable spending controls remain required.
See `docs/GUIDE_SOURCE_AWARE_RESEARCH.md`. This is local preparation, not permission
to deploy, activate paid traffic or apply the proposed expo limits.

## AI preparation authorization — 2026-11-24

The user authorized continued work on an opt-in conversational mode, Responses
web-search preparation, and the minimum Cloudflare Worker integration, with no
public deployment, paid requests, push or merge. Existing canonical mode remains
the default; generated prose requires a separate evidence check and falls back
to canonical text. Approved-only loading and canonical routing remain mandatory.
All 59 real-source proposals are draft/unloaded. See `docs/GUIDE_NEXT_STAGE.md`.
This authorizes preparation without asserting content or release approval.

## Local AI runtime increment — 2026-11-17

The following browser increment adds an explicit development-only `guideLive=1`
connection from the existing hallway Guide to port 4189, with fictional-test/real
OpenAI disclosure. Mock mode remains on 4188. Fake provider HTTP verifies both
modes; no paid request or production activation is included. An eight-fact public
Rutgers shortlist remains draft-only, unapproved and unloaded.

The user authorized an isolated, configurable server-side OpenAI runtime and an
explicit local Node opt-in on a separate loopback port (4189). The existing mock
remains the default on 4188. The runtime preserves approved-only retrieval, canonical
answers/routes and the existing frontend. Verification uses injected fake HTTP only;
no credential, paid request, public backend or deployment is introduced. Hosted
backend/model selection and live testing remain separate decisions. See
`docs/GUIDE_RUNTIME.md` for configuration, finite development limits and remaining work.

## Scope and implementation addendum — 2026-10-30

The current deliverable contains exactly CORE Hallway (`hallway`), 3D Printing Room (`printing-room`) and Project Studio / Room 116 (`project-studio`). Machine Shop and Computer Lab are excluded for this cohort; their earlier plans/research are retained for future groups. This addendum supersedes earlier four/five-zone planning without changing the stack or coordinate system.

Room 116 navigation is published in main `b2a18e5` (feature `bc0b623`); its NPC work remains #56.

**2026-11-02 update.** Faculty direction makes AI interaction a required deliverable: one AI guide NPC that supplements, never replaces, the scripted NPCs (see `docs/PLAN.md`). Hamza and Vishan lead it (#47). PRs #46/#48/#59/#61 and the #70–#80 guide stages are merged into main as offline, synthetic-knowledge, fake-provider code (§3.4). The "no backend" decision in §2 is now under review, because a live model needs a server to hold its API key. No live LLM, backend or deployment is approved until the team records that decision here.

**2026-12-01 update (resolves the 2026-11-02 note).** The team confirmed on 2026-11-30 that the AI guide runs live on OpenAI through the Cloudflare Worker in `worker/`, using the 116-fact approved release. The Worker is the project's only server-side component; everything else stays static on GitHub Pages. §1, the §2 table and §3.4 below are updated to match main `c65e8c1`. Release gates in the dated sections above still apply: real-model acceptance of the newest research flow is pending (`CHANGELOG.md`, 2026-12-01), and Worker deployments, budget changes and paid requests still need explicit owner authorization.

## 1. Product summary

A web-based, photorealistic, freely-navigable 3D tour of the CORE building's first floor at Rutgers, reconstructed via 3D Gaussian Splatting. Users navigate with WASD + mouse (click-to-move remains a future option), and interactive NPC guides deliver scripted information about rooms and facilities. An AI CORE Guide, available from every NPC stop, supplements them by answering typed questions from 116 approved facts, with restricted, verified web research when those don't cover a question (#47). The tour is a static website; the AI guide alone uses a server, a Cloudflare Worker (see §2).

## 2. The locked stack

| Layer | Choice | Fallback |
|---|---|---|
| Capture | Smartphone video/photos (see capture skill) | Borrowed DSLR if phone footage fails COLMAP |
| Pose estimation (SfM) | COLMAP, invoked automatically via Nerfstudio's `ns-process-data` | RealityCapture (free under $1M revenue) exports poses Nerfstudio can import |
| Splat training | **Nerfstudio `splatfacto`** (gsplat CUDA backend) | Postshot (Windows GUI, Indie tier ~€17/mo for PLY export) |
| Splat cleanup | **SuperSplat** (free browser editor) — crop, delete floaters | — |
| Delivery format | **SuperSplat Compressed PLY** (confirmed in Spark 2.1.0), target **< 50 MB per zone** | .sog / .ksplat, supported by renderer. **Not .spz** — see §3.5 |
| Web renderer | **Spark** (`@sparkjsdev/spark`) on Three.js + WebGL2 | mkkellogg GaussianSplats3D |
| NPC visuals | **2D character portraits + dialogue box overlay** (visual-novel style) | Simple 3D billboard sprites in-scene |
| Dialogue logic | **Frontend JSON** for scripted NPCs. AI CORE Guide supplement: **Cloudflare Worker** (`worker/`) calling the **OpenAI Responses API** with pinned models (`gpt-5.4-2026-03-05`; `gpt-5.4-mini-2026-03-17` for search), grounded in `worker/knowledge/approved.v1.json` | Scripted dialogue alone (the tour works with the Guide disabled) |
| Hosting | **GitHub Pages** for the tour, via `.github/workflows/deploy.yml` (Settings → Pages → Source: GitHub Actions). Live at https://jl42r.github.io/rutgers-tour/. The AI Worker is deployed separately; CI does not deploy it | Cloudflare Pages, or Vercel/Netlify free tier |
| Build tooling | Vite + vanilla JS (or TS) | — |

### Why these choices

**Nerfstudio/gsplat over the original INRIA code:** gsplat uses ~4x less GPU memory and trains faster. On our 8 GB VRAM RTX 5060 this is the difference between fitting and not fitting. It also wraps COLMAP so we never run it by hand.

**Spark over raw Three.js or other viewers:** Three.js cannot render splats natively — a splat renderer library is mandatory. Spark's `SplatMesh` is a `THREE.Object3D`, so the splat scene, NPC sprites, invisible collision walls, and trigger volumes all live in ONE scene graph with correct occlusion and shared coordinates. Spark 2.0 adds Level-of-Detail rendering with a fixed splat budget (near-constant frame cost regardless of scene size), which directly addresses our performance constraint. Targets 98%+ WebGL2 device support including mobile.

**2D NPC overlay as primary (not fallback):** Photoreal environment + low-poly 3D character = uncanny mismatch (we noted this ourselves in the report). A polished 2D portrait + dialogue box reads as an intentional art direction. It uses a DOM interface with keyboard controls and opt-in Web Speech narration. Actual screen-reader acceptance remains unresolved: NVDA failed to announce dialogue/choices (#33). The NPC still has a 3D *presence*: a marker/sprite in the scene at fixed coordinates with a proximity trigger.

**No Python backend:** Scripted dialogue is data, not computation. Storing it as JSON in the frontend means the whole product is static files → free hosting, zero maintenance, infinite scalability, trivially demoable. This reasoning still holds for scripted dialogue. It does not hold for the AI guide, which faculty direction made required on 2026-11-02 (#47). A live model has to be called from a server, because the provider API key must never appear in browser code. That server is the Cloudflare Worker in `worker/`: it holds the OpenAI key as a secret, requires a Turnstile challenge on public questions, and enforces worst-case spending reservations in one `GuideBudget` Durable Object (profiles in `worker/src/guide-deployment-policy.js`: professor $9 / 80 attempts, expo $90 / 600). Everything except the AI guide stays static.

## 3. Architecture

### 3.1 Zone-based scenes (important)
The current first-floor tour ships as **three separate zones**: the hallway hub and its printing-room and Room 116 neighbours. The earlier 4–5-zone plan is historical (see `docs/PLAN.md`); Machine Shop/Computer Lab are future-cohort options only.

Reasons: (a) separate training runs fit the laptop's limited memory; (b) separate files support a per-zone size target, which printing room and Room 116 currently exceed; (c) a reconstruction problem stays local to one zone; (d) the runtime loads one zone at a time. Current `src/main.js` switches after a directed doorway crossing; `src/zones.js` releases the previous group and awaits the new Spark `SplatMesh.initialized` promise. Proximity preloading and a transition fade are earlier design ideas, not implemented behavior.

**Star topology: the hallway is the hub.** Every zone-to-zone transition is hallway↔room; there are no room↔room transitions. This falls out of the building itself — the rooms connect to each other only through the hallway — and it buys a real simplification: each room only ever has to align against one neighbour, the hallway, instead of against every room it might border.

That makes **the hallway the shared reference frame.** Align it first, then express every other zone's `origin` and `rotation` relative to it. A room's alignment error stays local to that room instead of propagating around a loop of mutually-aligned neighbours.

Zones share a common web-scene coordinate convention: floor at y=0 and 1 unit = 1 meter. Preserve each cleaned splat's reconstruction coordinate system on export, then use per-zone `rotation`, uniform `scale`, and `origin` in `zones.json` to place it in that convention.

**The coordinate seam.** COLMAP recovers geometry only up to an unknown scale factor — a small room filmed close up and a large room filmed from far away produce identical images, so the math cannot tell them apart. Splatfacto trains with `auto_scale_poses=True`, which normalizes that arbitrary scale further. Our collision boxes, by contrast, are authored in real-world meters against the 1 unit = 1 meter / floor-at-y=0 convention above. Reconciling COLMAP's arbitrary output scale with our real-world convention is a per-zone step, not something the pipeline gives us for free.

**Decision: `rotation`/`scale`/`origin` are `zones.json` fields, not a SuperSplat bake.** Baking a correction into the splat file itself means every attempt requires re-exporting a 240 MB file, which makes iteration impractical and blocks teammates from working on the same zone in parallel. Instead, `src/zones.js` applies uniform `scale` (non-uniform scaling would distort the geometry), `rotation` (XYZ Euler degrees, `[x, y, z]`), then `origin` for position at runtime. This turns physical calibration into a JSON edit anyone can make and reload in seconds.

**Zone schema fields** (`public/zones.json`, one entry per zone):
- `splat` — path to the zone's exported splat file
- `placeholder` / `placeholderSize` — when `placeholder` is true, render a stand-in gray room sized `placeholderSize` instead of loading `splat`
- `origin` `[x, y, z]` — position offset in scene units (meters)
- `rotation` `[x, y, z]` degrees — Euler angles correcting COLMAP's arbitrary orientation; default `[0, 0, 0]`
- `scale` — uniform scale factor correcting COLMAP's arbitrary scale; default `1`
- `spawn` `[x, y, z]` — player spawn position
- `spawnYaw` — optional initial horizontal facing angle in degrees; default `0` faces negative Z
- `collision` — array of hand-authored AABB `{min, max}` boxes for hallway/printing room; never derived from splat geometry
- `walkingBoundary` — approved Room 116 oriented rectangle, doorway corridor and local exclusion rectangles; resolved separately from the AABB path
- `transitions`, `signs`, `npcs` — existing data-driven door triggers, entrance signs and guide placements

**Current printing-room configuration (2026-10-30; `public/zones.json`):** `origin: [0.7237599145844933, 0.074344140921842, 2.7959428682414633]`, `rotation: [-180, 1.7888941037375379, 0]`, `scale: 2.881555849683783`. Five boundary-wall AABBs leave D1 open. Permanent equipment boxes are not implemented (#66); mapping/debug and optional draft tools are implemented. `debugCollision: false` hides production wireframes.

**Historical 2026-09-14 example, superseded by hallway alignment:** origin `[-0.4239378102298068, 0.074344140921842, 3.17070150997874]`, rotation `[180, 91.78889410373753, 0]`, four wall boxes. Do not copy these earlier values into current configuration.

First zone measured: printing room, tape-measured at 40.8 × 14.3 × 10.8 ft = 12.43584 × 4.35864 × 3.29184 m.

### 3.2 Runtime structure (frontend)
```
index.html
src/
  main.js            // Three.js + Spark setup, render loop
  zones.js           // zone loading/unloading, zones.json driven
  controls.js        // WASD + mouse-look, click-to-move optional later
  collision.js       // hallway/printing-room AABB walls
  room116-boundary.js // approved oriented boundary and doorway corridor
  room116-exclusions.js // approved furniture exclusions
  room116-arrival.js // D3-only inward arrival
  npc.js             // NPC markers, proximity triggers
  dialogue.js        // dialogue UI, narration, completion callbacks
  interaction-tracker.js // persistent configured-NPC completion
  equipment-*.js     // opt-in printing-room mapping/draft tools
public/
  splats/            // three tracked .compressed.ply files
  dialogue/          // one JSON per NPC
  portraits/         // NPC portrait images
  zones.json         // zone origins, bounds, NPC placements, collision boxes
```

### 3.3 Movement & collision
First-person camera at eye height **1.65 m**; WASD/arrow keys move on the ground plane and mouse-look uses Pointer Lock. Player radius is **0.35 m**. Hallway/printing-room collisions use hand-authored AABBs in `zones.json`. Room 116 uses the separately approved oriented solver: a **6.096 × 11.049 m** walking rectangle, D3 corridor and two exclusions (entrance-right forward 0–1.900 / left 0.300–4.236812761805356 m; right-wall strip forward 1.900–11.049 / left 0–1.2192 m). Never collide against splat geometry. Do not change approved Room 116 alignment or geometry without explicit authorization. Touch navigation remains future work.

D1 uses X plane **-0.62295043**, configured trigger Z **[4.80, 6.55]**, hallway crossing negative X / return positive X. D3 uses X plane **1.2642833297509717**, radius-safe trigger Z **[16.505667581697203, 17.573909531203245]**, hallway crossing positive X / return negative X. D3 entry advances to local forward **0.60 m**, with at most **11.1 mm** lateral correction at applicable edge entries; camera height/facing and return crossing positions are preserved. Full unchanged measurements and history are in `docs/ZONES.md` and `docs/ROOM116_INTEGRATION.md`.

### 3.4 NPC & dialogue system
Each NPC is an entry inside its zone's `npcs` array: `{ id, position [x,y,z], radius, portrait, markerImage, dialogueFile, trackerLabel }`. It renders as a portrait/badge sprite with normal depth/occlusion behavior and a proximity-based "Press E to talk" prompt. Marker scale grows with distance from the player, clamped between 0.32 and 0.65 (PR #46, merged). NPCs without a `markerImage` show a numbered badge (`markerLabel`, e.g. J1–J3 in the printing room, PR #85). Hallway has one replayable welcome guide (Dr. Randy Reagan, PR #95), printing room has five guides, and Room 116 has six project guides: P2 (Max Powers) and P3 (Dr. Elsayed) have real dialogue, while P1, P4, P5 and P6 remain "coming soon" placeholders excluded from completion tracking (#56, PR #96). Every portrait referenced in `zones.json` exists (#67 resolved). Dialogue JSON is a simple node graph:

```json
{
  "npc": "prof_aziz_guide",
  "name": "ISE Lab Guide",
  "nodes": {
    "start": { "text": "Welcome to the ISE lab! ...", "choices": [
      { "label": "What happens in this lab?", "next": "about" },
      { "label": "Where should I go next?", "next": "directions" }
    ]},
    "about": { "text": "...", "next": "start" },
    "directions": { "text": "...", "end": true }
  }
}
```

Dialogue UI is DOM over the canvas: portrait, text and choice buttons. Keyboard focus containment/restoration, shortcuts, opt-in Web Speech narration and terminal completion reporting are implemented. `InteractionTracker` reads configured NPC IDs/labels and persists progress; reaching and closing a terminal conversation counts, and conversations remain replayable. Markup and reported visible-keyboard passes do not prove screen-reader access: the recorded NVDA/Chrome announcement failure remains #33. Existing scripts also require factual/subject-matter approval evidence (#20).

**AI CORE Guide (#47).** The AI guide supplements the scripted NPCs and never speaks as them. Since PR #94, `Dialogue.registerTourQuestionProvider(provider, zones)` makes one hosted CORE Guide available from every NPC stop; the dialogue labels it "CORE Guide (AI)" and shows "Current stop: <NPC> · <room>" as a UI hint, not trusted location. `registerQuestionProvider(npcId, provider)` still attaches a per-NPC source and takes precedence. The browser side is configured in `src/guide-hosted-config.js`; visitors see `GUIDE_RESEARCH_DISCLOSURE` before asking.

Flow (main `c65e8c1`; details in [GUIDE_AUTOMATIC_RESEARCH.md](docs/GUIDE_AUTOMATIC_RESEARCH.md) and [GUIDE_LOCAL_AND_EVIDENCE_FIRST.md](docs/GUIDE_LOCAL_AND_EVIDENCE_FIRST.md)): Turnstile check → budget reservation → the full model plans against the 116 approved facts (`worker/knowledge/approved.v1.json`, 29 sources, 33 topics) → **local path:** it drafts from up to four approved facts and a separate full-model call verifies every claim; if the draft fails, that same call may instead approve an exact extract of the selected facts, shown labeled as a rejected AI draft (no extra call; [GUIDE_LOCAL_VERIFIED_EXTRACT.md](docs/GUIDE_LOCAL_VERIFIED_EXTRACT.md)) → **research path,** when approved facts don't cover the question: mini-model search restricted to `rutgers.edu` or the reviewed `TECHNICAL_SOURCE_DOMAINS` (`src/guide-research-policy.js`), bounded page retrieval, a draft written only from fetched excerpts, then independent verification → the answer is shown with citations, or the Guide says it has no verified answer. OpenAI calls use `store: false`. **Nothing is saved or reused:** there is no answer cache, and model output, research results and visitor text never become approved knowledge.

The earlier offline stages (#48, #59, #61, #70–#80) remain the foundation, and the development previews (`?guideOffline=1`, or `?guideMock=1&guideBackend=local` under `npm run dev`) are still excluded from the production build. Still open: real-model acceptance of the latest research flow, measured latency and cost, and screen-reader acceptance (#33).

### 3.5 Delivery format: Compressed PLY (resolved 2026-09-15) — and why not .spz

The decoder diagnosis and upstream status below are the retained 2026 investigation, not a live upstream release audit. The project's tested Spark 2.1.0 compressed-PLY delivery remains the current baseline; no dependency/format change is proposed.

SuperSplat's `.spz` export (tested against v3.0.0-alpha) is not usable for delivery with our current renderer. It produces a well-compressed file — roughly 13x smaller than the uncompressed `.ply` — but Spark fails to load it with `Worker error: Invalid gzip header`, even though SuperSplat reads the same file back without complaint.

**Root cause.** The file is a valid **SPZ v4**, and Spark only reads v1–v3. Confirmed by inspecting the header of `public/splats/test-room.spz`: the first bytes are `4e 47 53 50 04` — ASCII magic `NGSP`, version byte `4`. SPZ v1–v3 wrap the whole payload in gzip (files start with `1f 8b`); v4 dropped the gzip wrapper in favour of a raw `NGSP` header followed by per-attribute ZSTD-compressed streams. Spark's viewer decodes `.spz` in a Rust WASM worker that expects the gzip wrapper, so a v4 file fails at the first byte. Upstream v4 support is `sparkjsdev/spark` PR #332 (opened May 2026, reviewed, still unmerged as of August 2026) — no released Spark version reads v4, so upgrading `@sparkjsdev/spark` does not fix this.

**Resolution: Compressed PLY, confirmed working 2026-09-15.** SuperSplat's Compressed PLY export loads in Spark 2.1.0 — option (1) below, the cheapest one, worked. The printing room ships as `public/splats/printing-room-updated.compressed.ply` (62,132,080 bytes), committed to the repo with a `.gitignore` negation past the blanket `*.ply` rule, and renders with LOD enabled (`lodSplatCount` 500000, pixel ratio 1). `.spz` is abandoned, not pending; do not spend time on it again unless PR #332 lands.

Options considered, cheapest first — (1) is what we took:
1. **Compressed PLY** from SuperSplat. Adopted.
2. `.sog` from SuperSplat — also on Spark's supported-format list. Never needed; remains the fallback if Compressed PLY ever fails on a future zone.
3. Transcode v4 → v3 with Niantic's reference `spz` tool. Rejected — a pipeline step for no gain over (1).

**Current asset inventory (2026-10-30):** hallway 19,617,110 bytes; printing room 62,132,080; Room 116 68,849,656. All are SH3; combined size **150,598,846 bytes** is not a measured route's network transfer. Printing room and Room 116 exceed the target. The 55 tracked Room 116 tests are not yet run by CI (#68); install/build/deployment success is not runtime acceptance.

**The open problem is size, not format.** The printing room's 62 MB is over our 50 MB target, and this is a delivery
problem rather than a storage one: every visitor downloads a full zone file before they can walk
it. The dominant term is spherical harmonics. At SuperSplat's default SH Bands = 3, the file is
1,013,854 splats × (16 bytes base + 45 bytes SH) ≈ 61.85 MB plus chunk metadata — **SH is 74% of
the file.** Projecting the same splat count at lower bands:

| SH Bands | Bytes/splat | Projected size | Visual cost |
|---|---|---|---|
| 3 (current) | 16 + 45 | 62 MB | — |
| 1 | 16 + 9 | ~26 MB | unmeasured |
| 0 | 16 + 0 | ~16.5 MB | unmeasured |

**SH band selection is the primary size lever, and the band choice is not yet made.** Band 1 and
band 0 get exported and compared side by side in the browser before we set a project standard —
the projections above are arithmetic, not a judgement about how either one looks. Culling splats
is the secondary lever, but see the cleanup caveat in §4 step 5. Issue #8.

## 4. Pipeline (capture → web)

Retained reference for existing-data research and future cohorts. The current team is not adding environments; do not initiate capture, retraining or replacement exports from this summary. Follow the repository skills for separately authorized work.

1. **Capture** a zone: 4K video, slow walk, high overlap, loop closure, even lighting. (Full protocol in `.claude/skills/capture-protocol/SKILL.md`.)
2. **Extract & pose**: `ns-process-data video --data zone.MOV --output-dir data/zoneX` (runs COLMAP). Frame target is an open question — see the capture-protocol skill before picking one.
3. **Train**: `ns-train splatfacto --data data/zoneX`. Watch in the Nerfstudio viewer; ~30k steps.
4. **Export**: `ns-export gaussian-splat ... ` → .ply
5. **Clean**: open .ply in SuperSplat → delete floaters, crop to room bounds, perform privacy cleanup → preserve reconstruction coordinates → export **Compressed PLY**.
   **Caveat, unresolved:** on the printing room the team observed visual quality getting *worse* after cleanup, so the shipped Zone 1 file is uncleaned. The cause was never diagnosed. Until someone does, treat aggressive cleanup as a change that needs an A/B look in the browser, not a free win — and prefer SH band reduction as the size lever.
6. **Budget check**: measure bytes/load time/FPS on representative hardware. The historical goals are <50 MB/zone and 30+ FPS, not verified current results. Compare SH bands side by side on experimental copies and obtain user approval before replacing any asset; do not lower quality automatically to meet the target.
7. **Integrate and calibrate**: drop into `public/splats/`, add the zone entry, then set `rotation`, uniform `scale`, and `origin` in `zones.json` to put the floor at world y=0 and match physical meters. Do not bake those transforms into the PLY.

## 5. Hardware notes
- Training machine: laptop RTX 5060, **8 GB VRAM** (documented minimum for this pipeline), 16 GB system RAM.
- Historical RAM-budget guidance proposed ~300 frames; successful printing/hallway captures used larger targets (see the pipeline field notes). That original cap is not a current proven maximum. Retain downscaling/memory research in `docs/SETUP_TRAINING.md`; do not invent a replacement frame standard.
- Earlier OOM planning considered splitting zones. That is historical/future-cohort research, not authorization to add environments to the current three-zone deliverable. Existing-data investigation uses Johnny's documented WSL2 setup.
- gsplat JIT-compiles its CUDA kernels on first GPU use — the first training run after a fresh venv pays a one-time compile cost before training itself starts. This compile is memory-hungry enough to get OOM-killed under WSL2's default RAM allocation; see `docs/SETUP_TRAINING.md` for the `MAX_JOBS` and `.wslconfig` settings that fixed it on our machine.

## 6. Schedule

Schedule, milestones, and decision gates live in `docs/PLAN.md`. This document does not
duplicate dates — if you need to know when something is due, that is the wrong file.

## 6a. Fallback options

Historical technical fallback research, retained without dates. The published three-zone deliverable is now the reference; none of these options authorizes adding/removing zones, changing navigation or replacing approved assets without a new explicit decision.

**Nerfstudio install fails or stalls**
Switch to Postshot Indie (native Windows, no WSL) or Luma AI cloud processing.
Acceptable for a prototype; note the substitution in the report.

**COLMAP repeatedly fails to align a zone**
Try RealityCapture alignment for that zone, or process it through Polycam/Luma.
A zone processed in the cloud is still a valid zone.

**A zone repeatedly runs out of VRAM**
Split it into two smaller zones. Failing that, reduce input resolution or cap the
gaussian count. More small zones beats one zone that will not train.

**Multi-zone loading proves unreliable**
Replace seamless transitions with a menu that jumps between zones. If that also
fails, ship the single best zone. A polished one-zone tour beats a broken four-zone one.

## 7. Constraints traceability (for the report)
- *Performance/loading*: three compressed PLYs, <50 MB/zone target (printing room and studio exceed it), Spark LOD 500k/pixel ratio 1, one-zone-at-a-time loading. SH visual comparisons and current FPS/load baselines remain #8/#23/#24/#25/#34.
- *Accessibility*: DOM dialogue, markers, keyboard focus controls and opt-in narration are implemented; actual screen-reader acceptance remains unresolved (#33).
- *Privacy*: capture during off-hours, no people in frames, blur/exclude posted personal info in SuperSplat cleanup, get building permission in writing.
- *Standards*: HTML/CSS/JS, WebGL2 (98%+ support), static hosting.
