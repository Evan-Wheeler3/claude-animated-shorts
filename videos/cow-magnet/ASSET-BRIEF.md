# Asset brief: cow-magnet (Why Farmers Feed Their Cows Magnets)

## Story
- story-id / branch for Codex: `cow-magnet` → `codex/cow-magnet`
- Setting and period: present-day small family farm, the same farm as orange-freeze (red barn, white farmhouse,
  split-rail fence, horizon of trees and hills) but on the pasture side: open grass, an OLD weathered plank fence by
  the barn, a hay pile, a feed trough. One night-storm scene; the rest is warm daylight. A vet's X-ray plate.
- Feel: warm, saturated, comedic rivalry between two neighbours.
- Look: chunky stylised low-poly, clean silhouettes, simple flat or painted colours (ink is drawn on every edge, so no
  fine noise). Our 2D characters are ~1.75 m tall adults; the cows are 2D cards too (~1.45 m at the shoulder). Size
  props against those.
- **Reuse, do not rebuild:** `videos/orange-freeze/assets/` on branch `claude/keen-brown-kfp2nk` already has red-barn,
  farmhouse-porch, split-rail-fence, horizon-ring, grove-ground and farm-props. Deliver only the assets below.
- **Hero shots:** the magnet sliding down the balling-gun tube (frame 0), nails raining into the hay, the X-ray plate,
  the magnet in close-up with nails stuck to it.

## Assets
Size is width (X) × height (Y) × depth (Z) in metres, +Y up, −Z forward. Tolerance ±15 % unless stated.

### `pasture-ground`
| Field | Value |
|---|---|
| Used in shots | 1-6, 8, 9, 14-17 (characters and cows stand on it; close-up to wide) |
| What it is | A 24 × 24 m tile of pasture: short grass with a few chunky tufts and clover patches, a trampled dirt patch near one edge |
| Size (m) | 24 × 0.3 × 24 |
| Pivot | `bottom-center` |
| Triangle budget | 6,000 |
| Materials (named) | `grass`, `dirt`, `tuft` |
| Tiling | tiles along X and Z every 24.00 m exactly |

