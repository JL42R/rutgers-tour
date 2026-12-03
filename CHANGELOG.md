# Changelog

Newest entry first. This records what changed and when — for schedule and gates see `docs/PLAN.md`, for architecture see `DESIGN.md`, for task state see GitHub Issues.

## 2026-12-03

### D3 doorway clipping in both directions (local review)
- Separated the two D3 triggers, which shared `x = 1.264` inside the wall, so the camera
  passed through splat wall before switching zones.
- Hallway → Room 116: the hallway's `project-studio-door` plane moves to `1.02`, before the
  hallway wall face (`1.07`). `1.02` is the smallest value at which both inflated jamb
  boxes keep every post-trigger position inside the D3 range.
- Room 116 → hallway: new `hallway-door-sign` trigger 0.10 m room-side of the interior
  HALLWAY sign (`x = 2.0198`, local forward ≈ 0.755), so the camera switches before it
  reaches the sign and the door's low-quality splat behind it. The original `hallway-door` trigger stays as a backstop and still defines the
  approved doorway corridor, so the walking boundary and exclusions are unchanged.
- Room 116 inward arrival moves from local forward 0.60 to 0.90 so it lands room-side of
  the sign trigger. The disallowed-exit stop moves from 0.40 to just room-side of the
  trigger (≈ 0.815) so backing toward the door still stops and slides instead of freezing.
- Added `hallwayArrivalFromRoom116`: leaving Room 116 lands 0.05 m hallway-side of the
  hallway trigger (`x = 0.97`) instead of inside the wall. Z, height and facing are kept.
- Updated D3 tests for per-zone triggers, the new arrival depth and stop line, and the
  larger worst-case entry nudge (0.0213 m). Full suite: 1,346/1,350; the 3 CRLF hash tests
  and `npc-discoverability`'s diff-against-`main` guard fail until merge. Build passes.
  Rendered browser acceptance is pending.

## 2026-12-02

### Johnny's Rutgers Formula Racing dialogue
- Added Johnny's approved RFR conversation alongside the existing Stratasys printer paths and updated his introduction and exits.

### Feedback button placement
- Moved the desktop Feedback button to the lower-right HUD and adjusted its styling and touch placement to avoid active overlays.

### Hallway welcome room selection
- Let visitors choose either room or independent exploration after Reagan's welcome, and mention the Feedback button in the tour instructions.

### Room 116 NPC positioning
- Saved the user-approved P1–P4 marker positions exported from the placement editor; P5 and P6 remain unchanged.

### Room 116 project order
- Reordered the six project displays and existing marker positions while keeping NPC IDs, dialogue paths, and saved completion identities stable.

### Room 116 faculty portraits
- Added the provided portraits for Dr. Zhimin Xi, Dr. Hoang Pham, and Dr. Tuğrul Özel to their dialogue and NPC markers.

### Room 116 collaborative robotics guide
- Replaced the P6 dialogue and identity with the approved Dr. Tuğrul Özel conversation, retaining its existing portrait and placement.

### Room 116 hallway sign
- Added an interior hallway exit sign at the Room 116 doorway using the existing doorway sign renderer.

## 2026-12-01

### Room 116 collaborative robotics guide
- Added the approved Dr. Farzad Yousefian dialogue at P6, preserving the existing portrait, placement, radius, and tour behavior.


### Room 116 MEshape guide
- Added the approved Yulin Li scanner dialogue at P5, preserving the existing portrait, placement, radius, and tour functionality.


### Room 116 driving simulator guide
- Added the approved Dr. Hoang Pham scripted dialogue at P4, retaining its portrait, position, radius, and existing tour behavior.


### Room 116 Spot guide
- Replaced the P1 placeholder with the approved scripted Dr. Zhimin Xi guide and Spot dialogue, retaining its position and completion tracking.
- Retained the existing P1 portrait pending a later portrait update.

### Explicit answer completeness and selected research evidence prepared locally
- Integrated PR #100 at `f25a98f`, retaining its exact `DESIGN.md` and PR #99
  instructions. Calendar/source repair `d249d0c` remains included unchanged.
- Local verification now reports grounding and completeness separately for each
  candidate; a selected incomplete answer is rejected server-side. Complete
  approved extracts keep their explicit rejected-draft label. No retry added.
- Automatic research preserves the bounded validated facts selected for every
  subject instead of substituting a topic's first two facts. Mixed answers check
  completeness across the displayed approved facts and cited general explanation.
- Full suite: 1,316 passed; real-model acceptance is still required. No push,
  deployment, paid request, profile change or durable-ledger mutation. See
  `docs/GUIDE_ANSWER_COMPLETENESS.md` for release guards and remaining limits.

### Official source decoding and table extraction repaired locally
- Confirmed verification-only production and unchanged main `1f015c0`. Read-only
  GETs reproduced the Registrar calendar's valid legacy HTML failing the UTF-8-only
  decoder; Scheduling already passed. The historical failed request's cited URLs
  are unknown, so its exact cause remains unproven.
- Added bounded legacy-HTML decoding with strict explicit encodings, preserved
  table-row boundaries and filled the existing 2,000-byte excerpt budget with
  whole passages. Both supplied real pages now retain their class-start date.
- Preserved HTTPS/domain/manual-redirect guards, four-call independent research
  verification, all knowledge, tour features and budgets. Added safe source-failure
  detail enums. Full suite: 1,304 passed. Local preparation only, no paid calls,
  push or deployment. See `docs/GUIDE_OFFICIAL_SOURCE_RETRIEVAL.md`.

### DESIGN.md backend and AI sections updated
- Recorded the team's confirmation (2026-11-30) that the AI guide runs live on OpenAI through the Cloudflare Worker, which resolves the 2026-11-02 "no backend / under review" note. Updated §1, the §2 stack table and "No Python backend" reasoning, and §3.4: CORE Guide at every NPC stop, planner/local/research/verification flow, Turnstile, budget profiles, `store: false`, and no saved or reused answers. Room 116 P2/P3 real, P1/P4/P5/P6 placeholders; #67 portrait resolved. Docs only; existing release gates unchanged.

### PR #99 integration for local reliability publication
- Integrated `bf77047` without changing its updated `AGENTS.md`. Retained the
  reviewed `71743b7` runtime and both changelog entries. PRs #94–#99, all 116
  facts, the working research pipeline and spending profiles remain preserved.

### Independently verified local extract prepared, research path preserved
- Fast-forwarded PR #98 feedback release at `c65e8c1`, preserving PRs #94–#98.
  The real Room 116 `unsupported_claim` receipt proves a valid verifier rejection,
  not which original claim failed; the original draft/verdict are unavailable.
- The same second local model call can independently select a whole approved-fact
  extract if the draft fails, or reject both. Extracts are explicitly labeled
  “AI draft not accepted”; no silent generated-answer success or extra retry.
- Planner instructions require all material question parts and official research
  for missing institutional details. Four-call evidence-first research, all facts,
  profiles and tour features stay unchanged. No paid calls, push or deployment.
  See `docs/GUIDE_LOCAL_VERIFIED_EXTRACT.md` for evidence, limits and release guards.

### AGENTS.md re-verified against main `c65e8c1`
- Replaced the stale 2026-11-02 AI-guide, backend, test-count and asset notes with what main now does: one CORE Guide available at every NPC stop, the Cloudflare Worker as the only server-side component, 116 approved facts, automatic restricted research with independent verification, pinned models, Turnstile and budget profiles, and no saved or reused answers.
- Updated limitations: Room 116 P1/P4/P5/P6 remain placeholders; 1,264 tracked tests (3 Windows-only, `mkdir tmp` on fresh clones); removed the resolved Vishan portrait and CRLF notes. Added a rule against Worker deploys, secret or budget changes and paid requests without owner authorization. Docs only; no code changed.

### Tour feedback
- Added a responsive feedback dialog using the approved Google Form, with a new-tab fallback and existing tour input protections.

### Approved local overview and evidence-first research prepared locally
- Confirmed verification-only production, started from `9088721`, then safely
  fast-forwarded teammate PR #97 at `a7c5ddb` without changing its files. Reproduced the
  local verifier rejecting a sufficient fact subset solely because supplied
  unused facts were omitted. Accept nonempty known subsets, prune references,
  retain independent all-claims/question checks and add safe local diagnostics.
- The unchanged 116-fact catalog already documents the Room 116 overview,
  Max Powers' P2 collectors, Dr. Elsayed's P3 folding machine and undocumented
  P1/P4/P5/P6 placeholders. Planner selection may use up to four facts across
  three relevant approved topics; mixed overviews do not inherit one machine's
  canonical handoff. No new facts or inferred placeholder projects.
- Automatic research now drafts from fetched excerpts with the pinned full
  model, then verifies separately. Search prose is discovery data, never final
  evidence. Four calls reserve at most $0.900820; local remains two/$0.192080.
  Same 32-second overall deadline, rate limits, $9/$9/80 and $90/$90/600 caps,
  durable history, Turnstile, disclosure and all teammate product files.
- Added evidence-sensitive local/research regressions and native/browser checks;
  all model transports are fake. No push, deployment, paid request or budget
  change. Real-model acceptance remains pending. See
  [GUIDE_LOCAL_AND_EVIDENCE_FIRST.md](docs/GUIDE_LOCAL_AND_EVIDENCE_FIRST.md).
- PR #97 integration exposed stale test-only assumptions: restored the approved
  Reagan normalization against a historical snapshot, supplied inert completion
  UI dependencies to captured-frame tests, and followed numbered welcome choices
  plus approved automatic room guidance in the isolated browser harness. Product
  files and Room 116 geometry/navigation are unchanged. All 1,261 tests pass.

### Tour completion screen
- Added an accessible completion modal based on existing required NPC progress, with saved acknowledgement and reset support.
- Start and clean up a visible reduced-motion-aware confetti burst each time the modal opens.
- Restored exploration after dismissal and cleared stale completed-NPC guidance.


### Release integration preserves new teammate PR #96
- The final publication fetch advanced main to `bdab415` after the reviewed
  `0368296` release preflight. The expected-main guard stopped before any push.
- Prepared a local merge preserving the reviewed research repair and all PR #96
  Room 116 completion tracking changes. Only this changelog required conflict
  resolution; both entries are retained. Publication of the new integration SHA
  requires separate review. No paid activation, request or ledger change.
- Corrected PR #96's stale hallway test comparison to its pre-faculty snapshot:
  retain the current Reagan assertions, normalize only approved presentation
  fields, then check the historical geometry. All completion assertions remain.
  The preservation audit permits only this exact test before/after blob pair.

### Complete automatic research reliability audit and local repair
- Confirmed production remains the known verification-only rollback. Started
  from `95664cb`, then fast-forwarded new teammate PR #95 at `b7b93f0`, preserving
  its Reagan welcome/directions changes along with all PR #94 features. All 116 facts and both event budgets
  remain unchanged. No push, deployment, paid call or durable history change.
- Reproduced the sufficient-evidence subset contract mismatch and found HTML
  comments polluting the real public Inria document prefix. Replace prefix-only
  excerpts with bounded relevant whole passages, within the same 128 KiB read,
  2,000-byte excerpt and five-second source limits. No hidden comment evidence.
- Preserve native citation associations through partial retrieval; prune only
  independently verified unused sources. Require every displayed claim and
  retained citation to be supported. Add strict verifier reason/ID validation
  and safe subcategories instead of overwriting failures with a generic reason.
- Added complete production-handler/client/render tests with an evidence-sensitive
  fake verifier that accepts supported claims and rejects unsupported/misattributed
  claims, plus native SQLite acceptance/rejection checks. These do not prove
  real-model acceptance. See [GUIDE_RESEARCH_RELIABILITY.md](docs/GUIDE_RESEARCH_RELIABILITY.md).

### Room 116 completion tracking
- Counted the explicit exits in the two detailed project dialogues. The four one-node placeholder conversations now count only when their Close button is selected, not on immediate dismissal.
- Preserved unavailable-NPC safeguards, Tour Progress persistence, guidance and universal CORE Guide access.

