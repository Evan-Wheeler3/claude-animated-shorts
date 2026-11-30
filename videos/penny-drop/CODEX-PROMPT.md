# Codex prompt: penny-drop

Script approved 2026-11-30 (v8). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for penny-drop.
Read AGENTS.md and videos/penny-drop/ASSET-BRIEF.md on branch claude/keen-brown-kfp2nk (STORY.md there has
script_status: approved).
Work on a new branch codex/penny-drop from main. Deliver exactly these assets: penny, skyscraper, deck-section,
city-building-a, city-building-b, city-building-c, city-building-d, street-segment, street-props, tower-base,
dummy-head, banknote, concrete-chunks.
Source CC0 first (Kenney, Poly Haven, Quaternius, Poly Pizza CC0; the Quaternius Downtown City MegaKit is already in
assets/library/downtown-city-megakit); CC-BY-4.0 only with a credit line; model only if nothing fits.
Each asset: one self-contained uncompressed GLB in videos/penny-drop/assets/, metres, +Y up, -Z forward, pivot,
size, triangle budget, material names and separate nodes exactly as the brief says.
The penny is filmed in extreme close-up: real size (19.05 x 1.52 mm) but chunky relief (bust in profile on the
front, shield on the back, raised rims, smooth edge), copper. The skyscraper's deck (y = 320) and lower setback roof
(y = 300, 3 m further toward -Z) must be at exact heights. dummy-head keeps gel, skull, jaw and stand as separate nodes.
Write videos/penny-drop/assets/assets.json.
Run: node tools/check-assets.mjs videos/penny-drop/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/penny-drop/assets ./preview.sh /tmp/preview
Look at every preview against the brief and its Common defects list; fix and re-run until they all read right.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset,
MISSING). Do not build characters, water or effects. Do not touch files outside videos/penny-drop/assets/.
Do not merge.
```