### `old-plank-fence`
| Field | Value |
|---|---|
| Used in shots | 3 (a storm tears it apart), backgrounds of 4-6 |
| What it is | A weathered grey board fence by the barn: two posts, three horizontal planks, **visible chunky nail heads** at every joint, one plank already sagging |
| Must read as | Old and nail-studded; the planks will be pulled off one by one by the wind |
| Size (m) | 3.0 × 1.4 × 0.2 |
| Pivot | `bottom-center` |
| Triangle budget | 2,500 |
| Materials (named) | `wood_old`, `nail` |
| Moving parts | none rotating; **each plank its own node** `plank_0..plank_2` (origin at the plank's centre) and posts `post_l`, `post_r`, so Claude can rip planks off |
| Tiling | tiles along X every 3.00 m exactly |

### `hay-and-trough`
| Field | Value |
|---|---|
| Used in shots | 4 (nails rain into the hay), 5 (the neighbour's cow ignores her trough), 8 (Daisy chews hay) |
| What it is | One GLB with separate nodes: `hay_pile` (a loose mound 2.4 × 1.1 × 2.0 m made of a few big chunky clumps with straw-tuft edges), `hay_bale` (a square bale 1.0 × 0.45 × 0.5 m with two twine bands), `feed_trough` (a wooden trough 2.0 × 0.6 × 0.6 m on two trestle legs, filled with hay/feed, its own `feed` child) |
| Size (m) | each node at the size above, nodes spaced 3 m apart along X |
| Pivot | `bottom-center` for each node |
| Triangle budget | 8,000 total |
| Materials (named) | `hay`, `twine`, `wood`, `feed` |

### `vet-props`
| Field | Value |
|---|---|
| Used in shots | 1 (balling gun + magnet), 4 (nails, wire), 9-10 (X-ray plate; magnet with nails), 13 (magnet, nails), 16-17 (magnet box, magnet) |
| What it is | One GLB with separate nodes, each `bottom-center`, spaced 1 m apart along X: `balling-gun` (a steel tube 0.6 m long, 4 cm diameter, with a plunger handle `plunger` as a child node that slides along the tube's axis; tube axis along X), `cow-magnet` (a smooth grey rod 8 × 1.2 cm with rounded ends, chunky; real size), `magnet-box` (a small cardboard box 0.15 × 0.08 × 0.1 m with a red band and a white horseshoe-magnet pictogram as colour blocks, no words), `xray-plate` (a portable panel 0.6 × 0.5 × 0.04 m on a short handle, a glowing screen face as its own node `screen` facing −Z), `nail_0..nail_5` (rusty nails 8-12 cm, chunky heads, a couple bent), `wire_0`, `wire_1` (curls of baling wire, chunky, ~15 cm) |
| Size (m) | each node at real size |
| Triangle budget | 6,000 total |
| Materials (named) | `steel`, `magnet`, `cardboard`, `paint`, `plastic`, `screen`, `rust`, `wire` |
| Moving parts | `plunger` (slides; origin at the tube's back end), none rotating |

## Camera coverage (Claude filled in from the shot list; Codex builds to it)
The sky, rain, lightning, X-ray glow, cross-section diagrams, cows and people are Claude's.

| Shot | Camera (position -> target, lens) | In frame behind / around | Covered by |
|---|---|---|---|
| 1 | 1.2 m from the cow's head, the tube entering her mouth, 40 mm | the grower's hands, pasture, barn behind | vet-props balling-gun + cow-magnet, pasture-ground, red-barn (orange-freeze) |
| 2 | 3 m from the neighbour at the fence, 45 mm | split-rail fence, pasture, farmhouse far behind | split-rail-fence, farmhouse-porch (orange-freeze), pasture-ground, horizon-ring |
| 3 | wide at night, 8 m from the old fence, 30 mm | the barn wall behind the fence, flying planks | old-plank-fence (tiled ×3), red-barn, pasture-ground, horizon-ring |
| 4 | close on the hay pile, 1.5 m, looking down 40° | hay, a bale, nails and wire falling in | hay-and-trough, vet-props nails/wires |
| 5-6 | 3-4 m from the neighbour's cow at her trough, low | trough, pasture, fence, barn | hay-and-trough feed_trough, pasture-ground, split-rail-fence, red-barn |
| 8 | 2 m from Daisy by the hay pile | hay, pasture, barn | hay-and-trough, pasture-ground, red-barn |
| 9 | 3 m, the vet holding the X-ray plate beside Daisy | pasture, barn | vet-props xray-plate, pasture-ground, red-barn |
| 10 | tight on the plate's screen | the screen only (Claude draws the X-ray image) | vet-props xray-plate `screen` |
| 14 | 3 m inside the barn door: a shelf with a magnet box, cows beyond | barn interior wall | red-barn + a simple shelf (Claude) |
| 16-17 | wide side-on at the fence, then the cow's face | fence, both pastures, horizon | split-rail-fence, pasture-ground, horizon-ring, vet-props magnet-box + cow-magnet |

## Common defects (Codex checks for each before delivering)
- Wrong size for a person or a cow (the hay pile reaches a cow's chest, the trough her knees).
- Tiling pieces that don't meet (`pasture-ground` on X and Z, `old-plank-fence` on X).
- Detail too fine for ink outlines (thin straws, thin wire): make straw clumps and wire chunky.
- Nodes Claude needs merged into one mesh: check every node name above exists.
- Any camera in the coverage table seeing the edge of the world or an unfinished back side.

## Acceptance (Claude fills in at stage 3)
| Asset | Checker | Rough still (our scene) | Verdict | Notes / fix requested |
|---|---|---|---|---|