## 2026-11-30

### Search-output validation repair prepared locally
- Independently confirmed the known verification-only rollback at 100% traffic,
  paid AI/search off. No deployment, paid call or ledger change was performed.
- Reproduced legitimate engineering prose rejected by the old grouped filter:
  coordinate-system labels, machine-learning training terminology, background
  processing, conceptual algorithm steps and mathematical comparisons. The
  exact historical provider output remains unavailable; its individual failing
  condition is not proven.
- Separate generated-answer checks from visitor operating-intent checks. Keep
  explicit injection, unsafe equipment instructions, unit attribution, approved
  domains and citation validation. Add safe condition-specific diagnostics.
- Bound displayed prose to the same 1,600 characters after citation-presentation
  cleanup, never truncation. Validate annotations against original text; send
  original and displayed text to the independent evidence verifier. No extra
  provider call, larger token allowance or budget change. Preserve all PR #94
  frontend/assets, all 116 facts and both event policies.
  See [GUIDE_SEARCH_OUTPUT_VALIDATION.md](docs/GUIDE_SEARCH_OUTPUT_VALIDATION.md).

### Outcome-specific research contract and PR #94 integration prepared locally
- Fast-forwarded the integration branch to main `672f8ea`, preserving PR #94 in
  full: all-12-NPC Guide access, Randy A. Reagan guide/portrait, adaptive welcome,
  navigation and exact dialogue restoration. No teammate frontend/asset changes
  in this repair.
- New live `plan_research_invalid` evidence proves completed planner JSON reached
  research-field validation. Reproduced old-schema-valid empty/draft answers,
  null policy and null/empty/overlong queries failing before search. Exact original
  field value remains unknown; the earlier evidence-pair repair was insufficient.
- Replaced shared nullable fields with nested outcome-specific schema branches.
  Research forbids answerText and requires an explicit policy and bounded query;
  local answers and refusals have their own fields. Runtime validates the same
  relationships and only normalizes query whitespace. Unsafe queries, invented
  evidence and unknown equipment remain rejected.
- Added allowlisted field-detail diagnostics, focused contract tests and maximum
  escaped-input/context checks without changing API call counts, prices, budgets,
  Turnstile or independent source verification. No push, deployment or paid calls.
  See [GUIDE_RESEARCH_PLAN_VALIDATION.md](docs/GUIDE_RESEARCH_PLAN_VALIDATION.md).

### Hallway welcome update
- Replaced the hallway script with Dr. Randy Reagan's mostly linear orientation with an optional ISE explanation; retained the separate CORE Guide AI option and saved progress.
- The existing room-direction indicator selects the first unfinished connected room after completing the welcome and displays distance to its doorway.
- Added the authorized Dr. Reagan portrait to the dialogue and circular hallway marker, framed on his face.

### Research-planner contract repair and safe failure diagnostics prepared locally
- Confirmed the latest paid upload matches the reviewed bundle and production is
  rolled back to verification-only. Retained logs, Logpush and tail consumers were
  disabled; the original failing provider status/output cannot be recovered.
- Reproduced a schema-admissible research-topic/empty-facts decision causing a
  one-call `503 guide_unavailable`. Replaced independent topic/fact fields on the
  planner wire with nullable atomic approved evidence: catalog topic plus 1-4
  same-topic facts, or null for external research. No question/synonym special case.
- Added allowlisted failure-stage/reason/provider-status headers for planning,
  research-policy rejection, search, source fetching and verification. Provider
  HTTP/incomplete/JSON failures are distinct from completed-but-invalid plans.
  No visitor text, raw provider response, secret or token enters diagnostics.
- All 116 facts, current frontend/teammate code, models, security and event budgets
  remain unchanged. Exact live cause remains unproven pending an authorized real
  request; local fixtures and tests are not real semantic-quality acceptance.
  See [GUIDE_PLANNER_INCIDENT.md](docs/GUIDE_PLANNER_INCIDENT.md).

### Compact CORE Guide privacy disclosure prepared locally
- The automatic-research question form now leads with the question prompt and
  keeps its existing explanation inside a collapsed native "Privacy & AI information"
  disclosure. The control is included in keyboard focus trapping, has visible
  focus styling and a 44-pixel touch target. Ask/Cancel, Turnstile, submission
  authorization and all AI/backend behavior remain unchanged. Not published.

### Model-directed answers and disclosed automatic research prepared locally
- Replaced the hosted search checkbox with a visible submission disclosure.
  The client sends the original question, one prior successful visitor question,
  approved context IDs and the versioned research authorization. PR #93's input
  validity correction stays intact; offline preview remains network-free.
- Full GPT-5.4 interprets every disclosed submission using all 116 approved facts,
  drafting a grounded local answer or selecting bounded research. Lexical failure
  no longer vetoes normal questions. A successful local turn uses two full calls;
  automatic research uses full planning, mini search and full evidence verification.
  Failure cannot masquerade as canonical generated success; directions stay separate.
- Official Rutgers and engineering source policies, unit-identity safeguards,
  Turnstile and unchanged professor $9/$9/80 / expo $90/$90/600 profiles remain.
  A failed cited page can be replaced by a readable cited alternative only if the
  entire remaining answer passes independent evidence verification. No extra retry.
- Added automatic-flow protocol, budget/failure, context, isolated Chrome and native
  Worker regressions and an automatic mode for the 58-question mocked evaluation.
  All model transports in these checks are fake; live quality/latency are pending.
  Read-only inspection confirmed production still verification-only. No push,
  deployment, paid request, project-budget change or production ledger write.
- New rollout, latency/reservation and three-question acceptance details:
  [GUIDE_AUTOMATIC_RESEARCH.md](docs/GUIDE_AUTOMATIC_RESEARCH.md).

### Natural-language quality repair prepared after real operate/work failure
- Reproduced both exact questions offline. BM25 ranks continuous sheet folding
  first at 25.852180 for both; `operate` has zero specific-term evidence coverage,
  so A returns unsupported before GPT. `work` is present in reviewed answerability
  terms and passes. Legacy B calls generation once, skips verification for its
  canonical route and can silently fall back; its real provider success cannot
  be recovered from the displayed answer. Added a reproducible local trace tool.
- Added a bounded full-model evidence selector for ordinary lexical failures,
  with all 33 approved topics/116 facts, validated same-topic IDs and at most four
  selected facts. No synonym patch or retrieval-threshold relaxation. A lexical
  match supplies bounded same-topic evidence to generation so an accidentally
  winning passage is not the only fact the model can see. Protected ambiguity,
  exclusion, conflict and safety decisions cannot be overridden.
- Professor/expo local answers now require successful generation and independent
  verification, including routed answers. Canonical directions stay immutable.
  Failed/rejected generation/verification returns unavailable rather than a
  plausible canonical success. Server-owned response headers expose resolution,
  generation, verification, pinned local model and actual HTTP dispatch count.
- Added source-policy-only spelling tolerance for technical/institutional research;
  preserved original questions, consent, source registry, citations, public-source
  evidence verification and all safety/identity boundaries. Educational machine
  principles remain distinct from visitor operating procedures or settings.
- Caps/rates/ledger remain unchanged: professor $9/$9/80, expo $90/$90/600.
  Local two-call answers reserve at most $0.192080; semantic three-call answers
  $0.288120; an unsupported semantic selection $0.096040. No retry/refund. Semantic
  timing is bounded to 6s selection + 12s generation + 12s verification; ordinary
  local stages remain 15s each. Documented 20-call/IP implications and 12s pacing.
- Read-only history shows the known verification-only rollback active. This agent
  did not roll back or deploy. Corrected inspection to use active-version bindings
  instead of newest-upload settings after rollback, with an immutable version/ETag
  guard for the reviewed paid-off code. No secrets or provider bodies are exposed.
- Validation: 1,121/1,121 full tests, 55/55 Room 116, 58/58 diverse language contract
  cases, 144/144 original offline expo, 52/52 release and 64/64 draft evaluations;
  native semantic/replay/restart/budget/technical evidence checks, confined mocked
  Chrome consent/validation/citation checks, both frontend builds, preservation and
  credential/runtime dependency audits. The 58 cases use explicit mocked semantic
  selections: real language understanding/latency remains pending paid acceptance.
- Six profile dry-runs and exact sealed professor upload dry-run share SHA-256
  `b86de4a40082f78b9be4ff095da6524940c65b96ce5695a30b7c2d020d726c85`.
  Eight actual public rejection probes pass in confirmed verification-only mode.
  Facts, all three scenes/12 NPCs, PR #93, knowledge, navigation and budget storage
  are untouched. Reviewed changes committed locally only; no push, deployment,
  ledger reset or additional paid test. See `docs/GUIDE_LANGUAGE_REVIEW.md` for
  exact guarded rollout, rollback, cost and real-provider-success evidence.

### Latest-main professor release integrated and reverified without paid traffic
- Fast-forwarded the local release branch to main `5a4636261cf35fb3f353e2681cbf573b9dd901da`.
  Preserved PR #93 (`74fd8c32`) byte-for-byte in `src/dialogue.js` and its tests;
  no teammate branch, PR or public frontend change. All previous AI preparation stays.
- Recorded owner-verified $9.98 credit/project limit, reload off, both pinned
  models permitted, full 5,000 RPM/1M TPM and mini 5,000 RPM/2M TPM. No account
  setting, secret, provider call or production flag was changed.
- Extended confined mocked Chrome checks to native stale-validation correction
  on the same form/proof with consent retained until submission, follow-ups,
  unusual grammar and misspelled verified engineering research under the professor
  policy. Teammate source/tests are untouched; only the test harness was extended.
- Found and fixed a false-positive release-test condition: Windows could reject
  the script at execution-policy level before testing guards. Tests now use a
  process-only RemoteSigned policy, reject SecurityError explicitly, mock all node
  calls, and verify positive $9.98 professor selection and backend-first shutdown.
  No machine/user policy change or real deployment occurs in these tests.
- Production reinspection confirms the same verification-only `c3dec7ab` version,
  both paid flags off, original namespace, three secret names and 116 facts.
  Eight real public rejection checks pass: missing/invalid proof, forbidden origin,
  GET, query, wrong content type, oversized body and invalid preflight. Real-token
  replay/unused-token expiry remain manual Chrome gates with exact private steps.
- Reviewed supported ledger access: production stores its ledger through the DO
  KV API, has no reader, and installed Wrangler has no remote storage-read command.
  Documented Data Studio SQL-only limitation and safe conditional headroom review.
  Exact production reservations/attempts remain unknown; never seed, reset, refund
  or substitute invoice credit for reservation counters. Smoke plus ten worst-case
  local questions needs $3.013700/26 attempts beyond all prior history.
- Validation: 1,108/1,108 full tests, 55/55 Room 116, 144/144 offline expo,
  52/52 release and 64/64 draft evaluations, both frontend builds; native public
  security/replay/persistence/technical tests and professor/expo budget checks;
  confined Chrome validation/research flow; source/credential/preservation and
  runtime dependency audits. NIST/Inria GETs readable; Prusa still fails closed.
- Six profile dry-runs and two exact sealed-upload dry-runs pass, preserving
  Worker SHA-256 `d95970f931d9cfc5bab7e13d7bc960fa5d83e067ace6edb18a401fbc7173f230`.
  Professor $9/$9/80 and original expo $90/$90/600 remain separate, inactive local
  proposals. Safe preparation is committed locally only; no push, deployment,
  paid request, budget change or ledger reservation change.

### Guarded professor-demo profile prepared; production remains verification-only
- Added a separately selected `core-professor-2026-v1` policy: $9 cumulative,
  required daily $9, 80 cumulative/day provider attempts. Original reviewed
  $90/$90/600 expo profile and quality-first pinned full/mini model pair remain
  unchanged. Partial/mixed profiles, lower prices and model aliases fail closed.
