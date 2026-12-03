# Asset brief: sand-rails (Why Trains Carry Sand)

## Story
- story-id / branch for Codex: `sand-rails` -> `codex/sand-rails`
- Setting and period: a small-town rail yard in winter, early 1900s steam era, cartoon. Two side-by-side tracks. Plus one
  generic present-day fast-food restaurant interior (no real brand, no logos, no words).
- Feel: bright, warm, comedic rivalry. Golden morning light on snow; one night shot.
- Look: chunky stylised low-poly, clean silhouettes, flat or simply painted colours (black ink is drawn on every edge, so
  no fine noise). Our 2D characters are ~1.75 m adults. Size everything against them.
- **Not Codex:** people, sand streams and piles, ice glaze, frost, sparks, snowfall, diagrams, the food flying.
- **Hero shots:** low close-ups of a locomotive wheel on a rail (wheels must be separate nodes and the rail must be a
  clean, simple profile); the diner floor with the wet-floor sign.

## Assets
Size is width (X) x height (Y) x depth (Z) in metres, +Y up, -Z forward. Tolerance +-15 % unless stated.

### `rail-yard`
| Field | Value |
|---|---|
| Used in shots | 1-12, 21 |
| What it is | A snowy rail yard: snow-covered ground, **two straight parallel standard-gauge tracks** (1.435 m gauge) running along Z, 4.5 m apart (centres at x = -2.25 and +2.25), wooden sleepers, chunky rails; a small wooden depot/shed and a water tower to the side, a low fence, soft snowbanks, a few pine trees, distant hills |
| Size (m) | 30 x 12 x 60 (tracks run the full 60 m) |
| Pivot | `bottom-center` (ground level, top of the sleepers at y ~= 0.2, top of the rail at y ~= 0.35) |
| Triangle budget | 20,000 |
| Materials (named) | `snow`, `rail_steel`, `sleeper_wood`, `ballast`, `depot_wood`, `depot_roof`, `tower_wood`, `pine`, `fence`, `hills` |
| Moving parts | none. Put the rail top heights in `notes` |

### `locomotive`
| Field | Value |
|---|---|
| Used in shots | 1-3, 6-12 |
| What it is | A small cartoon steam locomotive with tender (4-4-0 feel, simplified): boiler, chimney, steam dome, **sand dome** on top, a cab with **an open side window on both sides big enough to show a person from the chest up**, cow-catcher, headlamp, three chunky driving wheels per side on visible axles, coupling rods |
| Size (m) | 2.8 x 4.0 x 11 (front toward -Z), wheels sit on rails 1.435 m apart |
| Pivot | `bottom-center` at rail top |
| Triangle budget | 15,000 |
| Materials (named) | `body_paint` (Claude recolours: blue / red), `trim_gold`, `black_iron`, `wheel_paint`, `cab_roof`, `headlamp_glass`, `window` |
| Moving parts | each wheel its own node `wheel-L1`..`wheel-L3`, `wheel-R1`..`wheel-R3` (plus any small leading wheels `wheel-lead-*`), origin on its axle centre, spins about X; `lever` in the cab (origin at its base, tilts about X) |

### `flatcar-crates`
| Field | Value |
|---|---|
| Used in shots | 6, 11, 12 |
| What it is | A short flatcar loaded with chunky wooden crates and a couple of sacks, roped down |
| Size (m) | 2.6 x 2.4 x 8 |
| Pivot | `bottom-center` at rail top |
| Triangle budget | 5,000 |
| Materials (named) | `car_wood`, `black_iron`, `crate_wood`, `rope`, `sack` |
| Moving parts | wheels as nodes `wheel-1`..`wheel-4`, origin on axle, spin about X |

### `diner`
| Field | Value |
|---|---|
| Used in shots | 14-15 |
| What it is | A bright generic fast-food restaurant interior: shiny checker tile floor, a counter with a till, a menu board (colour blocks, **no words or logos**), two booths, a window with daylight, ceiling lights; the -Z side open for cameras. Separate props: `wet-floor-sign` (yellow A-frame, a simple slipping-figure icon is fine, no words needed), `food-tray` (a tray with a burger, fries box and a drink cup with straw) |
| Size (m) | 8 x 3.2 x 7 |
| Pivot | `bottom-center` |
| Triangle budget | 15,000 |
| Materials (named) | `floor_tile`, `wall`, `counter`, `menu_board`, `booth`, `window_glass`, `ceiling_light`, `sign_yellow`, `tray`, `bun`, `patty`, `fries`, `fries_box`, `cup` |
| Moving parts | `wet-floor-sign` and `food-tray` as separate nodes (origin bottom-center); inside `food-tray`, the burger, fries box and cup are separate nodes so they can fly apart |

### `beach-props`
| Field | Value |
|---|---|
| Used in shots | 1-2, 21 |
| What it is | One GLB, separate nodes spaced 1 m along X, each `bottom-center`: `sand-sack` (a burlap sack, open top, ~0.7 m tall; origin on its bottom front edge so it can tip forward), `beach-umbrella` (open, striped, 2 m tall, pole pointed), `bucket-shovel` (a kids' sand bucket with a spade) |
| Size (m) | each at real size |
| Triangle budget | 4,000 total |
| Materials (named) | `burlap`, `umbrella_a`, `umbrella_b`, `pole`, `bucket`, `spade` |

## Camera coverage (Claude, from the shot list; Codex builds to it)
| Shot | Camera (position -> target, lens) | In frame behind / around | Covered by |
|---|---|---|---|
| 1, 7-9, 11 | 0.3-1 m from a rail, 0.2-0.6 m high, looking along or across it | rail, sleepers, snow, a wheel; the yard soft behind | rail-yard, locomotive |
| 2-4, 6, 10, 12 | 3-4 m from a person at the track or a cab window, 40 mm | engine side, cab, depot / trees behind | rail-yard, locomotive |
| 5 | 15 m back, 8 m high, wide | both tracks, depot, tower, hills, sky | rail-yard |
| 11 | 10-20 m to the side, tracking the train | both tracks, train + flatcar | rail-yard, locomotive, flatcar-crates |
| 14-15 | 3-4 m from grandpa, 1.2 m high, 40 mm | floor, sign, counter/booths behind | diner |
| 21 | 3 m from the competitor at his track | rail, umbrella, engine behind | rail-yard, beach-props, locomotive |

## Common defects (Codex checks each before delivering)
- Wheels merged into the body, or their origin off the axle (they wobble when spun).
- Wheels not sitting on the rails, or the gauge not matching the yard's tracks.
- A cab window too small to show a person, or glazed with opaque glass.
- Detail too fine for ink outlines (rivets, tiny pipes, wood grain): chunky shapes and colour blocks.
- Words, logos or a real restaurant's look in the diner.
- Any camera in the coverage table seeing an unfinished edge or the outside of the diner shell.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
