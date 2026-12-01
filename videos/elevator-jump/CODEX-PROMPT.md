# Codex prompt: elevator-jump

Script approved 2026-12-01 (v1). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for elevator-jump.
Read AGENTS.md and videos/elevator-jump/ASSET-BRIEF.md on branch claude/keen-brown-kfp2nk (STORY.md there has
script_status: approved).
Work on a new branch codex/elevator-jump from main. Deliver exactly these assets: elevator-car, elevator-shaft,
shaft-pit, machine-room, coffee-cup, otis-platform-1854.
Source CC0 first (Kenney, Poly Haven, Quaternius, Poly Pizza CC0); CC-BY-4.0 only with a credit line; model only if
nothing fits (most of these will need modelling).
Each asset: one self-contained uncompressed GLB in videos/elevator-jump/assets/, metres, +Y up, -Z forward, pivot,
size, triangle budget, material names and separate nodes exactly as the brief says.
The hero shots are the car interior (camera inside it) and the safety brakes clamping the guide rails: make the
safety gear blocks, rails and red governor wheel chunky and obvious. elevator-shaft is open on the -Z side (cutaway)
and tiles along Y every 3.00 m. Keep every listed node separate and named (wall_front, door_l, door_r, wall_left,
wall_right, ceiling, safety_l, safety_r, display, hitch, floor_number, sheave, governor_wheel, coffee, lid,
platform, dog_l, dog_r); sheave and governor_wheel have their origin on the axle.
Write videos/elevator-jump/assets/assets.json (elevator-shaft gets "tile": {"axis": "y", "length": 3}).
Run: node tools/check-assets.mjs videos/elevator-jump/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/elevator-jump/assets ./preview.sh /tmp/preview
Look at every preview against the brief and its Common defects list; fix and re-run until they all read right.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset,
MISSING). Do not build characters, water or effects. Do not touch files outside videos/elevator-jump/assets/.
Do not merge.
```
