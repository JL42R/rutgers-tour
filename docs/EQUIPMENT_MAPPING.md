# Printing-room equipment mapping (active tracker #66; original #12)

PR #65 implemented the mapping/debug tools and optional draft editor. The printing room uses five structural wall boxes, 18 scan-calibrated chair boxes, and nine table and workstation footprints. [Issue #66](https://github.com/JL42R/rutgers-tour/issues/66) tracks the remaining equipment survey and normal-gameplay acceptance. #12 preserves the original requirements and history.

The original centred-room example predates hallway alignment and must not be copied as world positions. Existing NPC access, D1, the structural walls, and Room 116's separately approved solver and geometry must be preserved.

## Run the mapping helper

In PowerShell at the repository root:

```powershell
npm.cmd run dev
```

Open the Local URL printed by Vite with `?debugEquipment` appended (normally
`http://localhost:5173/?debugEquipment`). Open F12 > Console, finish the normal
hallway welcome, and walk through the printing-room doorway. Cyan chairs,
orange tables, and blue adjusted wall outlines appear over the real splat. Press P once
per sample to log X/Y/Z and yaw in degrees as copyable JSON. Held P does not repeat;
dialogue, editable fields, modifier shortcuts, and other zones suppress snapshots.

In Vite development mode, open **Equipment drafts (debug only)** and select
**Inspect chair bounds** to see each chair's ID, min/max and dimensions in metres.
**Inspect table bounds** lists the corresponding information for workstations.
**Inspect wall insets** lists the old and new inside face for each wall.
Toggle tables, chairs, adjusted walls, or original walls separately. The purple outlines
are the original walls. **Toggle D1 clearance** shows the green band where the
player's centre can cross the doorway.
**Toggle NPC range overlay** shows yellow rings at the five interaction distances.
Visitors still need to face a marker to get the E prompt or mobile Talk button.
The cyan lines mark the chair surfaces. The player centre needs another 0.35 m
of clearance per side, so a physical gap must exceed 0.70 m to be walkable.
Remove the query parameter and reload to disable both tools. Neither tool changes
the saved JSON, the start zone, alignment, or movement.

X/Z are the player's centre on the floor plan; logged Y is camera eye height
(normally 1.65 m), **not equipment height or floor height**. Yaw 0 faces -Z,
90 faces -X, 180 faces +Z, and 270 faces +X. A player snapshot near an object is
an observation point, not a measurement of its surface. Record which face you
observed and measure its offset; do not turn walking positions directly into boxes.

## Current coordinate audit

Source: `public/zones.json`, `src/zones.js`, `src/controls.js`, and `src/collision.js`.
All boxes, NPC positions, and spawns are already in hallway-aligned world metres.
Only the splat receives scale, XYZ Euler rotation, and origin; do not transform
collision coordinates a second time.

- Splat origin: `[0.7237599145844933, 0.074344140921842, 2.7959428682414633]`.
- Rotation: `[-180, 1.7888941037375379, 0]` degrees; scale: `2.881555849683783`.
- Room interior: X approximately `[-4.626261595, -0.267621595]` (short, 4.35864 m),
  Z approximately `[-3.845914942, 8.589925058]` (long, 12.43584 m).
- Interior centre: approximately `[-2.446941595, 0, 2.372005058]`;
  floor Y=0; measured ceiling Y=3.29184.
- Spawn feet: `[-0.9469415953942466, 0, 2.3720050580116565]`.
  No printing-room spawnYaw is specified. Doorway transitions retain the current view.
- Door opening: positive-X wall, Z `[4.80, 6.55]`. The entry plane is X `-0.62295043`
  and the exit plane is X `-0.61762`.
  Keep the opening and its approach corridor clear in both zones.
- The five wall boxes keep their outer faces, heights, and jamb positions.

The placeholder floor is now 4.35864 m along X by 12.43584 m along Z,
centred at `[-2.4469415953942466, 0, 2.3720050580116565]`. These values
come from the original wall faces. The rectangular grid shares these X/Z bounds
and sits 0.01 m above the floor to avoid flickering. Collision outlines show the
actual box coordinates without applying the splat transform.

For a temporary placeholder preview, use
`http://localhost:5173/?debugEquipment&equipmentPlaceholder` (use Vite's actual
port). Finish the normal hallway welcome and walk into the printing room. Only
that room uses the placeholder; its production `placeholder` remains false.
P snapshots and collision overlays remain available. Remove `equipmentPlaceholder`
and reload for the real splat with overlays; remove both parameters for the
normal tour. `equipmentPlaceholder` alone has no effect.

Normal gameplay starts in the hallway. D1 entry preserves the player's position
and does not use the printing-room `spawn` metadata. That legacy coordinate
falls inside the player-clearance envelope at the positive-X workstations.
Recalibrate it before adding any feature that spawns visitors directly in this room.

## Wall insets

Only each box's inward face moves. The original face is recorded alongside it
in `public/zones.json` for the comparison overlay. Coordinates below are metres.

