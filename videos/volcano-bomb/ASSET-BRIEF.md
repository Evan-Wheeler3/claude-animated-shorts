# Asset brief: volcano-bomb (They Bombed A Volcano To Save The City)

## Story
- story-id / branch for Codex: `volcano-bomb` -> `codex/volcano-bomb`
- Setting: Hawaii's Big Island, December 1935, cartoon. Mauna Loa's black lava slopes with a glowing lava river; the
  small wooden town of Hilo below it by the bay; a volcano scientist's hut on the crater rim; an Army airfield with
  1930s biplane bombers. Script and shot list: `SCRIPT.md`, `SHOTLIST.md`.
- Feel: an adventure comedy at dusk and night, lit by lava glow (Claude does the lava, sky and lighting).
- **Look (locked, STYLE-LOCK.md section 3, Ricks Clips):** textured, richly detailed sets with real materials (PBR
  texture maps: basalt and cinder, crusted lava, weathered wood planks, corrugated iron, canvas, grass, dirt, brass,
  riveted aluminium), **dense set dressing from the first delivery** (sky-ball's v1 sets were all sent back as too
  sparse), cartoon proportions. Sets are NOT inked. Our 2D characters are 1.75 m adults; size everything against them.
- **Camera: one continuous camera through one big set (K28/K29); no visible wall clipping.** Walls the camera passes
  through must be separate nodes Claude can hide or slide away (listed per asset). Every surface on the route must
  hold up close (route table below).
- **Not Codex:** people, lava (the glowing flow itself), fire, smoke, ash, explosions, water spray, sky, clouds.
- **Hero shots:** frame 0 rides the bomber's wing in a dive with the bomb dropping (the plane must look great at 2 m);
  the lava channel bursting at the "secret spot"; the 3D cut-away of the lava tube; Hilo's main street.
- No real brands, logos or readable words. Signs, the newspaper and the chalkboard use the blank materials listed
  (Claude letters them). No national insignia or unit markings on the planes.

## Assets
Size is width (X) x height (Y) x depth (Z) in metres, +Y up, -Z forward. Tolerance +-15 % unless stated.