- Preserved the global production namespace/object/migration and all historical
  reservations/attempts. Native SQLite checks create actual local reservations,
  then verify restart, shutdown, professor exhaustion and expo promotion without
  seeding/refunding history. Production balances remain unknown, never assumed zero.
- Added guarded PowerShell release/shutdown/promotion commands using the identical
  sealed bundle with `--no-bundle`. Backend-first emergency rollback pins the
  inspected verification-only version and never rolls back durable spending.
- Reconfirmed main `3204659`, production verification-only version `c3dec7ab`,
  paid flags off, three secret names, original namespace and all 116 facts. Actual
  public missing/invalid proofs returned 403 `challenge_required`; native checks
  cover expiry, concurrent reuse and replay after restart. Real-token replay and
  expiry remain explicit manual Chrome gates; no Computer Use is required.
- Prepared a three-question smoke (Room 116 folding, follow-up, misspelled
  Gaussian-splatting technical research with citations), at most $1.092900 and
  six attempts. The $9.06778 full paid acceptance is explicitly excluded from
  the small funded window. Real pinned-model access/quality/latency and posted
  funding remain unverified; no paid request was made.
- Analyzed the unchanged 20-call/IP/minute, six-lease and 45-second browser bounds.
  Ten two-call questions use the entire IP minute allowance; one-chat pacing and
  fresh proofs are documented. Corrected browser-test assumptions about the
  published frontend and supplied hosted-off fixtures only for offline tests.
- Updated event schedule/runbook: December 1, 2 PM Eastern professor demonstration;
  December 2 expo; expected additional funding after 5 PM December 1 is not credit.
- Validation: 1,104/1,104 tests; 55/55 Room 116 checks; 144/144 offline expo,
  52/52 release and 64/64 draft evaluations; both frontend builds; native public,
  verification-only, professor/expo burst, persistence and technical checks;
  technical/disabled/combined-tour/offline-touch headless Chromium modes;
  preservation/credential and runtime dependency audits. All 92 protected working
  files compare unchanged after checkout CRLF normalization; 116 released facts
  and protected source/geometry are untouched. Registry audits: four high-severity
  dev-tool findings, zero production-only and zero Worker-tooling vulnerabilities.
- Six profile dry-runs plus four sealed-upload dry-runs agree on SHA-256
  `d95970f931d9cfc5bab7e13d7bc960fa5d83e067ace6edb18a401fbc7173f230`;
  current source/config/bundle seals pass. Public GET probes still read NIST/Inria,
  but Prusa fails bounded retrieval; no citation-verification bypass is added.
  No push, commit, deployment, paid activation/test, secret change or spending
  setting change occurred. All release actions still require separate approval.

## 2026-11-29

### Source-aware engineering research prepared locally
- Replaced blanket Rutgers-only technical search with separate official Rutgers
  and reviewed engineering-source policies. Local evidence remains first; current
  university facts stay on official Rutgers websites.
- Added deterministic approved equipment anchors and distinct external explanations
  for Room 116/folding and supported technical follow-ups. Preserved all 116 facts,
  scripted NPCs, three environments, protected geometry and navigation.
- Retained consent, safe citation URLs, retrieved-source membership, text-only
  rendering and injection/safety defenses. Added bounded public-source GET evidence
  and an independent strict-schema technical verifier; failures expose no research.
- Retained Turnstile and durable spending/rate/concurrency protections unchanged.
  Proposed full-model evidence checks add $0.096040 per technical turn, for a total
  $0.708740 reservation. No active model, budget, deployment or request flag changed.
- Expanded offline expo evaluation to 72 questions per model (144 cases), added
  adversarial/actual-reservation and native SQLite replay checks, and technical
  browser labels/narration/citations. Public GET probes read NIST/Inria; the tested
  Prusa page failed closed. Real quality, latency and source availability remain gates.
- Updated ordered activation/rollback commands, $90-cap capacity analysis and the
  19-turn plus burst acceptance envelope ($9.06778 / 46 provider attempts maximum).
  No push, deployment, paid request, budget increase or teammate-branch change.
- Validation: 1094/1094 tests, 55/55 Room 116 checks, 144/144 expo comparisons,
  52/52 release and 64/64 draft gates; both frontend builds; native security,
  technical/restart checks; technical/disabled/tour/mobile Chromium modes; three
  identical Worker dry-run bundles; preservation/secret audit and runtime graphs.
  Four development-tool advisories remain; runtime/Worker npm audits report zero.

### One-day expo activation proposal and compatibility preparation
- Superseded the development-only pilot plan with the user's one-day, $100-funded
  expo requirements: proposed $90 cumulative reservations, an equal/redundant daily
  field and 600 provider attempts. No active spending/model/flag setting changed.
- Added an explicitly inactive, fail-closed expo profile supporting pinned GPT-5.4
  local generation/verification plus existing mini Rutgers search. Retained the
  $0.6127 conservative search bound, all 116 facts, canonical routes and defaults.
- Prepared paid-off server-side verification mode, higher bounded expo concurrency,
  shared-IP/global rate controls, longer bounded timeouts, source-sealed proposal
  configs/inspectors and backend-first emergency commands. No ledger reset/refund.
- Added representative 64-question comparisons for both local models (128 offline
  cases), native verification/replay/restart/burst checks and policy regressions.
  Real model quality, account quotas, real widget usability and NVDA remain gates.
- Investigated four dev-tool package findings: none occur in emitted browser/Worker
  graphs; proposed patched versions are verified available but dependencies stay
  unchanged. Documented owner dashboard checks, realistic cost/capacity projections,
  retrieval/canonical-answer limitations and exact later release/rollback steps.
- All work remains local preparation: no push, merge, deployment, activation,
  secret change, spending increase, paid call or teammate-branch operation.
- Validation: 1074/1074 tests, 55/55 Room 116 checks, 128/128 model-pair offline
  evaluations, 52/52 release and 64/64 draft gates, both Pages builds, native
  proof/verification/burst/persistence checks and three proposed Worker dry-runs.
  All three candidate bundles match one local seal; production remains on its
  original disabled code/version. Real model quality and owner quotas are unverified.

### Coordinated public AI activation prepared with both request switches off
- Fetched main `af18e6b`, confirmed its successful Pages deployment and recorded
  the owner's five passed public tour checks. Read-only production inspection
  confirms the disabled Worker, all 116 exact facts, three secret names, original
  production namespace and unchanged $1/day, $2 lifetime, 20-attempt caps.
- Verified account widget hostname/managed/pre-clearance settings. Added local-only
  paired live/off profile preparation, a reversible frontend switch helper and
  guarded inspectors; neither public switch was activated. Secret values and
  tokens are excluded from inspection output.
- Added native public-entry fake-upstream token/replay/restart verification and
  an unchanged-cap two-day acceptance rehearsal, plus an enabled Pages build
  check that leaves tracked source disabled. No model, Worker runtime, fact,
  navigation, portrait, geometry or scripted dialogue changes.
- Documented exact later Pages/Worker activation and backend-first rollback,
  realistic reservation capacity, two attended test windows, optional separately
  approved expansion, and remaining real-widget/provider/accessibility gates.
  Current ledger balances are not exposed by the existing Worker; never assume zero.
- Dependency audits identify four high-severity frontend development-tool packages;
  shipped frontend dependencies and Worker tooling have zero reported advisories.
  No dependency upgrades, push, PR, deployment, secret write or paid request.
- Validation: 1067/1067 tests, 55 Room 116 checks, both Pages builds, 52/52 release
  and 64/64 draft evaluations, five mocked Chrome modes, native security/persistence
  checks, three Worker dry-runs and the integration/credential audit pass. Both
  public Worker bundles exactly match deployed code. Rollback inspection permits
  an inactive newer upload only for the exact verified disabled version/code.

### Actual CORE Guide chat entry and safe offline acceptance fixed
- Separated chat availability from hosted-request activation: the paid-off flag
  previously skipped NPC provider registration, leaving only scripted Continue.
  Normal Guide interactions now offer Ask immediately and a visible Close chat;
  the automatic welcome and all other NPC scripts stay intact.
- Added a strictly loopback/Vite-dev-only approved-fact offline preview with no
  provider transport, credentials, live search or Turnstile token. It retains
  follow-ups and safe clickable sources and is excluded from production output.
- Made disabled backend and public-widget hostname restrictions explicit UI states.
  HTTP 503 guide_disabled is safely distinguished from a missing interface.
- Replaced the previous browser coverage gap with real main registration and NPC
  E/Talk entry checks, native Chrome input/Enter and touch submission, follow-up,
  citations, close and navigation-resume coverage. Added six regression cases.
- Validation: 1063/1063 tests and production build; release/draft evaluations;
  disabled Worker checks and Chrome offline/disabled/mocked-hosted flows.
  All 116 facts, Worker code/security/budgets and teammate assets remain intact.
  No push, merge, Worker deployment, paid call or backend activation.

## 2026-11-28

### Complete latest-main AI integration reviewed locally
- Preserved both AI branches with backup refs and a verified complete-history bundle.
  Refreshed only origin/main; it remains the existing 4b9ffab0 integration base.
  No teammate branch, local main, Worker, secret or durable ledger was changed.
- Audited the complete candidate: 62 protected teammate files match main; Worker
  and knowledge trees match the AI branch; all 116 approved facts and AI controls
  remain intact. Added a metadata-only outgoing-history/path/credential audit and
  three focused regression tests.
- Extended isolated actual-Chrome checks to the combined tour: real three-zone
  assets, welcome/room chooser, 12 NPCs and 176 scripted nodes, then cited mocked
  search, real approved exhibit retrieval and follow-ups. Software rendering is
  not manual visual, touch, hardware-FPS or NVDA acceptance.
- Validation: 1057/1057 combined tests, 1027/1027 untouched AI tests, both builds,
  52/52 approved and 64/64 draft evaluations, three disabled Worker dry-runs,
  native durable persistence/error/cap checks and three mocked browser modes.
- Recorded the user's real production browser CORS success with paid flags off.
  Updated the full integration report and future guarded direct-main push steps.
  A future main push auto-publishes Pages and requires explicit authorization;
  frontend AI stays disabled. No PR, push, merge, deploy or paid request occurred.

### Paid-off public routing and browser connectivity prepared
- Prepared only the production workers.dev exposure toggle in a generated local
  profile; AI/search/previews, account, code, facts, budgets and namespace stay fixed.
  The original route-off rollback config, all tour files and frontend switch are unchanged.
- Added pinned-namespace routed/off inspection, strict config checks and a safe
  disabled HTTP probe. Actual Pages-origin console validation can happen before
  GitHub integration; full real-widget/NPC acceptance remains a later live gate.
- Read-only GitHub main review found no commits beyond integration base `4b9ffab0`.
  No PR is planned: first Cloudflare verification, then reviewed direct integration,
  then public activation. No deploy, paid test, push, merge or teammate worktree change.
- Validation: 1054/1054 tests, build, release evaluations, route/baseline Worker
  dry-runs, native SQLite persistence and paid-off/enabled-mock Chrome modes pass.
  Paid-off Chrome made zero provider/Siteverify calls; real edge test remains pending.

### Public Turnstile key and production secret workflow prepared
- Set the user-supplied public site key; frontend activation remains false. Managed
  widget, Pages hostname and pre-clearance-off settings are recorded from the user.
- Added account-pinned, disabled-first production inspection and hidden secret
  helpers. Writes require current/latest paid-off, route/preview-off state, the
  reviewed public guard, separate namespace and all 116 facts, before and afterward.
  Existing HMAC stays installed; no staging secret or ledger is changed.
- Validation: 1043/1043 tests, build and actual Chrome using the configured public
  key with fake SDK/provider transport pass. Missing/wrong private secrets, unsafe
  deployments and accidental public-key-as-secret input fail closed in regression
  tests. No production deployment, paid requests, secret writes, push or merge.