| Wall segment | Original inside face | Adjusted inside face | Additional inset | Scan observation |
| --- | ---: | ---: | ---: | --- |
| −X long wall | X −4.626262 | X −4.546262 | 0.08 m | Uneven wall and workstation edge |
| +X lower-Z side of D1 | X −0.267622 | X −0.317622 | 0.05 m | Small clearance at the flatter desk wall |
| +X upper-Z side of D1 | X −0.267622 | X −0.367622 | 0.10 m | Raised scan surface past the doorway |
| +Z end wall | Z 8.589925 | Z 8.369925 | 0.22 m | Eye-height splats cross the old stop; 0.10 m and 0.18 m trial views still exposed the scan interior |
| −Z end wall | Z −3.845915 | Z −3.795915 | 0.05 m | Small clearance at the flatter end wall |

The existing 0.35 m player radius still applies. Wall-to-wall movement span
decreases by 0.13–0.18 m across X and 0.27 m along Z. D1 retains its original
1.75 m opening and 1.05 m player-centre band. Oblique views can still show
blur from the captured scan, particularly around desks and monitors.

## Chair boxes

`public/zones.json` is the coordinate source of truth. The IDs run in increasing
Z along the long walls and increasing X at each end.

| Chair IDs | Count | Direction the chairs face |
| --- | ---: | --- |
| `chair-positive-x-01` to `chair-positive-x-08` | 8 | +X |
| `chair-negative-x-01` to `chair-negative-x-06` | 6 | −X |
| `chair-negative-z-01` and `chair-negative-z-02` | 2 | −Z |
| `chair-positive-z-01` and `chair-positive-z-02` | 2 | +Z |

The boxes align with world X/Y/Z. The scan was checked from both ends of the
room and cross-sectioned in world space to locate the backs, seats, and casters.
The min/max values include the visible protrusions at floor level. Hidden
surfaces under desks and scan blur limit measurement precision. The main aisle
and D1's usable left edge remain open. Approach the doorway from the aisle side
of the last chair, then turn toward the hallway. Near the opposite end, approach
Hamza from the aisle before the end chairs, then face his marker.

## Table and workstation boxes

The floor, tabletop, and cabinet-height scan slices were checked against eye-level
views of the aligned splat. Each box encloses the tabletop, supporting legs or
cabinet, and visible footprint projections. The boxes align with world X/Y/Z.
The three joined desk runs use one box per continuous footprint because their
seams are narrower than a visitor can pass. The separate cart and raised
printer cabinet get their own boxes.

| Footprint | Quantity | Layout |
| --- | ---: | --- |
| West printer and computer runs | 2 | Long axis follows Z |
| SCA cart and Stratasys cabinet | 2 | Separate west-side workstations, elongated along X and Z respectively |
| East computer run | 1 | Long axis follows Z |
| End desks | 4 | Two desks at each Z end, long axis follows X |

The exact min/max values are in `public/zones.json`. The measured physical
envelopes use the existing 0.35 m player radius with no further padding.
The main aisle from Z −2.50 m to just before Z 7.20 m has at least 1.67 m of
clearance for the player centre. D1's usable width remains 1.05 m, with 0.09 m
between the left usable jamb and the east desk's expanded footprint. The short
recess between the +Z end chairs retains 0.23 m for the player centre, ends
at the desk, and allows backing out. For normal circulation, turn in the
main aisle before the end chairs.

The boxes follow visible scan surfaces. Hidden undersides, indistinct seams, and
blurred edges limit millimetre-level accuracy. Separate filing cabinets and other
standalone equipment remain part of the broader survey under #66.

## Evidence and proposed inventory

