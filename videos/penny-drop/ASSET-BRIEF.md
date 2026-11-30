# Asset brief: penny-drop (Can A Penny Off The Empire State Building Kill You?)

Owner note 2026-11-30: "we need to get or create more impressive assets. For city, buildings, roads, penny especially
in air, x-ray skull." The first pass used Claude's boxes for all of these; this brief replaces them.

## Story
- story-id / branch for Codex: `penny-drop` → `codex/penny-drop`
- Setting and period: present-day Midtown Manhattan on a clear sunny day: the 86th-floor open-air observation deck of a
  1930s Art Deco skyscraper, the view straight down 320 m to the street grid, and the sidewalk in front of the tower's
  base (taxis, hydrant, lamps). Plus a small dark-blue "x-ray lab" set with a clear dummy head that shows a skull.
  Feel: bright, playful, a little dramatic for the "you'd think" disaster beats. Comedic, not grim.
- Look: chunky stylised low-poly, clean readable silhouettes, simple flat or painted colours. Black ink is drawn
  on every edge, so avoid fine noisy detail. Our 2D characters are ~1.75 m tall (adults); size props to match.
- **Scale note:** the penny is filmed in extreme close-up (it fills a third of the frame). Build it at real size
  but with **chunky, readable relief**. The tower is filmed whole from 700 m away AND its deck at 2 m: the deck gets
  its own detailed section asset (`deck-section`), the whole tower only needs to read from far away.

## Assets
Size is width (X) × height (Y) × depth (Z) in metres, +Y up, −Z forward = the side that faces the camera most.
Tolerance ±15 % unless stated.

### `penny`
| Field | Value |
|---|---|
| Used in shots | 1 (frame 0 hero: tumbling in the air), 3-5, 7-11, 13-15, 17: extreme close-up |
| What it is | A US one-cent coin: copper, smooth edge |
| Must read as | Unmistakably a penny at phone size: warm copper; a **raised rim** on both faces; **front: a chunky embossed bust in profile facing right** plus a few blocky dots/bars standing in for lettering around it; **back: a chunky embossed shield** with a few bars for lettering. Smooth plain edge (no reeds) |
| Avoid | Reeds on the edge; silver colour; hairline lettering that turns to ink scribble; flat featureless disc |
| Size (m) | 0.01905 × 0.01905 × 0.00152 (coin faces ±Z, standing on its edge), ±3 % |
| Pivot | `center` |
| Triangle budget | 12,000 |
| Materials (named) | `copper_face`, `copper_edge` |
| Moving parts | none |
| Search hints | Model it (`original`); can reuse topology from `videos/coin-ridges/assets/coin-modern-quarter.glb` minus the reeds |

### `skyscraper`
| Field | Value |
|---|---|
| Used in shots | 3-6 (looking down its face; the whole tower in the skyline), 7, 9, 11-12, 14 (in the background from the street): wide / background |
| What it is | A 1930s Art Deco setback skyscraper in the spirit of the Empire State Building (stylised, no logos or signage) |
| Must read as | The classic silhouette: wide 5-storey base, long slim shaft with **continuous vertical stripes** (pale limestone piers + darker window/spandrel columns), stepped setbacks near the top, the open **observation-deck tier** with a parapet, then a tall crown, a cylindrical **mast** and a thin **antenna** |
| Avoid | Glass curtain wall; modern tower; horizontal banding; a box with a window texture; windows so fine they turn grey at 700 m |
| Size (m) | 62 × 443 × 44 (roof of the crown at 381 m, antenna tip at 443 m) |
| Pivot | `bottom-center` |
| Triangle budget | 60,000 |
| Materials (named) | `stone`, `window`, `metal`, `roof` |
| Moving parts | none |
| Part sizes | **These levels must be exact (±0.5 m), shots are staged on them:** deck floor at y = 320.0 with a 1.15 m parapet on its edge; the deck walkway is 4 m wide between parapet and crown wall on the −Z side; the next setback roof below is at y = 300.0 and sticks out **3 m further toward −Z** than the deck parapet (a penny lands on it); the −Z faces are centred on x = 0 |
| Search hints | Model it (`original`): stacked tiers + a striped trim sheet; Quaternius Downtown City MegaKit trims for the crown/parapet |