### Public browser AI prepared after successful protected search
- Carried our verified native-Worker redirect fixes, safe diagnostics and controlled
  test tooling into this existing isolated integration without merging branches.
- Added URL deduplication with retained citation spans, clean prose/links and matching
  narration. Kept the actual Scheduling attribution; no substitute source invented.
- Prepared a separate disabled public Worker with server-verified Turnstile, atomic
  durable proof replay rejection and the existing financial/rate/error controls.
- Mounted a fresh visitor check in the hallway question form using one optional
  dialogue hook. Existing main registration, scripted NPCs, progress, geometry,
  assets and navigation remain unchanged. Synced stale staging config to the
  already-approved route-on/paid-off baseline; Access restrictions remain intact.
- Real Chrome checks at a simulated Pages HTTPS origin pass for preflight/POST,
  CORS denial, clean cited calendar output, local knowledge and follow-ups, using
  only mocked challenge/provider transport. No production deployment or paid test.
  Review `docs/GUIDE_PUBLIC_BROWSER_RELEASE.md` for exact remaining activation gates.
- Validation: 1026/1026 tests, build, 52/52 real-release and 64/64 draft gates,
  public/staging Worker dry-runs, native persistence checks and the actual Chrome
  dialogue/CORS regression pass with fake transport. Bundle-size warning remains.

### Isolated latest-main website integration prepared
- Created our own `codex/ai-guide-launch-integration` worktree from main `4b9ffab0`,
  preserving the original AI branch and every teammate worktree. Reconciled the
  two overlapping UI/test files manually; no merge of main into the AI branch.
- Added the minimal hosted hallway registration, per-question opt-in search and
  safe citation/direction rendering. Preserved current scripts, mobile controls,
  all three environments and progress/completion behavior. Hosted activation is off.
- Integration validation: 951/951 tests, both 52-case real-release and 64-case draft
  evaluations, build and disabled Worker dry-runs. Real-release workerd SQLite
  restart-persistence and cap checks pass with fake HTTP. No paid request/deployment.
  Browser automation could not initialize; actual visual/NVDA acceptance remains.
  Review `docs/GUIDE_FINAL_INTEGRATION.md` for exact diff commands and remaining gates.

### Authorized real knowledge release, including the Room 116 folding machine
- Recorded the user's confirmation of existing faculty/department/team approval;
  audited all 112 original candidates without modifying their draft provenance.
  Released 109 originals plus seven verified additions; consolidated two duplicates
  and withheld one unresolved underwater sensor claim. No invented signatures.
- Included real P3 purpose, mechanism, location, Elsayed advising, applications and
  qualified patent/award history. Kept synthetic folding fixtures out of production.
- Bound the generated 116-fact release, browser catalog and reviewed retrieval
  profile with hashes. Preserved strict core retrieval/ambiguity thresholds and
  synthetic follow-up contracts; checked real context, source links and opt-in search.
- Validation: 924/924 full tests, 52/52 real-release offline evaluation cases,
  64/64 draft-publication gates, production build, both disabled Worker dry-runs
  and actual local workerd SQLite restart persistence. No paid HTTP or deployment.
  See `docs/GUIDE_PRODUCTION_RELEASE.md` for current status and external gates.

### First-release approval packet and remaining launch handoffs
- Selected 20 verified public/tour/NPC-corroborated facts from the existing 112
  proposals, with a human-readable evidence/eligibility/decision packet and a
  schema-valid draft-only subset. All 112 unique facts remain draft; production
  release stays empty. Documented actual human review, metadata/version changes,
  partial approval and the existing paired release packager; no approvals invented.
- Set the existing one-call smoke command to the requested Spring 2027 question
  and record that exact question in its safe artifact. Added fake-transport checks
  for the selected model, Rutgers domains, citation trace/DOM links, monetary
  reservations, deadlines, safe failures and one-attempt enforcement.
- Added exact masked-key commands for a later authorized paid test and an account
  setup handoff for existing Cloudflare tooling, SQLite Durable Objects, secrets,
  CORS, edge controls, limits, activation and rollback. No account login or deployment.
- Re-fetched main `4b9ffab0` read-only and prepared a method-specific proposal for
  the minimum main/dialogue registration, consent and safe citation changes.
  No shared tour file, script, asset, geometry, navigation or collision was edited.
- Validation: 909/909 tests, 64/64 publication/routing checks with zero provider
  calls, production build, both disabled Worker dry-runs and actual local workerd
  persistence checks pass. The unapproved 20-fact candidate is correctly rejected
  by the release packager without creating output. Frontend JS remains byte-identical
  (`33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`).
  Human approval, real search acceptance, account/staging and shared UI/NVDA review
  remain launch gates. No push, merge, paid request or public activation.

### Independent Guide assistant, reviewed-release tooling and local Worker validation
- Fetched/inspected main `4b9ffab0` without merging. Preserved every teammate
  environment, asset, NPC/script, navigation and collision file. Added an exact
  15-script inventory and integration/dependency report; shared main/dialogue
  hookup is deferred under the user's explicit protection rules.
- Added one local-first `/guide-assist` path with per-question web consent,
  freshness routing, official-source search, safe clickable citations and bounded
  local/public follow-up context. Grounded wording is the prepared local/staging
  default; evidence-check failure retains canonical answers. Production activation
  stays off. The independent browser client/page is not installed in the shared tour.
- Preserved the original 59 draft facts; prepared 41 exact script candidates and
  12 independently sourced public candidates: 112 drafts, zero approved real facts.
  Added paired backend/browser release tooling that validates actual approvals
  and cannot promote drafts. External intake originals remain untouched/off-repo.
- Added conservative durable search reservations including two full model-context
  passes and the tool fee, with explicit standard-tier provider requests. Search
  requires the exact reviewed model/pricing;
  disabled staging proposes $1 daily/$2 lifetime reservations. No spend approved.
- Pinned Wrangler 4.169.0 in the separate Worker package. Default/staging dry-runs
  and actual local workerd/SQLite checks pass, including fake cited search, budget
  exhaustion and persistence after runtime restart. Prepared a guarded one-request
  real-search smoke command; only its offline mode was executed.
- Validation: 897/897 automated tests pass, with zero failures/skips/cancellations;
  expanded 64/64 publication/routing checks use zero provider calls. Production
  build passes with the existing bundle warning and identical frontend JS SHA-256
  `33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`.
  Independent preview HTML/JS serves and compiles; browser automation could not
  start even after reset. Visual/NVDA acceptance and real model/search accuracy
  remain unverified. No credentials accessed, paid requests, push, PR or deployment.

## 2026-11-25

### Safe local OpenAI failure diagnostics and timeout classification
- Added opt-in `GUIDE_DIAGNOSTICS=1` server logging of fixed failure categories,
  operation and numeric upstream status only. Provider bodies, exception contents,
  credentials, headers, questions and correlation IDs are excluded. Public errors
  remain generic; diagnostic callback failure cannot affect visitor behavior.
- Preserve runtime operating-limit/invalid-transport distinctions. Correct a
  confirmed handler bug that reported an adapter timeout as provider_unavailable
  when it fired before the outer deadline; it now uses existing provider_timeout.
- Reviewed the exact selected GPT-5.4 mini snapshot, Responses schema/parser and
  bounded settings against official docs. Original upstream cause is not established
  by the reported generic 503. No actual key access or paid API request, model
  switch, relaxed validation, automatic retries, push or deployment.
- Added fake-provider HTTP 400/401/403/404/429/500, network, malformed output,
  credential/limit, timeout, logger-failure/redaction and loopback regressions;
  documented exact safe retry steps. Tour and knowledge remain unchanged.
- Validation: focused provider/handler/bridge group 180/180; full suite 864/864,
  zero failures/skips/cancellations. Production build and whitespace checks pass;
  existing bundle-size warning remains. Production JS is byte-identical to the
  previous build (SHA-256 33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189).

## 2026-11-24

### Separate opt-in Rutgers web search and disabled hosting preparation
- Added a local-only search endpoint and standalone development preview with
  explicit consent, fresh/missing-information policy, one Responses search call,
  official-domain filtering, trace-bound clickable citations and safe failures.
  Web information is labeled separately and cannot write/approve local knowledge.
- Prepared a disabled Cloudflare Worker entry point and empty release manifest,
  exact Pages origin/CORS, backend-only secrets, HMAC client identifiers, bounded
  transport and a transactional shared Durable Object. Durable ingress/provider,
  concurrency, daily and lifetime monetary reservations survive isolate resets.
- Production search and the hosted browser connector remain unactivated. No
  Wrangler installation/runtime acceptance, credential, paid request, push, merge
  or deployment. Added source anchors for the 16 university-backed draft facts;
  professor originals still require independent content/permission review.
- Final validation: 841/841 tests pass with zero failures, skips or cancellations;
  Vite production build and esbuild Worker bundle pass. Frontend JavaScript stays
  byte-identical to 77dfe02 (SHA-256 33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189).
  Protected geometry, navigation, scripts and assets are unchanged. The existing
  frontend bundle-size warning remains; Wrangler/Cloudflare staging is pending.
- Packaging follow-up includes the standalone consent preview. A temporary Vite
  server serves/compiles it without provider calls; rendered-browser QA is pending.

### Opt-in grounded conversational mode with canonical fallback
- Added a server-only grounded answer mode using a separate Responses evidence
  check. Both calls share existing finite quotas; citations and routing remain
  authoritative. Generation/verifier failure retains canonical approved text.
- Added explicit explanation follow-ups and presentation-filler normalization,
  plus streaming body limits for inbound requests and provider response JSON.
  Default canonical behavior and production frontend remain unchanged. Semantic
  verification still needs human/live-model review; no paid requests were made.

### Real-source Guide review corpus and publication-gate evaluations
- Preserved all 41 original professor draft facts and six document references
  byte-for-byte. Prepared 18 public/tour facts, retaining the earlier eight ISE
  proposals and recording exact official URLs, inspected sections and retrieval
  dates. All 59 remain draft/unloaded; no approval or Room 116 mapping is inferred.
- Inventoried 15 dialogue files at fetched main d08a502 without merging or changing
  scripted NPCs or geometry. Added 52 real-source evaluation targets with explicit
  pending human semantic review, factual limitations and publication-gate checks.
- Recorded the user's December 2 deadline in PLAN.md. No push, merge, deployment,
  credentials or paid requests. Knowledge checks 57/57 and production build pass;
  existing bundle-size warning remains.

## 2026-11-17

### Development-only hallway Guide connection to the local OpenAI runtime
- Added explicit `guideLive=1&guideBackend=local` browser opt-in for port 4189;
  mock mode remains the default on 4188. Require a loopback development page and
  reject conflicting/duplicate mode flags and arbitrary endpoints. Production
  still removes the connector and catalogs through the existing compile-time guard.
- Reuse Dialogue, bounded ID-only context, citations, canonical fictional routes,
  cancellation, stale suppression and safe errors. Disclosures distinguish simulated
  provider from real OpenAI API; neither claims approved Rutgers knowledge.
- Add fake-provider loopback and real-Dialogue harness coverage. Document masked
  PowerShell credential setup and the exact live preview URL. No key or paid call.
- Recheck four official Rutgers pages and prepare eight concise public facts in a
  schema-valid draft-only shortlist. No approval, runtime import, new destination,
  private source document, original media, credential or publication is introduced.
- Validation: targeted connector/Dialogue/runtime group 59/59; complete tracked
  suite 731/731 with zero failures, skips or cancellations; production build and
  whitespace checks pass. Production JS remains byte-identical to d954507 and
  a245926 (`33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`).

### Isolated OpenAI runtime and explicit local server opt-in
- Added a server-only runtime factory composing the approved knowledge loader,
  retrieval, unchanged Worker handler and Responses adapter. Configuration injects
  credentials, model, transport, deadline, token bounds and finite provider limits.
- Reserve lifetime, rolling-minute and concurrent provider attempts before HTTP;
  preserve cancellation through credential lookup, fetch and body reading. Return
  fixed failures without credentials, provider bodies, exception causes or logs.
