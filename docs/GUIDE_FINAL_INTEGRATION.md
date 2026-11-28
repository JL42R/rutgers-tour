# Final local integration review — November 28, 2026

The user's continuation handoff authorized minimal shared UI integration and
preferred a new worktree from latest main. No teammate branch/worktree was edited.
The original AI branch remains `codex/ai-live-development`. Our integration is
`codex/ai-guide-launch-integration`, based on main
`4b9ffab0c10e64b024be8e491f98ecc541e9126b`, in:

`C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration`

The AI changes were carried over by explicit file copy after checking both sides'
changed-file lists. The two overlapping files, main and its dialogue integration
test, were reconciled manually; no main merge/rebase/cherry-pick into the AI branch
occurred. The test patch refused to apply cleanly, so its single additional test
was appended without replacing main's newer P2/P3/touch cases.

## Shared UI changes

| File | Change |
| --- | --- |
| `src/main.js` | Register the hosted provider only on `hallway-guide`, behind the trusted disabled switch. Preserve automatic scripted welcome. Carry over the already-tested loopback-only development connector guard and prevent it replacing a hosted provider. |
| `src/dialogue.js` | Optional provider button label, unchecked per-question search checkbox, optional consent argument and safe structured renderer after existing stale-result checks. Preserve scripted completion, narration/focus, cancellation and return controls. |

The new AI-owned `src/guide-hallway-hosted.js` adapts the existing validated client
to the existing provider interface. Approved local and live web responses have
distinct labels and safe DOM source links. Canonical directions are displayed and
included in narration. No generated HTML or model-provided route is used.

`src/guide-hosted-config.js` includes the paired generated browser catalog and
keeps **enabled false, endpoint null**. No URL flag or visitor input can activate
the hosted provider. Enabling it requires an approved, accepted HTTPS staging
endpoint and a reviewed frontend build. Backend flags are also still disabled.

All `public/` scripts, portraits, splats, zone data and geometry are unchanged from
main, as are controls/mobile navigation, collision, NPC selection, Room 116
boundaries/exclusions/arrival, room navigation and Tour Progress. Package/lockfiles
for the static tour are unchanged. Worker tooling remains in its existing separate
package. Frozen synthetic evidence uses the exact existing Git bytes; three LF
attributes prevent the known Windows checkout hash artifact without data changes.

## Review commands — read-only

```powershell
Set-Location C:\dev\rutgers-tour-ai-live\tmp\guide-launch-integration
git diff origin/main...HEAD -- src/main.js src/dialogue.js src/guide-hallway-hosted.js src/guide-hosted-config.js
git diff --stat origin/main...HEAD
git diff --exit-code origin/main -- public index.html src/controls.js src/npc.js src/collision.js src/zones.js src/touch-navigation.js src/room-navigation.js src/interaction-tracker.js 'src/room116-*.js'
```

The complete diff also carries the isolated branch's existing AI implementation,
knowledge release, tests and documentation. It is larger than the two-file UI
hookup; review that hookup separately with the first command. Nothing was pushed
and no PR was created.

## Validation and remaining launch gates

- **951/951 integration tests**, including current main's scripted NPC/mobile cases and five actual-dialogue hosted-provider tests with fake transport.
- **52/52** existing real-release evaluation cases; **64/64** negative draft-publication cases. No real provider calls.
- Production build passes with the existing large-bundle warning. Both disabled Worker dry-runs pass.
- Actual local workerd + SQLite passes with the real approved folding exhibit, simulated cited search, budget exhaustion and persistence across restart. The synthetic check also passes separately.
- The pinned Worker installation reports no dependency audit vulnerabilities.

Browser automation failed to initialize in this Windows environment. The DOM
harness is not a visual browser/NVDA test. Actual NVDA/Chrome announcements remain
an open acceptance requirement in [#33](https://github.com/JL42R/rutgers-tour/issues/33)
and [#47](https://github.com/JL42R/rutgers-tour/issues/47), inspected read-only.
Real touch/pointer-lock/visual and hosted CORS acceptance remain manual/staging work.

Still required: one explicitly authorized paid web-search test, exact staging
hostname/account and personal login, backend secrets and account edge controls,
reviewed staging deployment/activation, browser/NVDA acceptance, and explicit
authorization to push/create a PR/merge/publish. Source-content authorization is
already recorded; no second faculty permission process is requested.

For rollback after an authorized deployment, disable the browser switch and both
Worker flags, redeploy the reviewed versions and retain the same durable namespace
and spending history. `GUIDE_ANSWER_MODE=canonical` separately disables paraphrases.