### `mauna-loa`
| Field | Value |
|---|---|
| Used in | L01-L02, L05, L07-L11, L14 |
| What it is | The volcano flank as one compressed cartoon landscape from the summit vent down to Hilo's edge: a broad shield slope (not a cone), summit crater with a steaming vent cone, rough black lava fields (a'a rubble and ropy pahoehoe patches), scattered ohia trees and ferns lower down, rain forest at the bottom edge where the town sits. **A lava channel** (a 15-25 m wide trough with raised levees) runs from the vent down toward the town, ending ~150 m from the town edge. Claude fills the trough with glowing lava: give its floor its own material. **The "secret spot"**, ~250 m below the vent: here the channel is roofed by a hard crust for ~60 m (a lava tube), and that roof is split into `crust-01`..`crust-08` nodes that fit together seamlessly at rest (Claude blows them apart). **Cut-away:** around the secret spot the hillside on the near side (-Z) of the tube is a separate node `cut-near` (~80 m long, origin at its bottom edge) so Claude can slide it away to show the tube in cross-section; the cut faces of the remaining ground must be finished (rock strata, the tube's round hollow with a glazed lining). |
| Size (m) | ~2400 x 600 x 1600 (vent at the top +X end, town edge at the low -X end) |
| Pivot | `bottom-center`; put the vent, the secret spot and the channel's lower end in `notes` (x,y,z) |
| Triangle budget | 160,000 |
| Materials (named) | `basalt`, `aa_rubble`, `pahoehoe`, `cinder`, `channel_floor`, `levee`, `crust`, `tube_lining`, `strata`, `ohia`, `fern`, `forest`, `steam_vent` |
| Moving parts | `crust-01`..`crust-08` (origin at each piece's centre), `cut-near` (origin at its bottom edge, slides -Z) |

### `hilo-town`
| Field | Value |
|---|---|
| Used in | L02, L04, L08-L09, L12-L14 |
| What it is | Hilo, 1935: a **~180 m wooden main street** that the camera flies down at 2-3 m height. Both sides: 14-18 two-storey false-front wooden shops with covered verandas on posts, awnings, hanging signs (blank `sign_blank`), barrels, crates, a newsstand with a stack of papers (`newspaper` node with a blank front page), a church with a white steeple, a sugar mill smokestack beyond, palm trees, power poles with wires, a 1930s car and a horse cart parked (no brands). A grassy **front yard** with a picket fence, a bungalow porch and a **garden hose** on a reel (the hose scene, L12). At the uphill end, the street runs out into a field and a **picket fence** facing the lava (`fence-post-1`..`fence-post-6`, origin at each post's base, tip over). A **schoolroom corner** for the skeptic: two walls, a window, a chalkboard (`chalkboard` blank), a desk; its open side faces the street (no wall the camera must pass through). Hilo Bay with a wharf as backdrop. Real bustle: lots of small props (pineapple crates, bananas, sacks, bicycles, milk cans, lanterns). |
| Size (m) | ~400 x 40 x 300 |
| Pivot | `bottom-center` (street level); street centreline along X |
| Triangle budget | 150,000 |
| Materials (named) | `wood_plank`, `wood_painted`, `corrugated_iron`, `veranda_roof`, `awning`, `sign_blank`, `dirt_road`, `boardwalk`, `grass`, `palm`, `steeple_white`, `smokestack_brick`, `chalkboard`, `picket`, `hose_green`, `newspaper` |
| Moving parts | `newspaper` (origin bottom-center), `fence-post-1`..`fence-post-6` (origin at the base), `pineapple-crate` (origin bottom-center; a separate `pineapple-1`..`pineapple-6`), `hose-nozzle` (origin at the hose joint) |

### `observatory-hut`
| Field | Value |
|---|---|
| Used in | L03-L05 |
| What it is | The volcano scientist's small field station on the crater rim: stone-and-timber hut, tin roof, a big **open window** facing the crater (the camera flies in and out through it: no glass, shutters open), a door. Inside, dense: a desk under the window with a **big map** of the mountain (`map` node, blank-ish terrain drawing, no words), a **wall crank telephone** (`phone-crank` node, origin at its axle), a **seismograph** with a paper drum (`drum` node, origin on its axle) and pen arm, shelves of rock samples and jars, a kerosene lantern, a pith helmet on a peg, a coat, a stool, a kettle. Outside: a weathered rail and a few instruments on posts at the rim. |
| Size (m) | ~7 x 4.5 x 6 |
| Pivot | `bottom-center` |
| Triangle budget | 40,000 |
| Materials (named) | `stone`, `timber`, `tin_roof`, `desk_wood`, `map_paper`, `brass`, `bakelite`, `glass_jar`, `rock_sample`, `canvas` |
| Moving parts | `map`, `phone-crank`, `drum` |

### `luke-field`
| Field | Value |
|---|---|
| Used in | L06 |
| What it is | A 1930s Army airfield: a mown grass strip with a dirt edge, a big arched **hangar** (open doors, the camera tracks past them, interior visible with workbenches, drums, tools), a sign panel over the door (`sign_blank`), a control shack, a fuel truck, oil drums, a windsock, palm trees, a mountain backdrop. Space for a row of **five planes** parked angled along the strip (Claude places `biplane-bomber` copies). |
| Size (m) | ~300 x 25 x 150 |
| Pivot | `bottom-center` |
| Triangle budget | 70,000 |
| Materials (named) | `grass_field`, `dirt`, `hangar_iron`, `hangar_wood`, `concrete`, `sign_blank`, `drum_metal`, `truck_paint`, `windsock` |
| Moving parts | `windsock` (origin at the pole top) |

### `biplane-bomber`
| Field | Value |
|---|---|
| Used in | L01 (frame 0 hero, 2 m from the lens), L06-L07, L11 |
| What it is | A 1930s **twin-engine biplane bomber** in the style of the Keystone B-3/B-4 (not an exact replica): long fabric-covered fuselage, two stacked wings with struts and bracing wires, an engine with a big round cowling on each side between the wings, open cockpits (pilots are 2D cards Claude places: leave seat space), fixed landing gear with big spoked wheels, twin tail. Olive drab body, yellow wings (period Air Corps colours), **no insignia, numbers or text**. **Detail for the frame-0 close-up:** rib-and-fabric texture on the wings, rivets on the engine cowlings, exhaust stubs, bracing wires, a bomb rack under the fuselage. |
| Size (m) | ~22 x 5 x 15 (wingspan along X, nose toward -Z) |
| Pivot | `bottom-center` (wheels on the ground) |
| Triangle budget | 35,000 |
| Materials (named) | `fabric_olive`, `fabric_yellow`, `cowling_metal`, `strut_wood`, `wire`, `tyre`, `bomb_steel`, `cockpit_leather`, `glass_windscreen` |
| Moving parts | `prop-left`, `prop-right` (origin at each hub, spin about Z), `bomb-1`..`bomb-4` (fat 600 lb bombs with fins, ~0.4 m wide x 1.8 m long, hanging in the rack, origin at each bomb's centre), `aileron-l`, `aileron-r` (origin on the hinge edge) |

### `small-props`
| Field | Value |
|---|---|
| Used in | L03-L05, L09, L12 |
| What it is | One GLB, nodes 1 m apart along X: `pith-helmet`, `walking-stick` (a kid's stick), `pencil`, `pocket-watch`, `garden-hose` (a coiled green hose with a brass nozzle; one straight 3 m `hose-straight` segment too), `clock` (wall clock with separate `hand-hour`, `hand-minute`, origin at the centre), `hat-straw` (to throw in the air) |
| Triangle budget | 10,000 total |
| Materials (named) | `helmet_cloth`, `wood_stick`, `pencil_paint`, `brass`, `hose_green`, `clock_face`, `straw` |

## Camera route (Claude, from the shot list; Codex builds to it)
| Lines | Camera | Sees | Covered by |
|---|---|---|---|
| L01 | 2 m from the bomber's lower wing and pilot, diving; falls with the bomb onto the channel crust; rides the blast up to a 600 m high wide | wing, engine, rack, bomb up close; channel and crust from 30 m; the whole slope down to the town | biplane-bomber, mauna-loa, hilo-town |
| L02 | flies down the lava channel at 20-40 m and onto Hilo's main street at 2-3 m height | levees, rubble, forest edge; shopfronts, verandas, crowd area, newsstand | mauna-loa, hilo-town |
| L03-L05 | whips up to the crater rim, in through the hut's open window to the desk; out again to the crowd; down onto the map | hut exterior, interior at 1-3 m (phone, seismograph, map), the rim | observatory-hut, mauna-loa |
| L06 | low fast track along the planes at 3-5 m, past the hangar doors | five bombers, props, hangar interior, field | luke-field, biplane-bomber |
| L07 | flies with the formation, dives beside the lead plane onto the secret spot | planes at 5-10 m, the slope, crust pieces bursting | biplane-bomber, mauna-loa |
| L08-L09 | lava front at the town's uphill edge; locked on the main street; the crusting front | fence posts, field, street | hilo-town, mauna-loa |
| L10-L11 | dives into the ground at the secret spot; `cut-near` slides away; tracks along the tube in cross-section | cut faces, tube lining, crust roof from below | mauna-loa |
| L12 | the front yard, 1-2 m from the hose | hose, nozzle, porch, fence | hilo-town, small-props |
| L13-L14 | cranes up over the street; whips into the schoolroom corner; pulls back to a high wide of the volcano | street from 20-60 m, chalkboard at 2 m, the whole set | hilo-town, mauna-loa |

## Common defects (Codex checks each before delivering)
- **Too sparse.** Every place the camera visits needs Ricks Clips density on the first delivery (sky-ball's first
  sets were all sent back for this).
- Crust pieces or `cut-near` with gaps or overlaps at rest, or unfinished cut faces (the cut-away must show solid
  rock strata and a clean tube, never a void or back faces).
- A wall the camera must pass through that is not open or not its own node (we never clip through walls).
- The bomber looking modern, toy-like or like a monoplane; insignia, numbers or text on it.
- A cone-shaped volcano: Mauna Loa is a broad shield.
- Flat untextured colour anywhere the camera passes close.
- Moving parts with origins off their hinge or axle; the bombs not resting in the rack.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
| mauna-loa | PASS | in-scene LookTest 2026-12-04 | **redo** | The hero set reads as smooth brown clay, not a volcano. (1) Rock: black-grey basalt everywhere (not brown), real a'a rubble texture (jagged clinker) and ropy pahoehoe sheets, spatter, cracks; dense boulders and small cones, not a few scattered pebbles. (2) Shape: broad shield with long gentle slopes and a wide summit caldera, not a hill. (3) The channel: sharp, rubbly black levees with a flat floor 15-25 m wide that clearly reads as a lava channel (ours lights the floor); not a smooth rounded trench. (4) The crust over the secret spot: a rough, cracked, slabby black crust with glowing seams (seam material `crust_seam` so we can light it), not a smooth rounded tube. (5) The cut-away: keep the layers, but rough rock faces, a round tube hollow with a glazed, drippy lining. (6) Vegetation lower down: ohia trees, ferns and grass in dense clumps toward the town. Keep all node names, pivots and the notes. Budget raised to 220,000. |
| mauna-loa v2 | PASS | in-scene LookTest 2026-12-04 (caf7cd0) | **accept** | Black basalt shield, crust slabs with lit `crust_seam`, rough cut-away faces. Lava, glow and smoke are ours. Preview: previews/mauna-loa-v2-look.jpg |
| hilo-town | PASS | in-scene LookTest 2026-12-04 | **accept** | False-front shops, verandas, palms, car read as 1935. Optional v2: more props at eye level along the boardwalks (crates, barrels, sacks, bicycles) near x -80..+40. |
| observatory-hut | PASS | in-scene LookTest 2026-12-04 | **accept** | Window, desk, map, shelves of jars, coat all read; lighting is ours. |
| luke-field | PASS | in-scene LookTest 2026-12-04 | **accept** | Hangar and field read; five planes in a row look right. |
| biplane-bomber | PASS | in-scene LookTest 2026-12-04 | **accept** | Excellent at 2 m (frame 0): riveted cowlings, fabric ribs, wires, spoked wheels. |
| small-props | PASS | in-scene LookTest 2026-12-04 | **accept** | Hose reel reads. |
