# Asset brief: elevator-jump (Can You Survive A Falling Elevator By Jumping?)

## Story
- story-id / branch for Codex: `elevator-jump` → `codex/elevator-jump`
- Setting and period: a present-day office-building passenger elevator, ten floors up: the inside of the car (where a
  man in a suit holds his coffee), the shaft seen in cutaway (car, cables, guide rails, counterweight, the machine room
  on top with the overspeed governor), plus one flashback: **1854, New York**, a wooden hoist platform between two tall
  guide posts with an iron safety ratchet, for a sepia shot.
- Feel: bright, playful, a little dramatic on the "you'd think" crash beats. Comedic, not grim.
- Look: chunky stylised low-poly, clean readable silhouettes, simple flat or painted colours. Black ink is drawn on
  every edge, so avoid fine noisy detail. Our 2D characters are ~1.75 m tall (adults); size props to match.
- **Hero shots:** the car interior (frame 0, the camera is inside it) and the **brakes clamping onto the rails**
  (shot 8): the safety gear, guide rail and governor wheel are the "how it works" money shots, so make them chunky and
  obvious.

## Assets
Size is width (X) × height (Y) × depth (Z) in metres, +Y up, −Z forward = the side that faces the camera most.
Tolerance ±15 % unless stated.

### `elevator-car`
| Field | Value |
|---|---|
| Used in shots | 1, 3, 4, 5, 9 (inside, camera 1-2 m from the man), 2, 6, 7, 8 (outside, in the shaft cutaway): close / medium |
| What it is | A modern passenger elevator car with its sling (the steel frame around it) |
| Must read as | Inside: brushed-steel walls with a few big panels, a wooden or dark floor, a **handrail** on the back wall, a **button panel** with chunky round buttons and a **floor display** above the doors, a glowing ceiling light panel, closed **two-panel sliding doors** on the −Z side. Outside: the steel **sling** frame (two uprights + crosshead on top with a **rope hitch plate**), **guide shoes** at the four corners that ride the rails, and a chunky **safety gear block** on each side under the car (the brake that clamps the rail) |
| Avoid | Mirror walls; fine perforated panels; a plain box; thin cables (Claude draws the ropes) |
| Size (m) | 1.9 × 3.2 × 1.9 overall with the sling (cabin inside 1.6 W × 2.4 H × 1.5 D; floor of the cabin at y = 0.35) |
| Pivot | `bottom-center` |
| Triangle budget | 20,000 |
| Materials (named) | `wall_steel`, `floor`, `trim`, `light` (emissive-friendly white), `button`, `frame_steel`, `brake` (bright, e.g. safety yellow) |
| Moving parts | none rotating; but keep these as **separate nodes**: `wall_front` (front wall + doors, Claude hides it to film inside), `door_l`, `door_r` (children of `wall_front`, closed), `wall_left`, `wall_right`, `ceiling` (Claude hides walls for the cutaway), `safety_l`, `safety_r` (brake blocks; Claude slides their jaws), `display` (floor display face, a flat rectangle Claude puts a number on), `hitch` (top centre of the crosshead, where ropes attach) |
| Part sizes | cabin 2.4 m tall inside (a 1.75 m man fits with headroom); handrail at 0.9 m above the cabin floor; button panel at 1.0-1.4 m |
| Search hints | Model it (`original`); nothing CC0 has a usable sling + safeties |

