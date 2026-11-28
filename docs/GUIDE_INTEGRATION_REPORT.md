# AI Guide integration review — November 28, 2026

This is an inspection report, not an integration or approval. All work stays in
`C:\dev\rutgers-tour-ai-live` on `codex/ai-live-development`. Starting AI commit:
`546feffd80d35fd8c1824b04ab2a396a0d3065c6`. Fetched main:
`4b9ffab0c10e64b024be8e491f98ecc541e9126b`. Common ancestor:
`a245926f93f4aac491667862ab37b0efae2b2843`. At the start, AI had seven unique commits
and main had eight. No merge, rebase, cherry-pick, push, PR or deployment occurred.
No other branch/worktree was edited. Fetch updated only the remote-tracking ref.

## Team changes inspected

| Main change | Relevant content | Required integration review |
| --- | --- | --- |
| PR #89, `4fc6ffe` / merge `7f2ec29` | P2 is Max Powers, discussing tennis and underwater golf collectors. P3 is Dr. Elsayed, discussing continuous folding. | Preserve exact identities and technical distinctions. Scripts are evidence candidates, not AI fact approval or proof of a historical exhibit mapping. |
| PR #90, `52fcc67` / merge `7f77aba` | Printing-room scripts use Dr. Ahmed Aziz Ezzat, Johnny Lago, Hamza Eskombaji, Rhea Sridhar and Vishan Budhan. New `aziz.jpeg`; associated zone presentation changes. | Preserve names, portraits and scripted behavior. AI drafts point to immutable script nodes, without replacing teammate files. |
| PR #91, `d24adc3` / merge `d08a502` | Directional NPC targeting and interaction tracking. | Shared main/dialogue/NPC interfaces must be reviewed before registering any hosted provider. |
| PR #92, `d921664` / merge `4b9ffab` | Touch joystick, camera and NPC controls; hallway control wording changes. | Review mobile focus, opening/closing the Guide and touch controls with teammates. |

`knowledge/guide-main-integration.review.v1.json` records all 15 script files,
node IDs, text hashes and names at that exact main. Eight dialogue files differ
from this isolated worktree. The earlier November 24 inventory is preserved.

Main changes since the common ancestor include `index.html`, `public/zones.json`,
the eight scripts, `public/portraits/aziz.jpeg`, and `src/main.js`, `controls.js`,
`dialogue.js`, `npc.js`, `door-transition-policy.js`, `room116-door-stop.js`, plus
new `movement-input.js` and `touch-navigation.js` and their tests. This stage did
not copy or modify any of those files. The approved splats, transforms, geometry,
boundaries, exclusions, D1/D3, tracker and existing scripted conversations stay intact.

## Stopped dependency: shared tour hookup

The independent implementation is in `src/guide-hosted-client.js`, with disabled
build configuration in `src/guide-hosted-config.js`, and a working standalone
development page at `dev/guide-assistant.html`. It supports validated local
responses, separately labeled web responses, consent, clickable source links,
context, cancellation, stale suppression and reset.

Installing it into the actual NPC requires teammate-owned `src/main.js` and
`src/dialogue.js`: main currently registers only a development provider inside
`import.meta.env.DEV`; Dialogue currently renders a provider's response using
`textContent`. Its provider API supplies no per-question web consent or clickable
source rendering. These shared changes were deliberately not made under the
user's protection rules. No claim is made that the public tour has a hosted Guide.

In a separately authorized integration stage, review a small adapter for the
existing hallway guide, add consent and safe citation rendering to the shared
dialogue UI, and register it using a generated browser release and a fixed,
approved Worker endpoint. Preserve scripted choices and all tracker/mobile/focus
behavior. Do not change NPC placements, scripts or calibrated geometry merely to
make AI integration convenient. Merge conflicts cannot be assessed as resolved
because no integration was attempted.

## Content dependencies

The inspected [#20 discussion](https://github.com/JL42R/rutgers-tour/issues/20)
explicitly separates working scripts from subject-matter/identity approval.
[#56](https://github.com/JL42R/rutgers-tour/issues/56) still requests verified
project content and permissions. Neither thread supplies a new factual release
approval. Preserve the scripts and obtain approval for AI reuse of exact facts.

Specific review flags:

- The historical golf report cautions about prototype ultrasonic sensors under
  water; P2 describes underwater sensing. Preserve proposal versus demonstrated
  capability and do not invent pond testing, waterproofing performance or approval.
- P2's collector locations do not prove which historical archive describes the
  exact exhibited object. Relative left/right directions are viewpoint-dependent
  and were not converted into AI routes.
- [Ezzat's directory](https://ise.rutgers.edu/ahmed-aziz-ezzat) and a later
  [2026 grant article](https://www.ise.rutgers.edu/news/soe-professors-awarded-2026-rutgers-global-grants)
  use different ranks. The new public fact covers expertise, not a guessed rank.
- [Elsayed's directory](https://ise.rutgers.edu/elsayed-elsayed) supports his
  listed expertise; it does not establish machine-specific authorship or the
  script's award attribution. No award fact was promoted.
- [Max Powers' directory](https://soe.rutgers.edu/staff-directory/max-powers)
  supports his listed role. Public directories do not establish portrait/identity
  permission. Student biographies and equipment capabilities still need review.
- The manufacturer X1E page could not be retrieved in this session. Its technical
  script claims remain drafts; retrieval failure is not corroboration.

See `GUIDE_RELEASE_REVIEW.md` for the corpus, checks and publication sequence.
