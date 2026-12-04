# volcano-bomb: retrospective (2026-12-04)

Status: owner approved everything on 2026-12-04, after the v3 coast fix. Final render: `render-volcano-bomb` release, request v3.

## What cost the most (and the rule now in the repo)
| What happened | Rounds | Rule / check now |
|---|---|---|
| Wide shots showed the mountain GLB as a rectangle with cliff edges, and the town as its own green slab on the sea | ~5 | `ANIMATION-PLAYBOOK.md` §12: one shared land mesh with an apron off hero terrain, noisy rock→grass blend, asset ground slabs hidden; `ASSET-BRIEF-TEMPLATE.md` common defect (no ground slabs, low terrain edges) |
| New land rendered black whatever its colour (a cloned GLB material with aoMap/normalMap on custom geometry) | 3 | §12 pitfall: fresh `MeshStandardMaterial({map})`; debug with forced red, then hide the mesh |
| Coast built from half-planes and `max()`: straight shores, the bay cutting into the mountain, the wharf on dry land | 4 | §12: hand-drawn island outline, Chaikin-smoothed, signed distance plus wiggles; ASCII map check before any render |
| Far land at sea level turned into a giant beach | 1 | §12: rolling hills away from coast and town |
| `dbg.sh` hid bundle errors (risk: stills of old code) | – | `dbg.sh` now fails loudly |
| A farm render started before the owner's last look changes, then cancelled twice | 2 | Trigger the farm render only after the owner says the look is done |

## Token cost: why so much iteration
- Each fix was checked with full-scene stills (about 1 minute each at 0.3 scale). Cheap checks would have caught most
  problems first: an ASCII coast map, a forced-colour material test, a numeric check that every footprint is on land.
- The world layout (coast, town, mountain margins) was improvised shot by shot instead of drawn as a map at stage 3.
- Do this next time: draw the map first, build §12 once, render one far-orbit contact sheet, show the owner.