[Issue #5](https://github.com/JL42R/rutgers-tour/issues/5) supplies tape-measured
room dimensions only (40.8 x 14.3 x 10.8 ft); its sample uses an older X-long,
centred coordinate frame. [Issue #12](https://github.com/JL42R/rutgers-tour/issues/12)
explicitly requires an on-site tape survey. Neither issue nor their comments gives
equipment footprints. Repository dialogue describes equipment, not its geometry.
NPC markers are leads for exploration, not verified equipment centres or extents.

Every row below is a survey candidate, not a confirmed count or production box.
All min/max values remain **TBD** until surveyed in the aligned world frame.

| Candidate | Mapping lead (world X/Z) | Required before defining min/max X/Y/Z |
| --- | --- | --- |
| Bambu Lab printers and supporting bench(es) | Johnny: -3.797 / -1.128 | Count units; measure bench footprint, printer overhangs, height, and world corner offsets. |
| Ultimaker printers and supporting bench(es) | Johnny: -3.797 / -2.678 | Count units; measure bench edges, protrusions, height, and corner offsets. |
| Stratasys printer cabinet(s) | Johnny: -3.797 / 1.522 | Count cabinets; measure independent footprints, height, and world corners. |
| SCA support-cleaning station | Johnny: -3.797 / 0.372 | Measure cabinet/support footprint, protrusions, height, and world corners. |
| Ergonomics station | Vishan: -0.900 / 0.372 | Verify actual station location first; measure each large component's footprint and height. |
| Other benches, shelving, cabinets, large fixed obstacles | No measured leads | Walk the whole room; identify/count objects, photograph/label them, and survey corners and heights. |

Vishan's provisional marker is now `[-0.90, 1.80, 0.372]`, on the opposite
side from the Johnny markers. It is inside the walls with player clearance;
visual placement near the computer/ECG workstations still requires browser review.
This marker is not a measured equipment footprint.

## Survey and later box testing

1. Choose a physically identifiable room corner and document how it maps to the
   aligned world axes. Measure offsets along X and Z, plus widths, depths, and
   heights. Record object ID, photos, reference corner, units, and uncertainty.
2. Log P snapshots near visible faces/corners to correlate the survey with the
   splat. Check multiple views; walking positions cannot supply hidden edges.
3. Prepare one AABB per distinct solid footprint (split irregular obstacles to
   preserve open floor): `{ "min": [minX, minY, minZ], "max": [maxX, maxY, maxZ] }`.
   For floor-standing equipment minY is normally 0; measure maxY. Compute min/max
   across measured world corners. Do not use a broad box spanning separate benches.
4. The movement solver ignores Y and expands X/Z by a 0.35 m player radius.
   Any box blocks walking throughout its footprint, including overhead shelves.
   Keep physical passage widths greater than 0.70 m, with practical clearance;
   confirm no expanded box overlaps the spawn or doorway approach.
5. Test measured boxes in the opt-in placeholder preview first, then
   reload the real splat with `?debugEquipment`. Walk every face/corner, check
   sliding, traverse the doorway in both directions repeatedly, and approach each
   NPC within its 2 m horizontal radius and open/close its dialogue. Check the
   spawn separately: normal entry retains hallway position rather than using it.
6. Repeat the tour without the query parameter to verify the normal experience.
   Keep real geometry and alignment fixed while iterating on measured boxes.

## Provisional box editor

Equipment outside the chair and workstation scopes still needs measured footprints. Do not infer equipment
edges from the NPC markers.

1. Run `npm.cmd run dev`. Open `?debugEquipment&equipmentPlaceholder` for the
   aligned placeholder, or `?debugEquipment` for the real scan.
2. Finish the hallway welcome and enter the room. Press P near two diagonally
   opposite corners of one continuous bench or cabinet. These samples are player
   centres, not the actual corners. The editor retains this visit's samples.
3. Press Escape to release the mouse. Expand **Equipment drafts (debug only)**.
   Collapse the panel and click the canvas before recording more samples.
   Enter a unique ID and measured height in metres, then click **Draft from last
   two P samples**. Flat/zero-area samples are rejected. No sample Y is used as
   the object's height. The draft is placed in the JSON editor, not production.
4. Correct min/max X/Z to physical faces using measured observation offsets or
   calibrated scan views. Edit min/max Y as needed. For a continuous bench use a
   single box encompassing the solid footprint and relevant overhangs. Distinct
   free-standing cabinets can have separate IDs. Use the inventory above as the
   survey list; do not fill missing coordinates with guesses.
5. Click **Apply visual preview**. Amber wireframes show draft starts/ends in
   both representations. Cyan shows chair boxes, orange shows tables, and blue shows active walls.
   The JSON editor lists
   each ID and all six bounds. Applying always turns draft collisions OFF.
6. Optionally enable **Test draft collisions**. The existing movement solver is
   reused unchanged with its 0.35 m player radius. The editor rejects boxes that
   overlap the player/spawn or doorway approach and uses an approximate 10 cm
   floor-plan search to check connected access to the doorway and a nearest-NPC
   interaction point for each marker. This check can reject tight passages and
   does not replace walking or visual inspection. Uncheck to recover immediately
   if movement feels wrong. Never infer physical accuracy from this check.
7. Applied drafts are saved to browser localStorage if available. After reloading
   another representation, they appear in the editor only: click Apply again;
   collision testing never auto-enables from storage. Click **Download drafts and
   samples** before ending the session to retain sample evidence. To import a
   download, paste only its `boxes` array into the editor and Apply. To clear drafts,
   replace the editor contents with `[]` and Apply. Drafts stay outside zones.json.
8. Walk the whole main aisle, both sides of every obstacle, and both directions
   through the doorway. Approach each of the four Johnny markers and Vishan;
   check that each gets the E prompt and opens its own dialogue. Test corner
   sliding and the configured spawn as well as doorway entry. Repeat on the real
   scan and without debug parameters. Normal visits install no editor or shortcut
   and never use these draft collisions.

Supply the downloaded draft/sample file plus each obstacle's ID, physical width,
depth and height, face/corner offsets in aligned world metres, and annotated
visual confirmation. Indicate which devices share a bench and any overhangs,
separate cabinets or shelves. Confirm the doorway/main aisle remain clear and
all five NPC interactions pass. Only then copy verified `{id,min,max}` entries
into printing-room `collision`, after its existing walls, chairs and tables. IDs are compatible
with the existing min/max solver. There is no automatic promotion button.
