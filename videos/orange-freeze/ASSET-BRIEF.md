# Asset brief: orange-freeze (Why Farmers Spray Water Before A Freeze)

## Story
- story-id / branch for Codex: `orange-freeze` → `codex/orange-freeze`
- Setting and period: present-day small family orange grove in rural Florida, flat land with a treeline and low hills
  on the horizon. Two neighbouring groves split by a wooden split-rail fence; a white farmhouse with a porch; a red barn
  with a big dial thermometer on its front wall. Three lighting moods: golden dusk, deep-blue moonlit night with the
  trees glittering in ice, golden sunrise.
- Feel: warm, saturated, playful (the opposite of our last video's grey steel). Comedic rivalry between two neighbours.
- Look: chunky stylised low-poly, clean readable silhouettes, simple flat or painted colours. Black ink is drawn on
  every edge, so avoid fine noisy detail. Our 2D characters are ~1.75 m tall (adults); size props to match.
- **Hero shots:** frame 0 (the grower spraying a hose up into an orange tree at dusk), an orange sealed inside a clear
  ice shell (macro), the grove glittering at midnight, an orange split open with ice inside.

## Assets
Size is width (X) × height (Y) × depth (Z) in metres, +Y up, −Z forward = the side that faces the camera most.
Tolerance ±15 % unless stated. Search the library first: `assets/library/catalog.json` has Quaternius **Ultimate Crops**
`orange-1..4`, `orange-crop`, `orange-harvested` (CC0), Medieval Village wooden fences, Stylized Nature trees, bushes and
grass, Fantasy Props crates, mug, buckets and tables.

### `orange-tree`
| Field | Value |
|---|---|
| Used in shots | 1, 2, 4, 5, 8, 10, 12, 14-16, 24 (close-up to wide; a camera is 0.3 m from one orange) |
| What it is | A young, healthy orange tree, ~2.4 m tall, round dense canopy, short trunk, **heavy with bright oranges** |
| Must read as | "Orange tree" at a glance: deep green round canopy, lots of saturated orange fruit on the OUTSIDE of the canopy |
| Avoid | Tiny noisy leaves (ink turns them to scribble); fruit hidden inside the canopy; a palm-like or apple-like shape |
| Size (m) | 2.2 × 2.4 × 2.2 |
| Pivot | `bottom-center` |
| Triangle budget | 15,000 |
| Materials (named) | `bark`, `leaf`, `orange_peel` |
| Moving parts | none; but **every orange is its own node** `orange_00` … `orange_23` (24 fruit, 8-9 cm diameter, origin at the fruit centre) so Claude can ice, frost or swap them one by one; `canopy` and `trunk` separate nodes |
| Search hints | Quaternius Ultimate Crops `orange-*` as the base (CC0); enlarge and enrich the canopy, add the fruit as nodes |

### `orange-tree-iced`
| Field | Value |
|---|---|
| Used in shots | 8, 9, 12, 16, 24 |
| What it is | The same tree, same node layout, coated in ice: a clear shell around every orange (`ice_00` … `ice_23`, each the parent's sibling, centred on its orange, ~1 cm thick), a glaze on the canopy, chunky icicles hanging from the canopy rim; branches sag slightly but nothing breaks |
| Must read as | "Encased in ice" at phone size: glossy, chunky shells and icicles, not a white frost dusting |
| Size (m) | 2.2 × 2.4 × 2.2 (icicles may extend 0.15 m below the canopy) |
| Pivot | `bottom-center` |
| Triangle budget | 25,000 |
| Materials (named) | `bark`, `leaf`, `orange_peel`, `ice` (Claude makes it transparent and glossy) |
| Moving parts | none; `orange_NN` and `ice_NN` nodes as above, `icicles` one node |

### `sprinkler-riser`
| Field | Value |
|---|---|
| Used in shots | 1, 8, 16, 24 (beside the trees, spraying over them) |
| What it is | A tall over-tree irrigation riser: a pipe from the ground to 3.2 m, a brass impact sprinkler head on top |
| Must read as | "Sprinkler" next to a 2.4 m tree; the head is chunky enough to see at 10 m |
| Size (m) | 0.4 × 3.4 × 0.4 |
| Pivot | `bottom-center` |
| Triangle budget | 2,000 |
| Materials (named) | `pipe`, `brass` |
| Moving parts | `head` (origin on the vertical pipe axis at the top) so Claude can spin it around Y |

### `grove-ground` and `horizon-ring`
| Field | Value |
|---|---|
| Used in shots | every outdoor shot |
| What it is | **grove-ground:** a 24 × 24 m tile of sandy soil with grass strips between two rows of tree mounds (trees placed by Claude), a thin irrigation line along each row. **horizon-ring:** a ring of treeline and low rolling hills, inner radius 150 m, outer 400 m, open in the middle, so every camera direction ends in trees and hills, never the edge of the world |
| Must read as | Ground: a tended grove floor with readable rows. Ring: a soft distant horizon (it will be in fog/depth of field) |
| Size (m) | grove-ground 24 × 0.3 × 24; horizon-ring 800 × 60 × 800 |
| Pivot | `bottom-center` |
| Triangle budget | grove-ground 6,000; horizon-ring 15,000 |
| Materials (named) | grove-ground `soil`, `grass`, `pipe`; horizon-ring `trees`, `hills` |
| Tiling | grove-ground tiles along X and Z every 24.00 m exactly |

### `split-rail-fence`
| Field | Value |
|---|---|
| Used in shots | 6, 7, 25 (a character leans on it; close-up) |
| What it is | Weathered wooden split-rail fence: posts and three chunky rails |
| Size (m) | 3.0 × 1.2 × 0.3 (top rail at 1.1 m: a 1.75 m man leans his forearms on it) |
| Pivot | `bottom-center` |
| Triangle budget | 1,500 |
| Materials (named) | `wood` |
| Tiling | tiles along X every 3.00 m exactly |
| Search hints | Medieval Village `prop-woodenfence-*` as a base |

### `farmhouse-porch` and `red-barn`
| Field | Value |
|---|---|
| Used in shots | farmhouse: 16 (he sips coffee on the porch), backgrounds of 1, 5, 12; barn: 3 (close-up on its thermometer), backgrounds of 5, 6 |
| What it is | **farmhouse-porch:** a white one-storey Florida farmhouse with a deep front porch, steps, posts, a rocking chair, screen door, windows; closed on all sides (seen from the grove). **red-barn:** a classic red barn with white trim, big doors, and a **giant round dial thermometer** (1.2 m dial, white face, big black numbers every 10°F from 0 to 100, a red band at 28°F and below) on its front wall at 3 m height |
| Size (m) | farmhouse 12 × 6 × 10; barn 12 × 9 × 14 |
| Pivot | `bottom-center` |
| Triangle budget | 15,000 each |
| Materials (named) | farmhouse `wall`, `roof`, `trim`, `window`, `wood`; barn `wall`, `roof`, `trim`, `dial`, `needle` |
| Moving parts | barn `therm_needle` (origin at the dial centre, rotates about Z; resting at 50°F) |
| Part sizes | porch floor 0.6 m up; porch depth 2.5 m; rocking chair seat 0.45 m |

### `farm-props`
| Field | Value |
|---|---|
| Used in shots | 1 (hose), 5 (cash box on a crate), 11 and 13 (garden tap + hose), 4 (clock dial), 14-15 (branch thermometer), 16 (mug), 17 (peeled orange), 18 (split iced orange), 19-23 (orange alone; cutaway; hand warmer) |
| What it is | One GLB with these separate nodes, each `bottom-center`, spaced 1 m apart along X: `garden-tap` (a standpipe tap on a post, `tap_handle` a child node, origin on its spindle), `hose-coil` (a green garden hose coiled on the ground with a spray nozzle end), `cash-box` (tin box 0.3 × 0.12 × 0.2, `lid` hinged at the back edge), `clock-dial` (a big pocket-watch face 0.3 m across standing on its edge, `hand_hour` and `hand_min` children with origins at the centre), `branch-thermometer` (a small dial thermometer 0.12 m across with a hook, `needle` child), `mug` (or reuse Fantasy Props `mug`), `orange-whole`, `orange-peeled` (peeled fruit with segments readable + 3 peel curls), `orange-split-iced` (two halves `half_l`, `half_r`, with crystal ice inside, material `ice`), `orange-cutaway` (a half orange 0.25 m across, hero-scaled, showing peel, white pith and flesh, the cut face toward −Z), `hand-warmer` (a clear pouch 0.12 × 0.02 × 0.09 with a small metal disc, `liquid` and `crystal` children of the same shape) |
| Size (m) | each node at real size except `orange-cutaway` (hero scale, stated above) |
| Triangle budget | 15,000 total |
| Materials (named) | `metal`, `brass`, `hose`, `tin`, `dial`, `needle`, `orange_peel`, `orange_flesh`, `pith`, `ice`, `pouch`, `crystal`, `ceramic` |
| Moving parts | `lid` on the cash box: resting closed, hinge on the back edge, opens upward (`"parts"` in assets.json) |

## Camera coverage (Claude filled in from the shot list; Codex builds to it)
Anything in frame that no asset covers is a gap. The sky dome, fog, water spray, ice glints, frost and characters are
Claude's.

| Shot | Camera (position -> target, lens) | In frame behind / around | Covered by |
|---|---|---|---|
| 1 | low, 1.5 m from the grower, looking up past him into the tree, 35 mm | the tree, the next trees in the row, dusk sky, farmhouse far behind | orange-tree, grove-ground, farmhouse-porch, horizon-ring |
| 2 | 0.4 m from the fruit, 85 mm | canopy, out-of-focus row | orange-tree |
| 3 | 2 m from the barn wall, 50 mm | the dial and red barn boards | red-barn |
| 4 | macro on one orange + the clock dial beside it | canopy behind, soft | orange-tree, farm-props clock-dial |
| 5 | crane 8 m up over the grove, 28 mm | rows of trees, the fence, barn, farmhouse, horizon | grove-ground (tiled 3 × 3), orange-tree, split-rail-fence, red-barn, farmhouse-porch, horizon-ring, farm-props cash-box + crate |
| 6-7 | 2.5 m in front of the neighbour at the fence, 50 mm | fence, his grove, our grove and the grower small behind | split-rail-fence, grove-ground, orange-tree, horizon-ring |
| 8 | dolly along a row at night, 35 mm | iced trees both sides, sprinklers, the row receding | orange-tree-iced, sprinkler-riser, grove-ground, horizon-ring |
| 9 | macro orbit around one iced orange, 100 mm | iced canopy, soft | orange-tree-iced |
| 10 | same as 9 on the neighbour's tree | dry canopy | orange-tree |
| 11, 13 | 3 m from the neighbour at the tap, 40 mm | tap, hose, his trees, the fence | farm-props garden-tap + hose-coil, orange-tree, split-rail-fence |
| 12 | wide sunrise over both groves, 24 mm | iced grove, plain grove, fence, horizon | orange-tree-iced, orange-tree, split-rail-fence, grove-ground, horizon-ring |
| 14-15 | close on the neighbour's oranges and the branch thermometer | canopy | orange-tree, farm-props branch-thermometer |
| 16 | 4 m from the porch, 40 mm | porch, rocking chair, the grove beyond the rail | farmhouse-porch, orange-tree-iced, sprinkler-riser |
| 17-18 | close-ups on hands and fruit | soft grove | farm-props orange-peeled, orange-split-iced |
| 19-23 | a simple white table set (Claude's) | plain backdrop | farm-props orange-whole, hand-warmer, orange-cutaway |
| 24 | crane down over the grove at dawn | iced grove, sprinklers, horizon | as shot 8 + horizon-ring |
| 25 | two-shot at the fence | fence, both groves | split-rail-fence, orange-tree, grove-ground |

## Common defects (Codex checks for each before delivering)
- Parts the wrong size for a person (the fence top rail must hit a 1.75 m man's forearms, not his chin; the tree is
  taller than him but not a forest giant).
- Tiling pieces that don't meet (`grove-ground` along X and Z, `split-rail-fence` along X).
- Detail too fine for black ink outlines: canopy built from many tiny leaf cards turns to scribble; use a few big
  chunky leaf clumps.
- Fruit hidden inside the canopy, or oranges that aren't separate nodes.
- Any camera in the coverage table seeing the edge of the world or an unfinished back side.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