- Keep mock localhost behavior on 4188. An explicit CLI flag plus server enable
  environment variable selects OpenAI on separate loopback port 4189. No mock
  browser URL switches providers. Live mode disables knowledge test controls.
- Add runtime/configuration/loopback regressions with fake provider HTTP only,
  secret-file ignore patterns and runtime documentation. No new dependencies,
  approved knowledge, frontend changes, credential, paid request or deployment.
- Validation: runtime 18/18; complete tracked suite 719/719, zero failures,
  skips or cancellations; production build and whitespace checks pass. Production
  JavaScript remains byte-identical to the a245926 baseline (SHA-256
  `33c534d0a10bf3a795737204af28304a5de6a9d315bb0b1e45ff801d0b23e189`).

## 2026-11-09

### Room-side stop for disallowed D3 exits (local review)
- Added a D3-exit-only conditional stop at local forward 0.40 m: the existing
  0.35 m radius-aware entrance inset plus one configurable 0.05 m clearance.
  The documented entrance reference is room-side of the measured jamb bases;
  exact clearance against the rendered splat still needs browser review.
- Disallowed outward travel stops before the corridor while retaining tangential
  sliding where safe. Jamb clipping cannot creep outward; existing corridor
  starts are not snapped inward. Turning and walking forward releases the stop.
- Shared D3 plane, hallway entry, inward arrival, orientation, spawn values,
  D1 and approved boundary/exclusion geometry remain unchanged.
- Validation: 144 feature tests plus 121 existing navigation, collision, Room 116
  and NPC regressions pass (265/265, zero failures). Production build passes
  with the existing bundle-size warning. Rendered D3 center/edge, backward,
  sideways and turn-to-exit acceptance remains pending. No commit, push or merge.

## 2026-11-08

### Door-facing transitions (local review)
- Added a pure doorway policy at the existing post-collision crossing decision.
  D1/D3 entry and exit now require enabled movement, net W/Up intent, and
  horizontal facing and actual travel within 60 degrees of the destination
  normal; travel must also align with facing. Opposing aliases cancel exactly
  as in the existing controls. Existing metadata supports both X/Z directions.
- Rejected crossings restore only the previous frame's X/Z and never start a
  load. Camera height/orientation, raw crossing detection, loading guard, zone
  data, collision solvers, spawn behavior and approved D3 arrival are unchanged.
- Validation: 138 new policy/production-frame tests and 121 existing navigation,
  Room 116, collision and NPC regressions pass (259/259, zero failures).
  Production build passes with the existing bundle-size warning. Numerical
  tests use stub zone loading; D1/D3 rendered Chrome acceptance remains pending.
  No commit, push or merge.

## 2026-11-03

### Six Room 116 portrait markers (local review)
- Copied Hamza, Max, Elsayed, Rhea, Yulin and Vishan source images unchanged into
  `public/portraits/room116/` and assigned both portrait and markerImage paths to
  P1-P6 in the requested order. The separate Johnny source was not copied.
- Reused the existing circular shader discard/depth behavior. Added opt-in,
  source-pixel square framing for these six marker textures so faces are not
  stretched by differing image proportions; tightly cropped Elsayed uses a green
  background inside the circle. Source files remain untouched and are not edited
  or regenerated. Other guides do not opt into framing and retain their rendering.
- Preserved every position, radius, label, ID, dialogue and tracking/navigation
  behavior. Added asset mapping/framing/circular clipping regression checks and
  updated dialogue integration checks for loaded portraits. Visual Chrome review
  of face framing and source image clarity remains pending; Vishan is 200x200.
- Validation: all 121 relevant tests pass within the full suite (553/557 pass;
  same four documented unrelated failures). Production build passes with the
  existing bundle-size warning. All six copies match their Documents sources
  byte-for-byte and are included unchanged in the production output.

### One-time Room 116 placement accessibility audit (local review)
- Rechecked all six saved placements with the production rotated boundary,
  player-radius/exclusion validator and swept movement solver from D3. Every
  NPC has a reachable nearest-NPC interaction point within its unchanged 2 m
  radius, with 2 cm clearance probes. Per the user's keep-if-interactable rule,
  all original arrays (including Y) remain exactly unchanged; zero corrections.
- Added a read-only, one-time CLI report and saved its full original/corrected
  coordinates, zero movement, reason, accessibility and approach points in
  `docs/ROOM116_NPC_ACCESSIBILITY_REPORT.json`. No tour/editor/frame-loop changes.
- Added tests for valid, outside-wall, excluded, corner, interactable-outside,
  disconnected and distant placements. Grid search proves positive paths, not
  unreachability or a continuous nearest safe projection. Unproven cases are
  flagged for review without speculative relocation. Visual occlusion remains
  a Chrome check; P3's sampled approach is 1.862 m from its marker.
- Validation: all 120 relevant tests pass within the full suite (552/556 pass).
  The same four documented failures remain: three frozen-fixture hash checks
  and the outdated local-guide welcome source assertion. Production build passes
  with the existing bundle-size warning.

### Apply six user-reviewed Room 116 positions (local review)
- Applied the six exact user-supplied position arrays to the existing P1-P6
  entries in `public/zones.json`. Only their position fields changed in zone
  configuration. Dialogue, radii, labels, appearance, editor, geometry, splat
  transforms, other guides and navigation implementation are unchanged.
- Added exact-coordinate/unique-ID/reload checks and swept-grid reachability from
  D3. Updated integration tests to interact from reachable player positions
  rather than assuming players can stand at the marker centre. All six existing
  dialogues are exercised through E, tracker completion, ordering and persistence.
- Placement concerns retained without adjustment: P2/P3 lie beyond the left
  physical room edge, P4 is 0.354 m beyond the far edge, P1 is outside the player
  wall inset, and P6 is in the entrance-right exclusion. All six can be selected
  from reachable positions within their original radii; P3's sampled approach is
  about 1.862 m away (2 m radius). Visual wall/splat occlusion and actual browser
  refresh remain manual Chrome checks. No commit, push or PR.
- Validation: 112 relevant tests pass; production build passes with the existing
  bundle-size warning. Built `dist/zones.json` matches the saved source exactly.

### Interactive Room 116 NPC positioning editor (local review)
- Extended the opt-in development recorder with an O-key/native-dialog editor
  for P1-P6. Camera-based Place Here/Place 1 m Ahead, 10 cm facing-relative nudges
  and independent height buttons move actual NPC markers and their shared zone
  positions immediately. P6 can be placed from null; no splat raycasting is used.
- Added selected/all restore and downloadable/copyable JSON exports containing
  all six IDs, proposed positions and original positions. Drafts survive editor
  closing and room changes in memory; reload discards them. Export does not write
  repository files or change completion storage. Production coordinates remain.
- Panel pauses controls/E, releases pointer lock, uses native modal keyboard
  navigation and closes with Escape. Existing P recorder remains available.
  Dialogue, tracking, room navigation, geometry, alignment and other guides stay
  unchanged. Manual Chrome placement/keyboard/download acceptance remains pending.
- Validation: all 111 relevant tests pass; production build passes with the
  existing bundle-size warning. Editor UI/export strings are absent from the
  production bundle. Automated coverage includes actual sprite/data updates,
  P6 placement/removal, E dialogue, exports/originals, room re-entry and controls.

### Room 116 visual placement review workflow (local review)
- Updated positioning documentation to accept screenshot-based estimates for
  agent-applied placement, without requiring user coordinate entry. Preserved
  the original coordinate table as the rollback baseline.
- Repository inspection found no equipment screenshots or saved camera views
  locating the six requested targets. All positions remain unchanged, including
  unplaced P6; visual references are needed before defensible estimates.
- Validation: 109 relevant tests pass; production build passes with the existing
  bundle-size warning. No runtime changes in this visual-review documentation step.

### Sixth Room 116 project stop and measurement workflow (local review)
- Added Project 6 / P6 for the user-identified Cobot stop with the same neutral
  placeholder script. Existing tracker, completion persistence/reset and checklist
  order now include six studio stops and 12 total conversations.
- Left P1-P5 coordinates unchanged. P6 explicitly has no measured position yet;
  marker creation skips unplaced entries, and existing guidance returns no arrow
  for them. P6 becomes visible/interactable and follows P5 once measured.
- Documented all six equipment targets, preserved coordinates and the P recorder
  workflow. The recorder remains unchanged: camera position/heading only, without
  selecting/moving markers or measuring equipment surfaces. Exact equipment
  placement awaits user measurements and Chrome review. No commit, push or PR.
- Validation: all 109 relevant dialogue/tracker, NPC guidance/rendering, room
  navigation, positioning-recorder and approved Room 116 geometry tests pass.
  Production build passes with the existing bundle-size warning. P6 placement
  coverage uses a synthetic test coordinate, never a production measurement.

### Room 116 Tour Progress and ordered guidance (local review)
- Removed `availability: "coming-soon"` from the five existing Room 116 NPC
  entries. That flag excluded them from required registration, terminal dialogue
  completion and guidance. The existing tracker now counts 11 conversations,
  including Project 1-5 under Project Studio - Room 116.
- Reused existing completion callbacks, localStorage, duplicate protection, Reset
  Progress and room-local checklist ordering. Positions, radii, temporary scripts,
  visuals, positioning tools, approved geometry and AI Guide code are unchanged.
- Updated integration/regression coverage for all five completions, counts/status,
  ordered and out-of-order guidance, replay, persistence, room changes, reset and
  early Escape. Chrome visual/manual acceptance remains pending. No commit,
  push, merge or PR.
- Validation: all 108 relevant tracking/guidance/navigation/Room 116 tests pass
  within the full suite (540/544 passing). The four previously recorded failures
  remain: three fixture byte-hash checks and the outdated local-guide welcome
  source assertion. Production build passes with the existing bundle-size warning.

## 2026-11-02

### Room 116 project placeholders (local review)
- Added five provisional P1–P5 canvas-badge NPCs inside the approved Room 116
  walking boundary, with separate placeholder dialogue files and no project claims.
- Added shared `availability: "coming-soon"` handling: placeholders appear in Tour
  Progress but cannot earn completion credit, increase required counts or become
  room-local guidance targets. Existing NPC behavior and saved progress remain.
- Added an opt-in, development-only `?debugRoom116NPCs=1` P-key world-coordinate
  and heading recorder, scoped to Room 116. Instructions live in
  `docs/ROOM116_NPC_POSITIONING.md`. Geometry, transitions, splats, and existing
  printing-room NPC data/rendering remain unchanged. Physical project alignment
  and browser visual acceptance are pending; no commit, push or PR.

