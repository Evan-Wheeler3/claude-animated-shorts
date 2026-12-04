# Asset brief: sky-ball (The Ball That Holds Up A Skyscraper)

## Story
- story-id / branch for Codex: `sky-ball` -> `codex/sky-ball`
- Setting: a present-day city in Taiwan, cartoon. Two supertall towers face each other across a plaza: the engineer's
  tower (a stylised Taipei 101: stacked, flared "pagoda" segments, green-blue glass, a spire) and the billionaire's
  invented rival tower (a sleek, flashy glass-and-gold tower). Plus their top-floor interiors.
- Feel: bright comedy, then a typhoon (Claude does the sky, rain and lighting), then sunny again.
- Look (locked, STYLE-LOCK.md section 3, owner 2026-12-04: "copy ricksclips as closely as possible"): textured,
  richly detailed sets with real materials (PBR texture maps: glass with reflections, steel, marble, wood, paving,
  asphalt), dense set dressing, cartoon proportions. Sets are NOT inked, so window mullions, panel seams and texture
  are welcome. Our 2D characters are 1.75 m adults; size interiors against them.
- **Camera: smooth swoops through one big set (K28, K29).** The camera flies from the plaza, up the facade, in through the glass to the ball,
  out and across to the rival's office, down with the collapse, back up, and down to the ticket queue. Every surface on
  that route must hold up close; there is no hard cut to hide a weak spot. See the route table below.
- **Not Codex:** people, the sky, clouds, rain, wind streaks, dust clouds, debris particles.
- **Hero shots:** the golden damper ball (frame 0, and the explanation orbit); the rival's office (marble, gold, chair,
  coffee, desk); the rival tower's top breaking into chunks.

## Assets
Size is width (X) x height (Y) x depth (Z) in metres, +Y up, -Z forward. Tolerance +-15 % unless stated.

### `tower-101`
| Field | Value |
|---|---|
| Used in | L01-L03, L06, L08-L13 (the whole route) |
| What it is | The engineer's tower, stylised Taipei 101: a tapered base, then **8 stacked flared segments** (each wider at the top, like stacked bowls), then the narrow top section and the spire. Green-blue glass in big panels with simple coloured bands between floors. **The top section around the damper (heights ~380-410 m) has full-height glass the camera can pass through** (material `glass_top`, Claude makes it clear). |
| Size (m) | ~60 x 508 x 60 (spire tip at 508 m; base footprint ~60 m) |
| Pivot | `bottom-center` (ground) |
| Triangle budget | 25,000 |
| Materials (named) | `glass`, `glass_top`, `band`, `frame_green`, `spire`, `base_stone` |
| Moving parts | none. Put the y of the damper floors (bottom/top of the atrium) in `notes` |

### `damper-atrium`
| Field | Value |
|---|---|
| Used in | L01, L03, L08, L10-L13 |
| What it is | The inside of tower-101's top section, sized to sit exactly inside it (same pivot convention, placed at the atrium height noted for tower-101): a 5-storey open atrium; **the golden damper ball** (a 5.5 m sphere built from stacked horizontal steel discs, so it reads as layered plates) hanging from 8 thick cables to anchors in the ceiling; 8 chunky piston dampers under the ball angled down to the floor; a walkway with a waist-high glass railing around the ball at the lower two levels (visitors stand here); simple floor, ceiling beams, window wall facing the rival tower (-X side). |
| Size (m) | ~45 x 30 x 45 |
| Pivot | `bottom-center` (atrium floor) |
| Triangle budget | 40,000 (raised 2026-12-04) |
| Materials (named) | `ball_gold`, `cable_steel`, `piston`, `floor`, `railing_glass`, `railing_metal`, `ceiling`, `wall` |
| Moving parts | `damper-ball` node = ball + its 8 cables, **origin at the cables' top anchor point (the swing pivot)**, swings about X and Z, rest = hanging straight down. Each piston `piston-1`..`piston-8` its own node, origin at its floor end |

