# Codex prompt: orange-freeze

Script approved 2026-12-01 (v2 + shot list v1). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for orange-freeze.
Read AGENTS.md, then videos/orange-freeze/ASSET-BRIEF.md and videos/orange-freeze/SHOTLIST.md on branch
claude/keen-brown-kfp2nk (STORY.md there has script_status: approved).
Work on a new branch codex/orange-freeze from main. Deliver exactly these assets: orange-tree, orange-tree-iced,
sprinkler-riser, grove-ground, horizon-ring, split-rail-fence, farmhouse-porch, red-barn, farm-props.
Search assets/library/catalog.json first: Quaternius Ultimate Crops orange-1..4 / orange-crop are a CC0 base for the tree;
Medieval Village wooden fences for the fence; Stylized Nature trees for the horizon treeline; Fantasy Props mug and crates.
Then CC0 sources (Kenney, Poly Haven, Quaternius, Poly Pizza CC0); CC-BY-4.0 only with a credit line; model the rest.
Each asset: one self-contained uncompressed GLB in videos/orange-freeze/assets/, metres, +Y up, -Z forward, pivot,
size, triangle budget, material names and separate nodes exactly as the brief says.
The look is warm and saturated, chunky stylised low-poly: big leaf clumps, not many tiny leaves (black ink outlines turn
fine detail into scribble). Every orange on the trees is its own node (orange_00..orange_23) on the outside of the
canopy; the iced tree has a matching ice_00..ice_23 shell per orange plus an icicles node. The barn's dial thermometer
needle (therm_needle), the sprinkler head, the tap handle, the clock hands and the cash-box lid are separate nodes with
their origins on their pivots.
NEW: the brief has a "Camera coverage" table. Build so that every listed camera sees finished geometry in every
direction it looks: no world edge, no open back sides. grove-ground tiles every 24.00 m on X and Z; the horizon-ring
closes the view on all sides.
Write videos/orange-freeze/assets/assets.json (grove-ground "tile": {"axis": "x", "length": 24}; split-rail-fence
"tile": {"axis": "x", "length": 3}; cash-box lid in "parts").
Run: node tools/check-assets.mjs videos/orange-freeze/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/orange-freeze/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera coverage table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not build characters, water, ice glints or other effects. Do not touch files outside videos/orange-freeze/assets/.
Do not merge.
```
