# Codex prompt: sand-rails

Script approved 2026-12-03 (v5 + shot list v1). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for sand-rails.
Read AGENTS.md, then videos/sand-rails/ASSET-BRIEF.md and videos/sand-rails/SHOTLIST.md on branch claude/keen-brown-kfp2nk
(STORY.md there has script_status: approved).
Work on a new branch codex/sand-rails from main. Deliver exactly these assets: rail-yard, locomotive, flatcar-crates,
diner, beach-props.
Do NOT build people, sand streams, ice, frost, sparks or other effects: Claude builds those in code.
Search assets/library/catalog.json first (Kenney Train Kit, Quaternius); then CC0 sources (Kenney, Poly Haven,
Quaternius, Poly Pizza CC0); CC-BY-4.0 only with a credit line; model the rest.
Each asset: one self-contained uncompressed GLB in videos/sand-rails/assets/, metres, +Y up, -Z forward, pivot, size,
triangle budget, material names and separate nodes exactly as the brief says.
The look is locked (STYLE-LOCK.md): chunky stylised low-poly, clean silhouettes, flat colours, golden winter morning
on snow. No baked lighting or painted shadows: the scene's lights shade everything. Black ink outlines turn fine detail
into scribble: no rivets, thin pipes or wood-grain lines.
Separate nodes with origins on their pivots: every locomotive and flatcar wheel (origin on the axle centre, spins about X)
and the cab lever; wet-floor-sign, food-tray and its burger, fries box and cup in diner; sand-sack (origin on its bottom
front edge), beach-umbrella, bucket-shovel in beach-props.
The yard's two tracks must be 1.435 m gauge, 4.5 m apart, and the locomotive's wheels must sit exactly on them.
The diner has no words, logos or real brand look. It is open on the -Z side for cameras.
Write videos/sand-rails/assets/assets.json (with "parts" for every moving node).
Run: node tools/check-assets.mjs videos/sand-rails/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/sand-rails/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera coverage table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not touch files outside videos/sand-rails/assets/. Do not merge.
```
