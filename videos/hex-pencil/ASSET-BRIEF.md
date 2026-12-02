# Asset brief: hex-pencil (Why Pencils Have Six Sides)

## Story
- story-id / branch for Codex: `hex-pencil` -> `codex/hex-pencil`
- Setting and period: a present-day, sunny architects' office. ONE room. Two drafting desks with tilted tops side by
  side, a door behind the right-hand desk, a window, a few desk props.
- Feel: warm, cosy, comedic rivalry between two coworkers.
- Look: chunky stylised low-poly, clean silhouettes, flat or simply painted colours (black ink is drawn on every edge, so
  no fine noise). Our 2D characters are ~1.75 m adults. Size everything against them.
- **Not Codex:** the pencils themselves (built in code so they can morph and snap), people, diagrams, dust.
- **Hero shots:** close-ups on a desk top (pencils roll down it, so the top must read clearly as a smooth slope with a
  plain, clean surface); the door slamming.

## Assets
Size is width (X) x height (Y) x depth (Z) in metres, +Y up, -Z forward. Tolerance +-15 % unless stated.

### `drafting-office`
| Field | Value |
|---|---|
| Used in shots | 2-7, 11 (background of every live shot) |
| What it is | A room shell: wooden floor, three walls (back, left, right; the -Z side open for cameras), a ceiling with two simple lamps, a big window on the left wall with daylight, a bookshelf, a wall-mounted plan or two (colour blocks, no words), a **door** in the back wall |
| Size (m) | 8 x 3.0 x 7 |
| Pivot | `bottom-center` |
| Triangle budget | 10,000 |
| Materials (named) | `floor_wood`, `wall`, `trim`, `window_glass`, `door_wood`, `shelf`, `books`, `plan_paper` |
| Moving parts | `door` (a single door 0.9 x 2.1 m, its own node, origin on its hinge edge, resting closed, opens inward (+Z) around +Y) |

### `drafting-desk`
| Field | Value |
|---|---|
| Used in shots | 1, 3-7, 11 (pencils roll down its top; close-ups) |
| What it is | A wooden drafting table: four sturdy legs, a top tilted ~12 degrees toward the user (the low edge faces -Z, the high edge +Z), **no ledge or lip on the low edge** (pencils must roll off it), a sheet of paper taped on, a ruler. Plain, smooth top surface |
| Size (m) | 1.2 x 1.0 x 0.8 (top's low edge ~0.85 m high, high edge ~1.0 m) |
| Pivot | `bottom-center` |
| Triangle budget | 3,000 |
| Materials (named) | `desk_wood`, `desk_top`, `paper`, `ruler` |
| Moving parts | `top` as its own node (origin at the centre of the low edge), resting at the tilt above; Claude jolts it |

### `desk-props`
| Field | Value |
|---|---|
| Used in shots | 5-6, 11 |
| What it is | One GLB, separate nodes spaced 0.5 m along X, each `bottom-center`: `pencil-cup` (a ceramic mug-sized cup, 9 cm wide x 11 cm, open top, hollow with visible depth), `desk-lamp` (an angle-poise lamp, ~0.5 m), `paper-stack` (a few loose sheets, chunky), `coffee-mug` |
| Size (m) | each node at real size |
| Triangle budget | 4,000 total |
| Materials (named) | `ceramic`, `lamp_metal`, `paper`, `mug` |

## Camera coverage (Claude filled in from the shot list; Codex builds to it)
| Shot | Camera (position -> target, lens) | In frame behind / around | Covered by |
|---|---|---|---|
| 1, 4, 6 | 0.3-0.8 m from a desk top, low, looking along the slope | desk top, paper, the room soft behind | drafting-desk, drafting-office |
| 2, 7, 11 | 2.5-3 m from a person at a desk, 40 mm | desk, wall, shelf/window | drafting-office, drafting-desk, desk-props |
| 3 | side-on, 4 m from the desks, 35 mm | both desks in profile, the wall behind | drafting-desk x2, drafting-office |
| 5 | 5 m back, wide, door behind the right desk | the whole room's back half | drafting-office (door), desks |

## Common defects (Codex checks each before delivering)
- A ledge on the desk's low edge (pencils could not roll off).
- Desk sized wrong for a 1.75 m person (the top's low edge should be about hip height).
- A door that is part of the wall mesh or hinged in the middle.
- Detail too fine for ink outlines (thin wood grain lines, tiny book spines): use chunky colour blocks.
- Any camera in the coverage table seeing an unfinished wall edge or the outside of the room.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