### `elevator-shaft`
| Field | Value |
|---|---|
| Used in shots | 2, 6, 7, 8 (cutaway side view with the car falling past floors), 4 (seen through the car's hidden walls): medium / wide |
| What it is | One storey (3 m) of a concrete elevator shaft, **open on the −Z side** (cutaway, nothing there), so it stacks into a 10-storey shaft |
| Must read as | Back and side concrete walls with formwork joints; a **landing door opening** with closed sliding doors on the back wall (+Z) at the bottom of each storey (a floor slab edge shows outside it); two chunky **T-section guide rails** on the left and right walls for the car (the brakes clamp these), with rail brackets every storey; two thinner rails at the back corner for the counterweight; a big painted **floor number** next to the door (separate node `floor_number`, a flat plane Claude retextures) |
| Avoid | Closed front (we must see in); thin ladders and conduits; fine dirt textures |
| Size (m) | 2.6 × 3.0 × 2.6 (inside 2.2 × 2.2 so the 1.9 m car fits with clearance) |
| Pivot | `bottom-center`; the car's centre line (x = 0, z = 0) sits on the shaft centre, guide rails at x = ±1.0 facing the car |
| Triangle budget | 6,000 |
| Materials (named) | `concrete`, `rail_steel`, `door_steel`, `paint` |
| Tiling | tiles along **Y** every 3.00 m exactly: rails and walls continuous, no gaps |
| Search hints | Model it (`original`) |

### `shaft-pit` and `machine-room`
| Field | Value |
|---|---|
| Used in shots | pit: 4, 5 (the car hits the bottom, imagined crash); machine room: 6, 7, 8 (the camera pulls up the shaft to the cables, then the governor wheel spins): medium / close |
| What it is | **shaft-pit:** the bottom of the shaft: concrete floor with two chunky **spring buffers** (yellow-and-black striped bases) under the car. **machine-room:** the room on top of the shaft: an electric **motor** with a big grooved **traction sheave** (the wheel the ropes run over, rope grooves as 6 chunky rings), a drum **brake**, and the **overspeed governor**: a separate wheel ~0.6 m across on a stand, with two flyweights on it |
| Must read as | pit: "the hard floor at the bottom". machine room: "the big wheel the cables hang from, and a smaller wheel with weights on it" |
| Size (m) | shaft-pit 2.6 × 1.5 × 2.6 (floor at y = 0, buffers 0.6 m tall at x = ±0.5); machine-room 4 × 3 × 3.5 (floor at y = 0, the shaft opening at x = 0, z = 0, 2.2 × 2.2, sheave axis 1.2 m above the floor) |
| Pivot | `bottom-center` each |
| Triangle budget | pit 3,000; machine room 15,000 |
| Materials (named) | pit `concrete`, `buffer_paint`, `rail_steel`; machine room `concrete`, `machine_paint`, `sheave_steel`, `governor_paint` (bright red, it is the hero), `brake` |
| Moving parts | none rotating in the checker sense; keep `sheave` and `governor_wheel` as **separate nodes with their origin on their axle** (Claude spins them); `sheave` axle along X, `governor_wheel` axle along X |
| Search hints | Model it (`original`) |

### `coffee-cup`
| Field | Value |
|---|---|
| Used in shots | 1, 9 (frame 0 hero and the loop: coffee floats out and drops back in): close-up |
| What it is | A takeaway paper coffee cup with a plastic lid and a cardboard sleeve, plain (no logo) |
| Must read as | "Coffee to go" at a glance: white cup, brown sleeve, white or black lid |
| Size (m) | 0.09 × 0.15 × 0.09 |
| Pivot | `bottom-center` |
| Triangle budget | 1,500 |
| Materials (named) | `cup`, `sleeve`, `lid`, `coffee` (a disc of coffee surface just under the lid, separate node `coffee`) |
| Moving parts | none; `lid` is a separate node (Claude pops it off when the coffee floats) |

### `otis-platform-1854`
| Field | Value |
|---|---|
| Used in shots | 9 (sepia flashback: a man rides the platform up, the rope is cut, the platform drops a few inches and stops): medium / wide |
| What it is | Elisha Otis's 1854 demonstration hoist: an open wooden platform hanging between two tall wooden guide posts with iron toothed **ratchet bars** on their inner faces, an iron **wagon-spring** (a curved leaf spring) on top of the platform frame connected to the hoist rope, and the two **safety dogs** (iron teeth) at the spring's ends that catch the ratchets. A pulley beam across the top of the posts |
| Must read as | A 19th-century wooden hoist with big teeth on the posts. Period details: crates or barrels on the platform (it was a freight hoist) |
| Avoid | Modern steel; fine rope coils |
| Size (m) | 3.2 × 12 × 2.4 (posts 12 m tall; platform 2.4 × 2.0, standing at y = 0) |
| Pivot | `bottom-center` |
| Triangle budget | 10,000 |
| Materials (named) | `wood`, `iron`, `rope`, `crate` |
| Moving parts | none rotating; keep `platform` (with spring, dogs and crates as children, origin at its floor centre) as one separate node Claude moves up and down, and `dog_l`, `dog_r` as separate child nodes (Claude rotates them into the ratchets) |
| Search hints | Model it (`original`); reference the well-known 1854 Crystal Palace illustration for the arrangement only |

## Common defects (all happened before; Codex checks for each before delivering)
- Parts the wrong size for a person (the car is 2.4 m inside; a handrail at chest height makes the man look small).
- Tiling pieces that don't meet (`elevator-shaft` must stack every 3.00 m with continuous rails).
- Detail too fine for black ink outlines (perforated panels, rope strands and thin conduits turn to scribble).
- Nodes Claude needs to hide or move merged into one mesh: check every node name listed above exists.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
