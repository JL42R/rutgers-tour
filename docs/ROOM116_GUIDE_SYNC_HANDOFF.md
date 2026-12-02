# Room 116 CORE Guide synchronization handoff

Prepared against NPC commit `29eee783783239126e3131fe964f3b04cb84af8f`.
The scripted tour's `public/zones.json` and `public/dialogue/room116-project-*.json`
are the source of truth for the finalized NPC presentation. The AI Guide's
production knowledge requires its own review and approval before publication.

| Marker | Scripted guide and project | Stable NPC ID / dialogue filename stem |
| --- | --- | --- |
| P1 | Max Powers — Tennis and Golf Ball Collectors | `room116-project-2` |
| P2 | Dr. Elsayed — Continuous Folding Machine | `room116-project-3` |
| P3 | Dr. Hoang Pham — CARLA Driving Simulator | `room116-project-4` |
| P4 | Dr. Zhimin Xi — Boston Dynamics Spot | `room116-project-1` |
| P5 | Yulin Li — MEshape 3D Scanner | `room116-project-5` |
| P6 | Dr. Tuğrul Özel — Collaborative Robotics | `room116-project-6` |

Keep the internal IDs and filenames. A number in an ID is not necessarily the
visible marker number. These assignments do not establish project ownership.

## Active knowledge and routing corrections

- `worker/knowledge/approved.v1.json`: `fact-script-room116-project-2-golf-intro`,
  `-golf-rake`, `-golf-drive`, and `-golf-path` call Max's guide P2; it is P1.
  `fact-script-room116-project-3-start` and `fact-folding-room116-location` call
  Elsayed's guide P3; it is P2. Preserve their stable IDs, verified content,
  source links, and qualifications while reviewing corrected wording.
- In the same file, `fact-room116-confirmed-projects` uses both old numbers and
  describes P1/P4/P5/P6 as placeholders. Replace or retire that claim through
  review. Until additions are approved, a non-exhaustive overview can retain
  the already approved Max and Elsayed descriptions without asserting the
  remaining guides are placeholders.
- The `room116-project-3` specialist name and `project-studio`
  `canonicalDirections` identify Elsayed as P3. Correct these to P2 through
  the approved route review. `src/guide-browser-release.json` repeats the old
  name, specialist route and zone direction; regenerate it from the matching
  approved release, rather than editing the generated artifact by hand.
- The active source `source-current-tour-content` describes `P2/P3 dialogues`;
  clarify that these refer to stable filenames, and update evidence references
  as reviewed. The paired browser source metadata is generated from it.
- `worker/knowledge/approved.profile.v1.json` binds aliases, facts, sources and
  the overview to the release version. Review its affected relationships,
  qualification pairs, source locations and version with the new corpus. IDs
  such as `script-room116-project-2` remain stable identifiers, not P labels.

The current active corpus does not identify the four newly finalized guides as
the old placeholder identities; its main identity problem is omission plus the
false placeholder overview. The final scripts identify Pham, Xi, Li and Özel.
Do not carry forward the superseded Yousefian P6 draft as the current identity.

The existing Max collector facts and Elsayed folding facts, including their
limitations, remain candidates for retention. In particular, do not turn the
withheld underwater-sensor claim into approved knowledge, imply measured results,
or claim Elsayed built the exhibit. Check each proposed changed claim against
its existing approval and current source.

## Additions and review

For the four newly finalized dialogues, prepare draft source, topic and atomic
fact records tied to exact dialogue nodes and the stable IDs above. Add specialist
or route records only where their precise relationships and direction wording
are reviewed. The scripted dialogue is evidence of what the tour says, not
automatic approval for every AI answer or proof of equipment ownership. Obtain
the responsible equipment/domain owner's review for capabilities and mappings,
and the appropriate person's or team's approval for specialist expertise.
Keep access, safety and operating claims unsupported unless separately reviewed.

Follow `docs/GUIDE_KNOWLEDGE_INTAKE.md`: identify sources and accountable
reviewers; record draft and in-review decisions; obtain explicit approval of
exact wording and routes with reviewer, date and durable issue/PR reference;
increment changed record versions and use a new, never-published knowledge
version. The mock administration helper and schema validation do not prove
human approval. Historical review records and synthetic fixtures are not live
knowledge and must not be rewritten to imply retroactive approval.

## Release and validation

Coordinate with Hamza and Vishan and the Worker owner. The existing
`dev/build-guide-production-release.js` is a historical, fixed curation builder:
it requires a particular old `origin/main` and branch, embeds old text and prior
approval, and writes release files. Do not rerun it as-is for this update.
`dev/prepare-guide-release.js` packages a genuinely reviewed production corpus
into a new `tmp` directory; it does not grant approval. Prepare and review the
matching retrieval profile, browser catalog, release manifest and hashes as
well. `worker/src/production-guide.js` checks the configured release version;
the browser validates the response version and catalog. Confirm the deployed
state and plan compatible browser/Worker cutover, including rollback, with the
Worker owner. No Worker deployment, budget change or paid request is authorized
by this handoff.

Publishing the NPC frontend alone is technically possible but not recommended
as a clean public release: the current Guide can call P1/P2 by their old numbers,
direct visitors to Elsayed at P3, and call finalized guides placeholders. If a
separate frontend rollout is unavoidable, the team must explicitly accept or
mitigate that visitor-facing inconsistency; do not assume a browser-only change
updates the separately deployed Worker. A new Worker catalog paired with an old
browser catalog can also fail version or response validation.

Recommended order: (1) review and approve the narrow numbering, overview and
route corrections; (2) separately approve any new dialogue-derived knowledge;
(3) generate and review matching versioned artifacts and profile; (4) run offline
tests with fake transports and a production build; (5) obtain normal code review
and explicit Worker-owner deployment authorization; (6) coordinate the browser
and Worker rollout, verify versions and visitor behavior, and retain a reviewed
rollback. Real-model acceptance and paid testing require separate authorization.

Update `test/guide-local-overview.test.js` and
`test/guide-production-release.test.js`, which currently assert old placeholder
wording and P3 directions. Add regression coverage for all six visible labels
versus stable IDs, corrected overview and routes, retained collector/folding
facts and qualifications, unsupported questions, source and profile joins, and
matching browser/Worker versions. Preserve explicitly fictional adversarial
fixtures as fiction. Run the tracked Node suite, `npm.cmd test`, and
`npm.cmd run build` after implementation.

The dialogue UI displays the current scripted guide, but `src/dialogue.js` calls
the hosted provider with the question and consent, not the current NPC/zone;
`src/guide-hosted-client.js` sends conversation context, not the active stop.
Do not assume a question like “what is this?” carries stop identity to the
Worker. Stop-aware requests are a separate contract and behavior change requiring
validation and Guide-team review.
