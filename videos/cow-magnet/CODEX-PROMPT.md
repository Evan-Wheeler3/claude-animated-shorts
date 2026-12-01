# Codex prompt: cow-magnet

Script approved 2026-12-01 (v6 + shot list v1). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for cow-magnet.
Read AGENTS.md, then videos/cow-magnet/ASSET-BRIEF.md and videos/cow-magnet/SHOTLIST.md on branch claude/keen-brown-kfp2nk
(STORY.md there has script_status: approved).
Work on a new branch codex/cow-magnet from main. Deliver exactly these assets: pasture-ground, old-plank-fence,
hay-and-trough, vet-props. Do NOT rebuild the barn, farmhouse, split-rail fence, horizon ring or farm props: they already
exist in videos/orange-freeze/assets/ on that branch and will be reused.
Search assets/library/catalog.json first (Quaternius Ultimate Crops / Stylized Nature grass and tufts, Medieval Village
wooden fences, Fantasy Props crates and buckets); then CC0 sources (Kenney, Poly Haven, Quaternius, Poly Pizza CC0);
CC-BY-4.0 only with a credit line; model the rest.
Each asset: one self-contained uncompressed GLB in videos/cow-magnet/assets/, metres, +Y up, -Z forward, pivot, size,
triangle budget, material names and separate nodes exactly as the brief says.
The look is warm and saturated, chunky stylised low-poly. Black ink outlines turn fine detail into scribble: hay is a
few big chunky clumps with tufted edges, wire is thick, nails have big heads.
Separate nodes with their origins on their pivots: plank_0..plank_2, post_l, post_r (old fence); hay_pile, hay_bale,
feed_trough with a feed child; balling-gun with a plunger child (slides along the tube axis), cow-magnet, magnet-box,
xray-plate with a screen child facing -Z, nail_0..nail_5, wire_0, wire_1.
The brief has a "Camera coverage" table: every listed camera must see finished geometry in every direction it looks.
pasture-ground tiles every 24.00 m on X and Z; old-plank-fence tiles every 3.00 m on X.
Write videos/cow-magnet/assets/assets.json (pasture-ground "tile": {"axis": "x", "length": 24}; old-plank-fence
"tile": {"axis": "x", "length": 3}).
Run: node tools/check-assets.mjs videos/cow-magnet/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/cow-magnet/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera coverage table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not build characters, cows, water, rain, X-ray images or other effects. Do not touch files outside
videos/cow-magnet/assets/. Do not merge.
```