### AI interaction scope and documentation synchronization
- Recorded the faculty-directed scope (Dr. Jafari): the three environments only, plus AI interaction. One AI guide NPC answers typed questions and aims to be the single source of tour information. It **supplements** the scripted NPCs and does not replace them. Hamza and Vishan lead it (#47). Open decisions are listed in the new `docs/PLAN.md` 2026-11-02 addendum: backend/provider, real knowledge, placement/reach, and the G4 feature freeze. None is decided here.
- Corrected statements that were no longer true, verified against full git history. PRs #46, #48, #59, #61, #70–#75 and #78–#80 are merged (2026-10-30 to 2026-11-01), as are #82, #84 and #85 (2026-11-02). The earlier same-day entries below, which say "no commit, push or PR", describe their checkpoints; #82 and #84 were merged afterward. Merging does not by itself record their pending manual browser acceptance.
- `AGENTS.md`, `DESIGN.md`, `README.md`, `docs/PLAN.md`, `docs/ONBOARDING.md` and `docs/STORY.md` now describe the merged offline AI pipeline (synthetic knowledge, fake provider, development-only preview, excluded from production builds). `DESIGN.md` §3.4 marker scaling now matches `src/npc.js` (distance-based 0.32–0.65) and PR #85's J1–J3 badges. The "no backend" decision is marked under review, not changed, and "no backend" is removed from PLAN §8's definition of done.
- Added a dated status note to each `docs/GUIDE_*.md` stage handoff, and replaced stage-worktree paths (`C:\dev\rutgers-tour-pr69-*`) with the repository root.
- Fixed one stale test assertion in `test/guide-hallway-local.test.js`. It required the exact pre-PR #82 welcome call; it now still requires `allowQuestionProvider: false` but permits PR #82's added `initialWelcome` option. No application code changed.
- Validation (Linux, Node 22): full tracked suite 541/541 passing; production build passes with the existing bundle-size warning; the built `dist/` contains no localhost-guide code. Windows checkouts still show three frozen-fixture hash failures caused by CRLF line endings.

### Room-local checklist-ordered NPC guidance (corrected after manual review)
- Changed the NPC direction indicator to use only the first unfinished entry under the current room in Tour Progress, through `getNextUnfinishedNpcInZone(zoneId)`. The global checklist still displays all zones and completion status; saved progress, out-of-order conversations and Reset Progress use the same existing completion state.
- Kept E interaction proximity-based. Being near another guide no longer redirects or hides the checklist arrow; entering the target's interaction radius hides it in favor of the existing prompt.
- Removed cross-zone NPC routing. NPC directions are always hidden in the hallway, in rooms without NPCs and once all current-room NPCs are completed. Leaving a room clears its indicator immediately; returning resumes that room's first unfinished guide. Future Room 116 NPCs use their own room's checklist order.
- Preserved PR #82 manual destination priority and room-selection implementation, welcome, unrestricted E interaction, NPC data, dialogue, assets and transitions. Reused only its camera-yaw math for NPC arrows. Updated regression coverage for zone filtering, ordering, persistence/reset, transitions and room-navigation priority. Manual browser acceptance of this correction remains pending; no commit, push or PR.
- Validation: production build passes with the existing bundle-size warning; full suite reports 534/538 passing, including all NPC/room-navigation/Room 116 checks. The same four unrelated failures remain: three fixture byte-hash tests affected by Windows CRLF checkout and the local-guide source assertion expecting the pre-PR #82 welcome call. Those tests and fixtures remain unchanged.

### Optional hallway room navigation (Issue #81; local review)
- Added room selection after the automatic CORE Guide welcome reaches its ending and closes, independently of saved tracker completion. Early dismissal and manual guide reopening do not trigger it.
- Added camera-relative directions using configured hallway transitions and room labels: corridor alignment first, doorway second. Arrival ends guidance; entering another room pauses the arrow until returning to the hallway.
- Added an optional Choose a room control, Change/Cancel actions, and Just Explore. The native modal contains keyboard focus and pauses movement; destination routing suppresses the unvisited-NPC arrow while preserving NPC interaction.
- Preserved zone data, splats, collision, Room 116 arrival/boundaries, dialogue text, tracker and narration. Automated route/lifecycle/welcome and regression checks accompany this change; manual browser acceptance remains pending. No commit, push or publication.

## 2026-10-31

### Room 116 regression suite added to deployment CI (Issue #68)
- Added one cross-platform `npm test` command that explicitly runs all three tracked Room 116 files and their 55 regression checks.
- Changed the Pages workflow to validate pull requests targeting `main` as well as pushes to `main`; tests run before the production build, and deployment depends on that validation.
- Kept pull-request runs non-deploying and documented the automated coverage and remaining manual browser, performance, screen-reader and visual checks. A remote nonproduction Actions run still requires a later push/PR and is not claimed by this local work session.

### In-zone unvisited guide indicator (Issue #15)
- Added a small camera-relative HUD pointer to the nearest unfinished guide in the current zone, using the existing tracker completion state and configured tracker labels.
- The pointer yields to the existing proximity prompt and dialogue, advances after a guide is completed, disappears when no unfinished current-zone guide remains, and returns when progress is reset.
- Preserved guide coordinates, interaction radii, marker scaling, E-key behavior, dialogue, automatic hallway welcome, zone transitions and Room 116 geometry. Cold first-time-user observation remains required before Issue #15 can close.

## 2026-10-30

### PR #46 discoverability review corrections
- Shortened the control hint to describe floating guide markers, including portraits and badge fallbacks. WASD, mouse-look and Escape instructions remain.
- Preserved Vishan's distance-scaling implementation, NPC positions/radii and image fallback. Added eight focused headless checks for hint, scaling, selection, images and dialogue gating.
- The user confirmed Chrome visual acceptance of near/far markers, doors/signs, narrow-window hint readability and WASD/mouse/E/Esc behavior on the corrected PR preview before merging #46.

### Final three-environment scope and documentation synchronization

- Confirmed the current cohort's deliverable as **hallway, printing-room and project-studio (Room 116)** only. Machine Shop and Computer Lab are excluded for this team; earlier capture/reconstruction research, story concepts and schedules remain as clearly labeled future-cohort/history material. See issues #49/#55/#32.
- Synchronized current startup, assets, D1/D3, NPC counts, approved Room 116 oriented solver/exclusions and printing-room AABB descriptions across the project guides. Current priorities are Room 116 NPCs (#56), Vishan's interactive guide (#47), then three-zone visual quality/performance. Dates and original gate evidence are preserved; G2's still-open GitHub status is distinguished from recorded acceptance.
- Recorded the completed release: Room 116 feature `bc0b62323b2ecb881e5c17039a8223c297914e1e`, integrated main `b2a18e5d8cb840c7a37226871f4cc412542b17a3`, user-reported **41/41 pre-integration** and **14/14 post-integration Chrome approvals**, **55/55 tracked tests**, **10/10 ignored local equipment probes**, **8/8 ignored local integration probes**, and a successful production build. [Pages run 40986520793](https://github.com/JL42R/rutgers-tour/actions/runs/40986520793) completed successfully for b2a18e5.
- Kept unfinished work explicit: studio NPCs (#56), standalone unmerged PRs #46/#48/#59/#61 and Johnny's AI TEST prototype (#47), missing Vishan image (#67), regression tests absent from CI (#68), permanent printing equipment boxes (#66), content approvals (#20), actual NVDA failure (#33), and planned quality/SH/performance measurements (#8/#23/#24/#25/#34). No production defect is resolved by these documentation edits.
- Historical entries below describe their original checkpoints. Later release acceptance/publication above supersedes earlier “manual walkthrough/publication pending” notes without rewriting those records. This documentation branch is local review work only; no commit, push or deployment is authorized in Phase 3A.

### PR #59 conversation-memory review corrections

- Validate matcher results against unique verified topics and matching approved specialist/topic/zone records within the three-zone scope; revalidate follow-up context and reject malformed input without retaining visitor transcripts.
- Add real matcher/memory integration tests; retain the 32 author tests with complete synthetic knowledge fixtures. These standalone modules are not wired into the live NPC interface and do not add generative AI or a backend.

## 2026-10-29

### Room 116 integrated with latest main locally
- Integrated upstream main `ae252293` into the Room 116 feature branch. Retained both main.js
  imports/wiring and both changelog histories; preserved printing-room equipment tools,
  placeholder alignment, Vishan placement and all approved Room 116 data.
- The integrated code passes all **55** permanent Room 116 tests, **10** equipment compatibility
  checks against working-tree modules, and **8** additional local startup/welcome/progress,
  dialogue/NPC and equipment-persistence probes: **73/73**, zero failures. DOM probes use stubs;
  they do not establish browser rendering or pointer-lock acceptance.
- Production build passes with the existing large-bundle warning. Startup remains hallway;
  the combined application still requires the user's manual walkthrough before publishing.

### Room 116 final manual acceptance and local integration preparation
- Recorded the user's completed Chrome checks: Stage 7 **8/8**, Stage 8B **11/11**,
  Stage 9B **13/13**, and Stage 10 **9/9** — **41/41 manual checks passed**.
- These approvals cover the Room 116 implementation before upstream reconciliation.
  Integrated automated results are recorded above; a new combined manual walkthrough remains required.
- Retained the approved PLY/transform, bidirectional D3, oriented walking rectangle, yellow/orange
  exclusions, hallway sign and D3-only 0.60 m inward arrival with its small lateral safety adjustment.
  Room 116-to-hallway returns preserve their existing crossing position and camera orientation.
- Room 116 NPCs, dialogue and interactive information are deferred to another teammate.

### Room 116 Stage 10 hallway sign and inward arrival
- Recorded the user's confirmation that all 13 Stage 9B manual Chrome checks passed.
- Added one hallway PROJECT STUDIO — ROOM 116 entrance sign at the verified D3 jamb midpoint,
  facing hallway -X. Reused the existing 1.20 × 0.42 m white/red sign renderer and typography;
  the original printing-room sign and renderer are unchanged.
- Added a D3-context-only arrival target at local forward 0.60 m. Preserved camera height,
  yaw and pitch; retained local lateral position except for a maximum 11.1 mm leftward edge
  correction that keeps a direct backward path within D3's existing safe Z interval.
- All 55 tests pass, including 84,810 actual-context entry/return crossings, 1,028 landing/return
  samples and repeated D3/D1 routes. Build passes with the existing large-bundle warning.
- All Stage 8B/9B collision geometry/code, transforms and PLYs are unchanged. The user subsequently
  confirmed all nine Stage 10 Chrome checks passed, including sign visibility and arrival feel.

### Room 116 Stage 9B approved invisible exclusions
- Implemented the user's visually approved final Stage 9A draft as two Room 116-only local
  rectangles: entrance-right forward 0–1.9 m / left 0.3–4.236812761805356 m, and right-wall
  strip forward 1.9–11.049 m / left 0–1.2192 m. No geometry was resized or moved.
- Extended the oriented solver with swept disk contacts against finite faces/rounded corners,
  one shared 0.35 m radius, union behavior at the junction and simultaneous-contact sliding.
  Normal gameplay has no debug meshes; hallway/printing-room AABBs and D1/D3 are unchanged.
- All 42 tests pass: the original 20 Stage 8B groups plus 22 Stage 9B groups, including 84,810
  updated-runtime D3 crossings, repeated D3/D1 routes, corridor widths, corners and no tunneling.
  The conservative 10.026 mm D3 margin stays positive without any new physical safety inset.
- Production build passes with the existing large-bundle warning. Normal port 5175 starts in
  hallway; the user subsequently confirmed all 13 Stage 9B Chrome movement/visibility checks passed.

### Room 116 Stage 9A entrance-table survey and local preview
- Recorded the user's approval of Stage 8B: all 11 manual browser checks passed.
- Inspected decoded RGB projections of the entrance-right rectangular object. Prepared an
  explicitly unapproved table estimate and a 1.2192 m right-wall strip beginning at its
  estimated back edge, not at the entrance threshold. Object identity and edges need confirmation.
- Added an ignored, adjustable survey preview under tmp/room116-stage9 on strict port 5178,
  with colored guides, local draft saving/readback, connection and D3 clearance calculations.
  The preview uses existing Spark/ZoneManager; it does not override zones.json.
- No application source/configuration, approved boundaries, transitions, transforms or PLYs
  changed. New exclusions remain OFF. Existing 20 boundary tests and production build pass;
  the new preview's actual Chrome rendering remains unverified by the agent.

### Room 116 Stage 8B oriented walking rectangle
- Implemented the explicitly authorized Room 116-only 6.0960 × 11.0490 m invisible boundary
  from the verified Stage 8 corners, using continuous plane sweeps and tangential sliding.
- Preserved D3 with a doorway corridor using its existing radius-safe range and transition;
  no camera teleport, extra inset, arbitrary hallway margin or stepped AABB joints.
- Added explicit studio walkingBoundary data, a small dedicated module and minimal controls/main
  routing. Exported the existing radius constant; the legacy AABB resolver is unchanged.
- All 20 test groups pass, including 100 simulated D3 crossings, 20 D1 crossings, portal edges,
  corner exits, previous AABB traps and randomized probes. Build passes; actual post-8B browser
  movement/rendering remains unverified and requires the documented walkthrough.
- Preserved all prior zone data/transforms, PLYs, welcome/progress, and other-zone collisions.
  No equipment, NPC, sign, rendering/dependency or deployment work was included.

### Room 116 Stage 8 boundary feasibility; working connection preserved
- Recorded the user's confirmation that all eight Stage 7 Chrome checks passed.
- Calculated the approved 6.0960 by 11.0490 m footprint from the converted right-wall point,
  verified threshold and approved room basis; documented exact world corners and radius clearance.
- Rejected a conservative world-axis enclosure: up to 20.78 cm side inset and a trapped D3 entry.
  Stepped side-wall trials with 6/12/24 boxes per side also trap diagonal sliding at artificial
  joints using the actual resolver, despite smaller geometric error and continuous expanded walls.
- Stopped before applying boundaries as requested when AABB approximation is inadequate.
  Application configuration/source, assets, D1/D3 and hallway startup are unchanged. A room-only
  oriented-boundary extension or explicit approximation acceptance remains a separate decision.

### Room 116 Stage 7 manual doorway registration and D3 connection
- Preserved all eight original clicks and backed them up locally; swapped only the two room
  inside-jamb labels in a derived mapping, per the user's screen-left/right clarification.
- Applied a proper rigid horizontal fit: -91.07746 degrees world-Y adjustment, 11.76 mm jamb
  residuals and a 1.19 mm independent threshold check. Retained uniform scale, leveling and Y origin.
- Opened only D3 across the two positive-X hallway collision segments and added reciprocal
  X crossings with a radius-safe center range. Preserved D1, both end caps, existing features,
  all PLYs and application source. Restored hallway startup.
- Build and numerical collision/movement checks pass, including simulated D3/D1 round trips.
  Browser welcome, progress, visual registration and rendered transitions remain unverified.
  No custom walking boundaries, equipment collisions, signs or NPCs were added.

## 2026-10-28

### Room 116 Stage 6 corrected door references and targeted verification tool
- Superseded Stage 5's reversed A/B interpretation: A is the 6 ft 2 in (1.8796 m) moving-door
  opening; B is 13 ft 6 in (4.1148 m) from the finished right wall to the outside right frame
  corner, not an inside jamb. Corrected the current integration notes and conditional clearance.
- Targeted the hallway frame pair near Z = 16.09/17.97 and room raw X = -0.273/+0.049;
  widths agree approximately, but inside-jamb/threshold identity is still unverified.
- Added an ignored local landmark-capture view on port 5176 using the existing application
  systems. It saves reference-floor picks and camera coordinates without production source or
  zone changes. Browser/manual verification remains pending; no D3 opening or transition added.
- Retained the 6.0960 by 11.0490 m future right-wall-anchored strip, scale, leveling, startup,
  all assets and existing hallway/printing-room behavior. No walking boundaries were implemented.

### Room 116 Stage 5 doorway analysis and walking-width revision
- Accepted the user's identification of the last positive-X opening toward the printing-room
  end as the D3 search target; Candidate 4 is the strongest match, but its exact moving-door
  jambs and threshold remain unverified.
- Corrected A/B units following the user's clarification: 13 ft 6 in = 4.1148 m, and 6 ft 2 in
  = 1.8796 m. The discrepancy with the reconstructed brown-door envelope remains unresolved;
  no scale adjustment or substitute clear width was applied. Stage 6 corrects the reversed A/B
  labels and endpoints used in that interpretation; its width-discrepancy claim is superseded.
- Replaced the planned 15-foot width with **20 ft (6.0960 m)**, retaining the 36 ft 3 in
  (11.0490 m) depth and finished-right-wall anchor. Recorded conditional 0.35 m radius clearance.
- Preserved all runtime configuration, isolated inspection startup, splats and existing features.
  No D3 transition, hallway opening, walking boundary or upstream integration was implemented.

### Room 116 references confirmed; D3 placement remains unverified
- Recorded confirmed visible-ceiling height, finished-wall width, threshold-to-back-wall length,
  brown-door hallway connection and inward raw +Y direction.
- Preserved uniform scale, leveling and runtime placement. Calculated an unapplied heading
  composition but did not assign a hallway doorway or cut an opening.
- Documented the future 4.5720 m by 11.0490 m walking strip anchored to the finished right wall;
  no strip boundaries or equipment collisions were implemented.
- Corrected current inspection instructions to the actual temporary `project-studio` start on
  ordinary Vite port 5175. Runtime code, hallway/D1 data, startup and PLY assets were unchanged
  during this stage. No upstream integration was performed.

## 2026-10-27

### Project Studio Room 116 added for isolated inspection
- Verified the unchanged 68,849,656-byte `project-studio.compressed.ply`: 1,123,473 Gaussians,
  4,389 chunks, SH band 3, and the supplied SHA-256. Spark 2.1.0's installed PLY reader decoded
  all Gaussian and SH records without non-finite attributes; browser rendering remains unverified.
- Added an unconnected `project-studio` zone with geometry-derived trial leveling and height-based
  uniform scale. `docs/ROOM116_INTEGRATION.md` records the evidence, competing scale estimates,
  trial values and missing D3 alignment information. Calibration is not final.
- Retained hallway startup and both existing zone configurations. No D3 wall opening, transitions,
  signs, movement boundaries, equipment collisions or NPCs were authored.
### Provisional equipment box workflow (Issue #12)
- Added a debug-only editor to turn pairs of P snapshots into editable drafts,
  preview orange AABBs, download drafts/samples, and save applied drafts locally.
- Added explicit draft-collision testing with spawn/doorway clearance and sampled
  floor-plan checks for NPC and exit access. Production collision is untouched.
- No verified equipment measurements were found; production equipment boxes await
  physical/visual calibration. Preserved local Vishan and all previous debug work.

### Provisional Vishan placement (Issue #12)
- Moved only Vishan's marker to `[-0.90, 1.80, 0.372]`, inside the printing-room
  walls opposite Johnny. Workstation alignment awaits visual inspection; dialogue,
  portrait, interaction radius, other NPCs, collisions, and debug tools are unchanged.

### Printing-room placeholder alignment (Issue #12, Stage 2)
- Corrected preview floor X/Z dimensions and centre from the existing wall inner
  faces; fitted the rectangular grid to those bounds without moving wall meshes.
- Added `?debugEquipment&equipmentPlaceholder` for printing-room-only preview.
  Production placeholder remains false; real splat transforms and all collision,
  NPC, dialogue, transition, and control data remain unchanged.

### Equipment mapping preparation (Issue #12)
- Added opt-in `?debugEquipment`: P logs printing-room world coordinates and yaw,
  and existing collision boxes appear as cyan overlays. Dialogue/editable fields
  suppress snapshots; normal visits do not install the shortcut.
- Documented the aligned axes, placeholder-floor mismatch, survey inventory, and
  existing Vishan marker reachability concern in `docs/EQUIPMENT_MAPPING.md`.
- No equipment boxes, wall edits, or alignment changes were made.

## 2026-10-21

### Hallway start direction finalized (Issue #52)
- Retained the hallway spawn at `[0, 0, 0]` and added `spawnYaw: 180`, which starts the visitor
  facing positive Z toward the 3D Printing Room without changing camera pitch or other zones.
- Moved the CORE Guide marker from `[0, 1.6, 3]` to `[0, 1.6, -3]`, behind the initial view but
  centered and reachable in the hallway. The automatic welcome and normal E interaction are preserved.
- Removed the temporary Stage A P-key camera snapshot tool and documented the final placement.

## 2026-09-29

### Zone list fixed; G2 passed (Issue #28)
- Added `docs/ZONES.md` and the schematic `docs/img/first-floor-zones.svg`: the definition of
  "every expected zone" at G3. Five zones: `hallway` (hub), `printing-room`, `machine-shop`,
  `project-studio`, and `computer-lab` (optional fifth zone, first on the `PLAN.md` §7 cut ladder).
- Doorways: D1 printing room on the −x wall (wired); D2 machine shop, D3 project studio, and D4
  computer lab all on the +x wall, all inside the captured hallway. Their z ranges are measured
  from the hallway splat at G3 wiring, as D1 was.
- G2 marked passed in `PLAN.md` §3 and §4. Non-gate issues re-milestoned: #17, #23, and #30 to G3;
  #31 closed on the evidence of the Sep 22 `ns-export`.

### Dialogue keyboard accessibility implemented; NVDA verification pending
- Contained Tab and Shift+Tab navigation within enabled, visible dialogue controls while preserving
  native Enter/Space activation, number-key choices, and Escape-to-close behavior.
- Restored focus to a valid previous target after dialogue closes, with the labeled `#app` 3D-tour
  region as a programmatically focusable fallback that does not automatically reacquire pointer lock.
- Connected the dialog to its current text with `aria-describedby` and made the existing polite live
  region atomic so dialogue-node updates expose one coherent message to assistive technology.
- Visible-browser keyboard testing passed for focus wrapping and restoration, Enter, Space, number
  shortcuts, Escape, narration controls, multi-step dialogue, movement afterward, and pointer-lock
  release/reacquisition behavior.
- **NVDA verification remains pending, so Issue #33 stays open.** Nonvisual NPC discoverability was
  not changed here and remains separate work in Issue #15.

## 2026-09-24

### Hallway integrated and connected to the printing room
- Integrated the 19,617,110-byte hallway Compressed PLY. Runtime calibration used the measured
  128 ft length, 6 ft 4 in standard width, 10 ft 4 in standard ceiling, 8 ft 8 in widened end,
  and 12 ft 11 in taller end section to level, scale, and place the hallway through `zones.json`.
- Authored and browser-validated hallway collision boundaries, including full-width caps that
  prevent walking beyond both captured ends into empty space.
- Aligned the printing-room doorway between the two independent reconstructions and rigidly
  transformed the room's collision boxes, NPC positions, and spawn with its world placement.
- Added automatic directional hallway↔printing-room transitions that preserve player position
  and view direction, with outgoing splat and NPC resources disposed during repeated switches.
- Added data-driven doorway guidance signs and disabled both collision debug overlays after
  visual and movement validation.

## 2026-09-23

### Repository status and documentation reconciled
- Reconciled repository documentation with the merged NPC and GitHub Pages deployment state;
  corrected `AGENTS.md`, `README.md`, and the obsolete `.MOV` warning in the capture protocol.
- No architecture or runtime behavior changed.
- Identified two unresolved NPC asset/content inconsistencies: the missing Vishan portrait asset
  and duplicate Bambu dialogue filename. Issue-board cleanup is still required separately.

## 2026-09-22

### Hallway captured, processed, and trained (Issue #27, #30)
- **Capture:** 11:25.66 video, 3840×2160, 30 fps, H.264 High, `yuv420p`/`bt709` (SDR, no DOVI),
  ~45 Mbps. Note: 4K/30 H.264, not the 4K/60 HEVC the printing room used — cause unknown, ask
  Hamza before assuming a setting. Stored locally at `~/work/captures/hallway/<name>`; original on
  Google Drive.
- **COLMAP** (`ns-process-data`, `--matching-method sequential`, `--num-frames-target 720`):
  Nerfstudio samples every `floor(20568/720)=28`th frame, so it overshoots the target — 735
  extracted, ~0.93s apart (the printing room's 450→452 was the same overshoot behavior).
  **684/735 registered — 93.06%.**
- Missing frames scattered, not contiguous: 127, 144–145, 151, 153–157, 267–268, 280–283,
  386–392, 499–502, 596–602, 610–611, 618–623, 726–735. Weakest stretches: 596–623 (15 of 28
  lost, ~9:15–9:41) and 144–157 (8 of 14 lost, ~2:13–2:26). 726–735 is the tail of the clip.
- Stage timings: extraction 4m42s, features 11m01s, matching 131m07s, bundle adjustment 21m32s,
  refine intrinsics 1m54s. **Total wall 170m26s, user 1819m (~10.7x parallel).**
- **vs. the Sep 9 printing room:** 1.63× the frames cost 1.25× total time and 1.17× matching
  time — well under the 1.46×→5.6× figure recorded from the earlier 309-vs-452 comparison. That
  comparison mixed matching method and footage quality along with frame count, so it was never a
  clean measurement of frame count alone; today's runs share both matching method and roughly
  comparable footage, and the result is a much smaller time cost per added frame. See the
  capture-protocol and SETUP_TRAINING corrections below.
- Confirmed: `~/.local/share/nerfstudio/` does not exist after two sequential-matching runs —
  sequential matching does not fetch or use a vocab tree. The pipeline has no internet dependency.
- **Training** (splatfacto, 30k iterations): ~43 ms/iter, ~12 M rays/s (printing room: ~23 ms,
  ~22 M). ~20 min wall. Output at `outputs/hallway-proc/splatfacto/2026-09-22_181026/`.
- Raw PLY exported to `~/work/exports/hallway/` and uploaded to Google Drive for the team.
- **PENDING:** Gaussian count, PLY size, viewer inspection result, `sparse/` model count,
  SuperSplat compressed export, alignment to the hallway reference frame (#27). Nothing from
  this session is committed to the repo or wired into `zones.json` yet.

### GitHub Pages deployment live and verified (Issue #11, PR #40)
- Added `.github/workflows/deploy.yml`; pushes and merges to `main` now run the Vite production build
  and publish `dist/` to https://jl42r.github.io/rutgers-tour/ through GitHub Pages.
- The deployed page, `zones.json`, and 62,132,080-byte compressed printing-room PLY return HTTP 200.
  The raw uncompressed PLY is not in the repository or deployment. The deployed scene loaded and
  rendered all 1,013,854 splats successfully.
- Manual public-site testing on a non-Johnny Windows machine over normal Wi-Fi reached a usable room
  in approximately 12 seconds. WASD, mouse-look, pointer lock/Esc release, collision, boundary
  sliding, and the disabled cyan collision overlay all behaved as expected, with no major visual
  problems observed.
- Chrome and Edge have deployment test coverage. Firefox is still unverified; Safari is still
  unverified and requires an Apple device. Known non-blocking observations are a missing
  `favicon.ico` request and a Three.js shader warning.

## 2026-09-21

### Printing-room collision debug overlay disabled and manually verified (Issue #26)
- Changed the printing room's `debugCollision` setting from `true` to `false`, so the translucent
  cyan collision wireframes are no longer enabled for public/deployment use.
- Collision AABBs and runtime behavior are unchanged, and the reusable debug rendering support
  remains available in `src/zones.js` for future zone authoring.
- Manual browser testing confirmed that the splat loads without the overlay while normal movement,
  collision blocking, and sliding along collision boundaries continue to work.

### Dialogue audio narration implemented and manually verified (Issue #14)
- Added opt-in Web Speech API narration for the currently displayed dialogue text. Advancing or
  closing dialogue cancels speech, disabling narration stops it immediately, and the On/Off setting
  persists while dialogue is closed and reopened during the page session.
- Audible narration was manually verified in normal Chrome through the existing dialogue system,
  using a temporary browser-only fixture because production NPC placement is not yet integrated.
  The fixture did not change repository files, and full NPC-triggered end-to-end testing is not claimed.
- This completes the audio-narration scope of Issue #14 only. Broader accessibility work remains in
  Issue #33, including focus behavior, keyboard-only verification, screen-reader testing, and
  pointer-lock accessibility limitations; none of those items is claimed complete here.

## 2026-09-17

### Docs synced, gates rewritten, board rebuilt (PR #22, merged as f32f882)
No code or pipeline changes — the docs described blockers already solved and a scope we'd moved past.

- **Zone 1 is the printing room**, official, not a test capture. Compressed PLY ships in the repo,
  so a fresh clone renders it — the "download from Drive" steps are gone from all five docs.
- **Scope: 4–5 zones, star topology.** The hallway is the hub and the shared reference frame:
  every transition is hallway↔room, and it is aligned before anything is positioned against it.
- **Gates now each measure one thing** — G3 breadth (every zone primitive), G4 depth (every surviving
  zone finished), G5 the stranger test. Cuts are taken at the Oct 9 G3 review; milestones match §3.
- **Unmaintained checklists deleted** (PLAN.md §4, AGENTS.md status block) — both had drifted into
  describing a project we weren't running. GitHub Issues is the task-level record.
- **`.gitignore`:** added `*.MOV`/`*.mov`; generalized the splat negation to `!public/splats/*.compressed.ply`,
  which had named one file — the next zone would have been silently ignored. Removed `demo-guide.json`.

### Board rebuilt — 14 issues opened, #23–#36
#23 SH bands · #24 FPS baseline · #25 cleanup regression · #26 debugCollision · #27 hallway align ·
#28 zone list · #29 testers · #30 frame count · #31 venv patch · #32 primitive checklist · #33 a11y
· #34 performance · #35 demo prep · #36 push local NPC work

**Three decisions left open on purpose, each now an issue rather than a guess in a doc:** the SH
band standard (#23 — blocks every zone export), the `ns-process-data` frame target (#30 — 250 vs
the 450 that worked), and the cleanup quality regression (#25 — cause undiagnosed).

## 2026-09-15

### Compressed PLY works — delivery format resolved (012a723)
The `.spz` blocker is resolved on the load side. SuperSplat's **Compressed PLY** export loads in
Spark 2.1.0, so the format question from #8 is answered; `.spz` stays dead (SuperSplat writes v4,
no released Spark decoder reads it) and is not worth revisiting unless PR #332 lands.

- `public/splats/printing-room-updated.compressed.ply` committed at **62,132,080 bytes**
  (1,013,854 splats, SH bands 3). First splat file ever to enter the repo.
- `.gitignore` gained a negation past the blanket `*.ply` rule. (As originally written it matched
  one filename only; generalized to a pattern on 2026-09-17.)
- `zones.json` switched the printing room to the compressed file. Alignment, collision, and spawn
  settings were preserved unchanged.
- Spark LOD enabled: `lod: true` on the `SplatMesh`, `lodSplatCount: 500000` on the
  `SparkRenderer`.
- Renderer pixel ratio pinned to `1`, down from `Math.min(devicePixelRatio, 2)`. This is a real
  tradeoff, not a pure win: on a HiDPI display the scene now renders at 1x and looks softer, in
  exchange for a large fill-rate saving.

### Still over budget
62 MB misses the < 50 MB target. SH is ~74% of the file, so band selection is the lever — band 1
projects to ~26 MB, band 0 to ~16.5 MB. Neither has been exported or looked at yet. #8 stays open
for the size problem rather than the format problem.

### SuperSplat cleanup skipped — it made quality worse
The team cleaned the printing room in SuperSplat and observed visual quality **decreasing**
against the uncleaned export, so the shipped file has no cleanup applied. **Cause never
diagnosed.** Until someone does, treat cleanup as a change requiring an A/B look in the browser
rather than an automatic improvement, and do not rely on it to hit the size budget.

## 2026-09-14

### Printing-room alignment completed
- Tape-measured room: 40.8 × 14.3 × 10.8 ft = 12.43584 × 4.35864 × 3.29184 m.
- Independent analysis parsed 1,013,854 splats from the original PLY. The long axis is approximately raw Z, width raw X, and upward raw -Y. Fitted raw dimensions: length ≈ 4.3077, width ≈ 1.6839, height ≈ 1.1445 units.
- Length and height measurements were used to derive a uniform scale of `2.881555849683783`.
- Final browser-verified runtime transform in `public/zones.json`: `origin: [-0.4239378102298068, 0.074344140921842, 3.17070150997874]`, `rotation: [180, 91.78889410373753, 0]`, `scale: 2.881555849683783`.
- Four collision boundary walls now use the measured physical room dimensions. Temporary `debugCollision: true` support draws a translucent cyan wireframe over the real splat; collision still uses only the AABB data.
- `npm run build` passes.

### Next work
- Measure an FPS/load-time baseline, then test SuperSplat Compressed PLY for delivery. The raw PLY remains approximately 240 MB and outside Git.

## 2026-09-09

### G1 passed — full pipeline validated end to end
Capture -> ffmpeg -> COLMAP -> splatfacto (RTX 5060) -> ns-export -> SuperSplat ->
.ply -> Vite -> Spark -> rendering and walkable. Validated first on a deliberately
poor apartment capture, then on the real printing-room capture.

### Printing room captured and trained
- 7:16, 4K/60, HEVC, yuv420p/bt709, 48 Mbps, no HDR
- COLMAP registered 451 of 452 frames (99.78%), using --num-frames-target 450
  --matching-method sequential
- 135m53s wall, 1712m CPU (~12.6x parallelism). Feature matching alone was 112 of 136
  minutes and is CUDA-accelerable
- Trained at the full 30000-iteration default, ~23 ms/iteration, ~22 M rays/sec
- Exported .ply: 240 MB
- Room measured by tape: 40.8 x 14.3 x 10.8 ft = 12.44 x 4.36 x 3.29 m

### BLOCKER: splat files cannot be committed at current size
GitHub blocks pushes containing files over 100 MB. At 240 MB the printing-room .ply
cannot enter the repo at all, so *.ply stays in .gitignore and splat files are shared
through Google Drive until compression is solved (#8). This also blocks static
hosting — visitors download a zone before they can walk it.

### Spark rejects SuperSplat .spz
SuperSplat v3.0.0-alpha's .spz export (6.0 MB, 13x compression) fails in Spark with
"Worker error: Invalid gzip header". SuperSplat reads the same file back fine, so it is
not corrupt — Spark's decompressor does not recognise this .spz variant. Uncompressed
.ply is the workaround and the cause of the size blocker above.

### Rotation and scale moved into the zone schema
Orientation correction is now config in zones.json rather than baked into the splat
file (#7). Baking required re-exporting 240 MB per attempt, which blocked parallel
work. rotation is Euler degrees, scale is a uniform multiplier. This supersedes rather
than resolves the earlier open question of whether SuperSplat bakes transforms into
its export — that was never tested, and now doesn't matter, since the correction lives
in zones.json instead of the exported file.

### Fixed silent splat load failure in src/zones.js
new SplatMesh({ url }) returns before its fetch completes, so load errors landed
outside the try block and the catch never fired. Now awaits mesh.initialized, logs
success, and falls back to the placeholder on failure. This fix is what surfaced the
gzip error above — the same failure was completely silent before it.

### Capture protocol validated by measurement
Registration across three captures: 0.63% (HDR on) -> 18.45% (HDR off, 4K/30, dim
evening light) -> 99.78% (4K/60, exposure locked, slow pace, lab lighting).

### Environment fixes
- Ubuntu 24.04 has no python3.11 package; requires the deadsnakes PPA
- PyTorch 2.6+ flipped torch.load's weights_only default, which BLOCKS ns-export.
  Patched in eval_utils.py. This patch lives inside the venv, is not version
  controlled, and must be reapplied if the venv is rebuilt
- gsplat JIT-compiles CUDA kernels on first GPU use. That compile was killed at
  MAX_JOBS=4 because WSL2 allocates only about half of host RAM. Fixed with MAX_JOBS=2
  and a .wslconfig raising WSL2 to 12 GB with 4 GB swap
- sm_120 execution confirmed: PyTorch 2.11.0+cu128 reports (12, 0)

### Still open
- Printing-room splat renders but is not correctly positioned; rotation, scale, and
  floor offset not yet derived (#6)
- The rotation/scale schema change (#7) is committed but NOT YET VERIFIED IN THE APP —
  no page load has confirmed that a non-zero rotation actually moves the splat
- 240 MB per zone is above the 50 MB target and above GitHub's hard limit (#8).
  Cheapest untested lever is SuperSplat's SH Bands export setting, currently 3
- Cleanup (floaters, cropping) skipped on the printing-room splat
- Static hosting never tested
