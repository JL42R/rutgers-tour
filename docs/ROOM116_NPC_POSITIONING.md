# Room 116 NPC positioning

All six guides count in Tour Progress (12 conversations overall). Guidance follows
visible P1 through P6, skipping completed stops. The user-approved editor export
is saved in `public/zones.json` and loads without editor mode:

| Marker | Guide | Stable ID | Position [x, y, z] |
| --- | --- | --- | --- |
| P1 | Max Powers | `room116-project-2` | [5.494041800093888, 1.65, 15.514646759904485] |
| P2 | Dr. Elsayed | `room116-project-3` | [10.817052145679297, 1.65, 15.187573950030131] |
| P3 | Dr. Hoang Pham | `room116-project-4` | [12.791565538453803, 1.65, 17.22390431058653] |
| P4 | Dr. Zhimin Xi | `room116-project-1` | [12.809301118915126, 1.65, 18.508485432130648] |
| P5 | Yulin Li | `room116-project-5` | [11.359993907018975, 1.75, 20.47323220715301] |
| P6 | Dr. Tuğrul Özel | `room116-project-6` | [2.9601283961821645, 1.65, 19.289295604117655] |

All six have reachable interaction points in the solver audit. The 2 m radii
overlap for P2/P3, P2/P4, P3/P4, P3/P5 and P4/P5. In particular, P3/P4 are
1.285 m apart horizontally; inspect directional targeting and visual occlusion
in Chrome. The solver audit does not prove visual visibility.

## Placement targets and archived original coordinates

This historical table records the original editor baseline and old placement
cues. Its project numbers are stable internal IDs, not current marker numbers.

| NPC | Target | Original position before saved placement [x, y, z] |
| --- | --- | --- |
| `room116-project-1` | Soccer Ball Machine: robotic machine with green components | [4.205036, 1.65, 20.228586] |
| `room116-project-2` | Small Trailer Movement System: metal frame with overhead rail | [4.261449, 1.65, 17.229117] |
| `room116-project-3` | Folding Machine: larger machine on the red frame | [7.204505, 1.65, 20.285] |
| `room116-project-4` | Car Simulator: monitor and racing seat | [7.260919, 1.65, 17.285531] |
| `room116-project-5` | 3D Scanner and Printer: setup near green hanging panel and tall vertical machine | [10.232182, 1.65, 18.841679] |
| `room116-project-6` | Cobots: two blue arms on the worktable with computers and red chairs; above equipment, not chairs | Unmeasured (`null`) |

## One-time accessibility check

Run `node dev/room116-npc-placement-audit.js` in PowerShell to print each NPC's
original/corrected arrays, movement distance, reason and reachable approach point.
The older saved `docs/ROOM116_NPC_ACCESSIBILITY_REPORT.json` is historical and
does not describe the current coordinates; use the command for current results.

All six saved markers are accessible under the keep-if-interactable rule, so no
coordinate correction is necessary. A marker can be outside the player walking
region if a reachable player position is within its existing interaction radius.
The check uses the actual rotated boundary, radius, exclusions and sweep solver;
interaction points pass 2 cm clearance probes. It also checks nearest-NPC selection
so overlapping radii do not make a different guide receive E.

This tool is read-only and never runs in the tour. The 10 cm grid establishes
reachable paths for positive results; missing paths require manual review and do
not prove the continuous area is inaccessible. It does not implement a nearest
projection/automatic relocation for other hypothetical placements. No such
relocation was needed for these six. It does not establish visual visibility
through walls or splats; keep checking that in Chrome.

## Interactive placement (no coordinate entry)

The previous tool only logged camera coordinates with P. The development-only
editor now moves the actual NPC sprites and shared interaction/guidance positions.
It uses camera position and yaw, never raycasts against Gaussian splats.

1. Run `npm.cmd run dev` in PowerShell.
2. Open the URL Vite prints with `?debugRoom116NPCs=1`, for example
   `http://localhost:5173/?debugRoom116NPCs=1`.
3. Finish/close the welcome and enter Room 116 normally. Walk near the desired
   project and face the intended marker location.
4. Press **O** to open the editor and release the mouse. Alternatively, press
   Escape to release pointer lock, then click **Position Room 116 NPCs (O)**.
5. Select the desired guide. Click **Place 1 m Ahead**. Its real
   marker immediately moves one metre ahead of your current facing direction,
   initially at eye height. **Place Here** instead uses your standing location.
6. Click **Forward / Back / Left / Right** to move the marker by 10 cm per click,
   relative to the direction you faced when opening the panel. Click **Higher**
   or **Lower** to change height independently by 10 cm. Aim above the equipment
   without covering it. No numeric input is required.
7. Click **Walk / Close (Esc)** or press Escape. Click the 3D view to resume
   mouse-look. Walk around to check alignment and E interaction. The moved marker
   stays in place. Face another direction and press O for nudges from that view.
8. Click **Save Positions** to download `room116-npc-positions.json`. Saving
   exports all six entries together, so repeat after further changes. **Copy
   Positions** copies the same JSON; if clipboard permission fails, the read-only
   export is selected so Ctrl+C works.
9. Repeat for the other guides. If a future draft has a null position, either
   Place button creates its actual interactive sprite.
10. Send the final downloaded JSON to Codex after visual review. Codex can apply
    each entry's `position` to its matching NPC ID in `public/zones.json`.

**Save Positions downloads a file; it does not write project files.** All edits
remain live in the current tour session, including after leaving and returning
to Room 116. Refreshing or restarting loses those live edits, so download before
refreshing. Existing completion progress continues using its normal localStorage.
The export includes `originalPosition` for every NPC, allowing review and rollback.
**Restore Selected** restores one original; **Restore All** restores all six.
If a session starts with a null position, restoring it removes that marker again. Closing the editor alone
does not undo anything. The table above preserves the earlier placement baseline for reference. Restore
buttons use positions loaded at the start of the current session, now the saved
user-reviewed coordinates.

The panel is a native modal with Tab/Shift+Tab focus navigation and native button
activation. Walking and E interaction pause while it is open. Close it to inspect
from other angles or test dialogue. The editor appears only in Room 116 with the
exact opt-in query value `1`, and is omitted from production builds. Other rooms,
NPCs and geometry are untouched. P still logs the original camera-coordinate
record to the console as an optional diagnostic; it is not needed for placement.

The saved coordinates are covered by `test/room116-npc-positions.test.js`.

Each guide has a scripted dialogue file keyed by its stable NPC ID. Preserve the
IDs and file paths to retain saved completion and room-local checklist order.

Validate after editing positions:

```powershell
node --test test/dialogue-local.integration.test.js test/npc-discoverability.test.js test/npc-guidance.test.js test/room-navigation.test.js test/room116-npc-debug.test.js test/room116-npc-positions.test.js tests/room116-boundary.test.js tests/room116-exclusions.test.js tests/room116-entry.test.js
npm.cmd run build
```

Browser rendering and physical project alignment require manual review.