### `deck-section`
| Field | Value |
|---|---|
| Used in shots | 1, 2, 16, 17: medium / close (characters stand on it, the camera is 1-4 m away) |
| What it is | A straight 12 m length of that open-air observation deck: stone-paved walkway, parapet on the −Z edge, the tower's crown wall behind on the +Z side |
| Must read as | A real place: chunky stone parapet with a rounded coping, **two coin-operated tower viewers (binoculars on a post)**, a wall lamp or two, deep-set windows and a bronze-framed door in the crown wall, paving joints |
| Avoid | Bare boxes; anything fine (no chain-link mesh, no railings with thin bars) |
| Size (m) | 12 × 6 × 5.5 (walkway 4 m deep, parapet top at y = 1.15, crown wall 6 m tall) |
| Pivot | `bottom-center` (y = 0 is the walkway floor) |
| Triangle budget | 25,000 |
| Materials (named) | `stone`, `paving`, `window`, `bronze`, `viewer_metal` |
| Moving parts | none |
| Part sizes | parapet 1.15 m tall and 0.45 m thick (a 1.75 m man rests his hands on it); viewers 1.4 m tall |
| Tiling | tiles along X every 12.00 m exactly, continuous paving and parapet, no gaps |
| Search hints | Quaternius Downtown City MegaKit trims; Poly Haven has no viewer, model it |

### `city-building-a` … `city-building-d`
| Field | Value |
|---|---|
| Used in shots | 1-6, 9 (the city seen from above, 300 m down); 7, 11, 12, 14 (across the street): background |
| What it is | Four different Midtown buildings to tile the city: **a** 1920s red-brick 12-storey with a water tower on the roof; **b** 1960s glass-and-steel 30-storey slab; **c** pale stone Art Deco 20-storey with one setback; **d** 6-storey brownstone/walk-up block with fire escapes (chunky) and ground-floor shops |
| Must read as | Distinct roofs from above (water tower, HVAC boxes, setbacks) as much as distinct fronts: the view from the deck is mostly roofs |
| Avoid | Identical boxes; flat roofs with nothing on them; fine window mullions |
| Size (m) | a 24 × 45 × 24; b 30 × 110 × 22; c 28 × 75 × 28; d 24 × 22 × 18 |
| Pivot | `bottom-center` |
| Triangle budget | 15,000 each |
| Materials (named) | `wall`, `window`, `roof`, `trim` |
| Moving parts | none |
| Search hints | Quaternius Downtown City MegaKit (already in `assets/library/downtown-city-megakit`, CC0): assemble from its modules |

### `street-segment`
| Field | Value |
|---|---|
| Used in shots | 7, 8, 11, 12, 14: close-up to medium (a penny lands on it at 20 cm from the camera) |
| What it is | A 12 m length of Manhattan sidewalk + curb + two traffic lanes: concrete sidewalk 6 m deep in big square slabs, granite curb, asphalt with a lane line |
| Must read as | Chunky square slab joints, a slightly darker granite curb, a drain grate at the curb, tar seams in the asphalt |
| Avoid | Fine noise textures that shimmer; a flat grey plane |
| Size (m) | 12 × 0.2 × 14 (sidewalk top at y = 0.15, sidewalk from z = −6 to 0, road from 0 to 8) |
| Pivot | `bottom-center` |
| Triangle budget | 6,000 |
| Materials (named) | `concrete`, `curb`, `asphalt`, `paint` |
| Tiling | tiles along X every 12.00 m exactly |
| Search hints | Quaternius Downtown City MegaKit sidewalk/street pieces, with bigger slabs |