### `rival-tower`
| Field | Value |
|---|---|
| Used in | L04-L09 |
| What it is | The billionaire's invented tower, clearly NOT a real building: a slim, flashy glass tower with gold fins and a crown on top, about 400 m tall, standing ~80 m from tower-101 across the plaza (Claude places it). **The top ~60 m is split into 12-20 separate chunk nodes** (floor slabs and facade pieces that fit together seamlessly at rest) so Claude can tip it, break it and drop it. The top floor is his office: glass all round, matching `rival-office`. |
| Size (m) | ~40 x 400 x 40 |
| Pivot | `bottom-center` |
| Triangle budget | 30,000 (raised 2026-12-04) |
| Materials (named) | `glass_rival`, `gold_fin`, `crown`, `frame_rival`, `base_rival` |
| Moving parts | `chunk-01`..`chunk-NN` (origin at each chunk's centre), `top` (a parent node of all chunks, origin at the base of the top section, tips about Z) |

### `rival-office`
| Field | Value |
|---|---|
| Used in | L04, L05, L07-L09 |
| What it is | The billionaire's top-floor penthouse office, sized to sit inside rival-tower's top floor: white **marble** floor with veins as big simple shapes, gold everything (gold taps on a small marble wet bar, a gold chandelier, gold trim), a **glass desk**, a big leather **office chair on wheels**, a **coffee mug**, **binoculars** on the desk, floor-to-ceiling window facing tower-101 (+X side). Open on one side or roof for cameras. **Dense luxury dressing (Ricks Clips level):** veined marble floor and bar, gold-framed paintings, a crystal chandelier with drops, gold taps and bottles at the bar, a gold statue, a leather sofa and rug, potted palms, bookshelves, panelled walls with gold trim, a coffered ceiling with recessed lights. |
| Size (m) | ~14 x 4 x 10 |
| Pivot | `bottom-center` (floor) |
| Triangle budget | 40,000 (raised 2026-12-04) |
| Materials (named) | `marble`, `gold`, `leather`, `desk_glass`, `mug`, `binoculars`, `wall_rival`, `window_rival` |
| Moving parts | separate nodes, origin bottom-center: `chair` (rolls), `desk`, `mug`, `binoculars`, `chandelier` (origin at its ceiling hook, swings) |

### `city-plaza`
| Field | Value |
|---|---|
| Used in | L01-L02, L09, L13 (the plaza, the street, the skyline from above) |
| What it is | The ground around both towers: a wide plaza with paving bands, a street with lane lines, planters with leafy trees, lamp posts, benches; **low and mid-rise city blocks** around it out to ~1.5 km (big simple boxes with window bands, a few distinct roof shapes), green **mountains** as a ring backdrop. The observation-deck **ticket queue**: a ticket desk and 8 stanchions with ropes, as a separate node to place inside tower-101 (it is indoors). Lean: far blocks are few and big (K27). |
| Size (m) | ~3000 x 300 x 3000 (mountains to 300 m) |
| Pivot | `bottom-center`; leave two empty footprints ~80 m apart for the towers and note their centres |
| Triangle budget | 120,000 (raised 2026-12-04) |
| Materials (named) | `paving`, `road`, `lane_paint`, `tree`, `planter`, `lamp`, `block_a`, `block_b`, `block_c`, `roof`, `mountain`, `stanchion`, `rope_red`, `ticket_desk` |
| Moving parts | `ticket-queue` node (origin bottom-center) |

### `tower-crane`
| Field | Value |
|---|---|
| Used in | L01 |
| What it is | A yellow lattice tower crane that stands on the roof of tower-101's top section; its hook lowers the ball in (the camera opens close on the ball and hook). |
| Size (m) | ~40 x 45 x 4 (jib along X) |
| Pivot | `bottom-center` |
| Triangle budget | 5,000 |
| Materials (named) | `crane_yellow`, `crane_steel`, `hook` |
| Moving parts | `jib` (turns about Y, origin on the mast top), `hook` (origin at the hook top, moves along Y) |

### `small-props`
| Field | Value |
|---|---|
| Used in | L08, L11 |
| What it is | One GLB, nodes 1 m apart along X: `tea-cup` (cup + saucer, real size), `city-bus` (a cartoon city bus, ~12 x 3.2 x 2.5 m, with a full interior: seats, grab poles, windows; the camera whips into it on the street below the towers; `bus-body` and `wheel-1`..`wheel-4` nodes), `hard-hat` (yellow, for reference only) |
| Triangle budget | 6,000 total |
| Materials (named) | `porcelain`, `tea`, `bus_paint`, `bus_seat`, `bus_pole`, `bus_window` |

## Camera route (Claude, from the script; Codex builds to it)
| Lines | Camera | Sees | Covered by |
|---|---|---|---|
| L01 | starts 6-10 m from the ball as the crane lowers it into the top; pulls back to 600 m away | ball, hook, crane, the open top, then the whole tower and city | damper-atrium, tower-crane, tower-101, city-plaza |
| L02-L03 | sweeps across the plaza, then up the facade and in through `glass_top` | plaza, street, facade at 5-20 m, the atrium | city-plaza, tower-101, damper-atrium |
| L04-L05 | out of the window, 80 m across the gap, into the rival office | both towers' tops at 380-400 m, the city far below, the office | tower-101, rival-tower, rival-office, city-plaza |
| L06-L08 | storm; 3-6 m from the billionaire in his office; across the gap to the engineer at the ball | office close up, ball close up | rival-office, damper-atrium |
| L09 | follows the rival's top as it tips and breaks, down 400 m to the plaza | chunks, facade, plaza | rival-tower, city-plaza |
| L10-L12 | orbits the ball at 6-12 m | ball, cables, pistons, walkway, windows | damper-atrium |
| L13 | inside, 3-5 m from the ticket queue, then up to the ball | queue, desk, walkway | city-plaza (ticket-queue), damper-atrium |

## Common defects (Codex checks each before delivering)
- The ball's origin not at the cables' top anchor (it would spin about its own centre instead of swinging).
- The atrium not fitting inside tower-101's top (the camera flies through both: walls must line up).
- Rival-tower chunks with gaps or overlaps at rest, or one chunk too big to break convincingly.
- Flat, untextured colour anywhere the camera passes close (it must read as real glass, steel, marble, wood).
- Any real brand, logo or words; the rival tower looking like a real building.
- A Sanrio "Damper Baby" or any other character design: no characters at all.
- Any camera on the route seeing an unfinished edge, back face or empty void.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
| tower-101 | PASS | preview 2026-12-04 | **accept** | Good stepped silhouette. Optional: more facade texture (mullions, glass reflections) at the atrium height where the camera passes close. |
| damper-atrium | PASS | preview 2026-12-04 | **redo** | Reads as an open steel frame with one glass wall; the ball is lost in the middle. Make it a closed, tight void (~22 x 30 x 22 m) the 5.5 m ball fills: glass curtain wall on two sides, steel-plate and column walls on two, two ring walkways with railings, spotlights on the ball, ceiling machinery, info boards (no real text/brands). Ball must read as stacked discs with weld seams. Budget raised to 40,000. |
| rival-tower | PASS | preview 2026-12-04 | **redo** | A plain blue obelisk: needs to be flashy and clearly not Taipei 101: glass curtain wall with mullions, bold gold vertical fins, setbacks, a glowing gold crown. Keep the chunk nodes. Budget raised to 30,000. |
| rival-office | PASS | preview 2026-12-04 | **redo** | Far too sparse for "a billionaire's penthouse". Dense luxury dressing (see the brief). Budget raised to 40,000. |
| city-plaza | PASS | preview 2026-12-04 | **redo** | Reads as a thin disc of scattered boxes and cone mountains. Within ~150 m of the towers: real street level (sidewalks, crosswalks, parked cars, signs, lamps, trees, benches, shopfronts with awnings, no real brands). Mid blocks with window textures and varied roofs; far skyline as fewer big blocks; mountains as smooth textured hills, not cones. Budget raised to 120,000. |
| damper-atrium v2 | PASS | in-scene LookTest 2026-12-04 | **accept** | Tight void, plated disc ball, cables, pistons, ring decks all read. Lighting it is our job. |
| rival-tower v2 | PASS | in-scene LookTest 2026-12-04 | **accept** | Fins and glowing crown read; facade a bit flat close up, fine at the distances we use. |
| rival-office v2 | PASS | in-scene LookTest 2026-12-04 | **accept** | Marble, chandelier, glass desk, art: reads as a penthouse. |
| city-plaza v2 | PASS | in-scene LookTest 2026-12-04 | **redo (street level only)** | Aerial massing and hills OK. At eye level the plaza is still an empty beige slab with plain box blocks: no shopfronts, parked cars, signs, lamps, kiosks or trees dense enough. Claude will dress the near field with the library downtown kit unless Codex v3 lands first. |
| city-plaza v3 | PASS | in-scene LookTest 2026-12-04 | **accept** | Street level now has crosswalks, lane paint, parked cars, lamps, signals, trees, kiosks and a bus. Still a little sparse and the trees are low-poly; Claude adds near-camera dressing per shot from the library. |
| tower-crane | PASS | preview 2026-12-04 | **accept** | |
| small-props | PASS | preview 2026-12-04 | **accept** | Bus reads well. |
