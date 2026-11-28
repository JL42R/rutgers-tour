# Real knowledge release — November 28, 2026

This supersedes earlier empty-release and pending-faculty-review statements.
The [authorization record](GUIDE_PUBLICATION_AUTHORIZATION.md) records the user's
confirmation of prior approvals. No signatures or prior approval dates were
invented. Public deployment and paid testing remain unexecuted separate steps.

| Decision | Facts |
| --- | ---: |
| Approved original candidates | 109 |
| Consolidated duplicates | 2 |
| Withheld factual conflict | 1 |
| Original candidates audited | 112 |
| Additional verified real facts | 7 |
| **Total approved release** | **116** |

The withheld claim is P2's underwater sensor description: the historical report
limits its ultrasonic sensors. Neither source establishes identical builds or
submerged sensing performance. This needs factual reconciliation, not another
permission review. The original 112 drafts remain unchanged as provenance.
Synthetic fixtures are not release inputs. No credentials, private contacts, raw
documents or new photographs were imported.

Every original decision is in `knowledge/guide-publication-audit.v1.json`.
`worker/knowledge/approved.v1.json` is the production snapshot;
`approved.profile.v1.json` supplies the existing bounded retrieval system with
reviewed aliases, exact source bindings and reinforcing qualification pairs.
`src/guide-browser-release.json` is its matching ID/source catalog, not the full
factual corpus. The release manifest binds their exact byte hashes.

## The real Room 116 folding machine

| Answer | Evidence and qualification |
| --- | --- |
| Purpose | P3 `concept`: automate forming a flat sheet into a repeating folded pattern. |
| Principle | P3 `process`/`continuous`: sheet feed, guiding rollers, forming components and repeated folds as material advances. |
| Material/quality | P3 `heating`/`alignment`/`measure`: heating depends on material; consistent feed matters; accuracy/rate/waste are proposed measures, not measured exhibit results. |
| Location | User's physical confirmation plus current main's Room 116 `project-studio`, Dr. Elsayed's P3 marker. No placement/geometry changes. |
| Elsayed connection | P3 `advising`/`connection`: advised student projects using the machine; does not claim he built this particular machine. Rutgers confirms sheet-folding research. |
| Applications | Related Rutgers patent describes packaging and lightweight sandwich-structure cores; not every application demonstrated by this exhibit. |
| History | Related patent US 7,758,487 B2, July 20, 2010; not the exhibit build date. Rutgers separately lists Elsayed's 2011 Edison Award for **7,115,089 B2**. These patent numbers are not interchangeable. |

Sources: [immutable P3 dialogue](https://github.com/JL42R/rutgers-tour/blob/4b9ffab0c10e64b024be8e491f98ecc541e9126b/public/dialogue/room116-project-3.json),
[Rutgers faculty profile](https://ise.rutgers.edu/elsayed-elsayed),
[related patent](https://patents.google.com/patent/US7758487B2/en).
There is no verified exhibit build date, blanket operating permission, or evidence
for fictional paper hinges, silver arrows or an imaginary workshop.

## Reproduce the authorized release and checks

Run in PowerShell on `codex/ai-live-development`:

```powershell
Set-Location C:\dev\rutgers-tour-ai-live
node dev/build-guide-production-release.js
node --test test/guide-production-release.test.js
node dev/evaluate-guide-production.js
node dev/evaluate-guide-assistant.js
node dev/check-guide-workerd.js --released
node dev/prepare-guide-release.js worker/knowledge/approved.v1.json tmp/guide-release-reviewed-116
```

The fixed curation builder is tied to inspected main and recorded authorization;
it is not an HTTP approval endpoint. Existing schema/approved-only validators
check every join. The last command requires a fresh output directory and creates
paired artifacts and a summary; it never approves incoming drafts.

All 52 existing evaluation cases pass against the real release with fake HTTP.
The separate 64-case evaluation still checks that the unchanged draft corpus
cannot answer or spend. These do not establish real-model semantic accuracy.
The primary full suite passes **924/924**, with production build, both disabled
Worker dry-runs and local workerd SQLite restart-persistence checks passing.
The pre-existing Vite large-bundle warning remains.

## Remaining external launch steps

1. Authorize exactly one paid search using [the masked-key commands](GUIDE_ONE_SEARCH_TEST.md), then inspect real citations and billed usage.
2. Supply the staging hostname/account, sign in personally, configure secrets and edge controls using [the staging handoff](GUIDE_STAGING_SETUP.md).
3. Review actual hostname/configuration/costs before authorizing deployment. Both Worker flags and the browser activation switch remain off.
4. Review [the completed isolated latest-main integration](GUIDE_FINAL_INTEGRATION.md), then complete real browser/NVDA, touch/navigation and hosted CORS acceptance before an authorized merge/public launch.