### `street-props`
| Field | Value |
|---|---|
| Used in shots | 7, 11, 12, 14: medium |
| What it is | One GLB with separate named nodes: `hydrant` (squat NYC fire hydrant), `lamp` (tall green-grey city street lamp, 8 m, arm over the road), `trash-can` (green wire-look but solid city litter basket), `newsstand` (small kiosk 2.5 × 2.6 × 1.6 m with magazines as colour blocks) |
| Must read as | New York sidewalk furniture at a glance |
| Size (m) | each node at real size; nodes spaced 3 m apart along X |
| Pivot | `bottom-center` for each node |
| Triangle budget | 12,000 total |
| Materials (named) | `hydrant_paint`, `metal`, `paint`, `kiosk` |
| Search hints | Poly Haven `fire_hydrant`, `street_lamp_01`, `metal_trash_can` (CC0; simplify, flat colours); kiosk: model it |

### `tower-base`
| Field | Value |
|---|---|
| Used in shots | 7, 11, 12, 14: background behind the sidewalk (out of focus but large) |
| What it is | The skyscraper's ground floor street front, 24 m wide: polished granite base, tall bronze-framed entrance with revolving door, two big shop windows, Art Deco relief panel above the door |
| Must read as | A grand old building entrance, not a black wall |
| Size (m) | 24 × 10 × 1.5 (front face at z = 0 facing −Z) |
| Pivot | `bottom-center` |
| Triangle budget | 12,000 |
| Materials (named) | `granite`, `stone`, `bronze`, `glass` |
| Tiling | tiles along X every 24.00 m |
| Search hints | Downtown City MegaKit door/window/column modules |

### `dummy-head`
| Field | Value |
|---|---|
| Used in shots | 13, 15: close-up (head fills half the frame) |
| What it is | A crash-test style clear gel dummy head and neck on a metal stand, with a **stylised human skull inside** |
| Must read as | Clear head shape (nose, chin, ears) you can see through; a white skull inside with clear eye sockets, nose hole, cheekbones, upper teeth and a **separate jaw**; cartoon-friendly, not gory |
| Avoid | A sphere with two holes (our first pass); realistic scanned skull with fine cracks and sutures |
| Size (m) | 0.2 × 1.6 × 0.25 (stand on the floor, top of head at 1.6 m) |
| Pivot | `bottom-center` |
| Triangle budget | 20,000 |
| Materials (named) | `gel` (Claude makes it transparent), `bone`, `stand_metal` |
| Moving parts | none; but keep **`gel`, `skull`, `jaw` and `stand` as separate nodes** (Claude hides/cracks them) |
| Search hints | Poly Pizza CC0 "skull" (simplify), or model it |

### `banknote` and `concrete-chunks`
| Field | Value |
|---|---|
| Used in shots | banknote: 17 (money rains down, ~150 copies); chunks: 7, 8 (imagined blast debris) |
| What it is | banknote: one generic green paper bill (no real currency art: border, oval with "$", corner numbers as blocks); concrete-chunks: one GLB with 10 separate nodes `chunk_0`…`chunk_9`, broken sidewalk pieces 5-25 cm |
| Size (m) | banknote 0.156 × 0.0005 × 0.066 (lying flat); chunks up to 0.25 |
| Pivot | `center` each |
| Triangle budget | banknote 200 (a slight bend, two-sided); chunks 3,000 total |
| Materials (named) | banknote `paper`; chunks `concrete` |
| Search hints | Model them |

## Common defects (all happened on Vasa; Codex checks for each before delivering)
- Parts the wrong size for a person (the parapet must come to a 1.75 m man's waist, not his chin).
- Tiling pieces that don't meet (`deck-section`, `street-segment`, `tower-base` must join seamlessly).
- Detail too fine for black ink outlines (busy geometry turns to scribble at phone size): windows on the far tower and
  city buildings must be chunky; no chain-link, no thin railings.
- Containers left open-topped / missing faces: nothing is seen from below except the tower and buildings from the street.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
