# Codex prompt: volcano-bomb

Script approved by the owner 2026-12-04 (v3). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for volcano-bomb.
Read AGENTS.md, then videos/volcano-bomb/ASSET-BRIEF.md, SCRIPT.md, SHOTLIST.md and STORY.md on branch
claude/keen-brown-kfp2nk (STORY.md there must have script_status: approved).
Work on a new branch codex/volcano-bomb from main. Deliver exactly these assets: mauna-loa, hilo-town,
observatory-hut, luke-field, biplane-bomber, small-props.
Do NOT build people, lava (the glowing flow), fire, smoke, ash, explosions, water spray, sky or clouds: Claude builds those in code.
Search assets/library/catalog.json first; then CC0 sources (Kenney, Poly Haven, Quaternius, Poly Pizza CC0);
CC-BY 3.0/4.0 only with a credit line; model the rest (the volcano with its channel, crust pieces and cut-away, and the
1930s biplane bomber will need modelling or heavy modification).
Each asset: one self-contained uncompressed GLB in videos/volcano-bomb/assets/, metres, +Y up, -Z forward, pivot,
size, triangle budget, material names and separate nodes exactly as the brief says.
The look is locked (STYLE-LOCK.md section 3, Ricks Clips): textured, richly detailed sets with real materials and PBR
texture maps (Poly Haven textures are CC0), DENSE set dressing on the first delivery, cartoon proportions. Sets are not
inked. No baked lighting or painted shadows.
The camera never cuts and never clips through walls: it flies through the whole set (see the camera route table).
Every surface on the route must hold up close; walls the camera passes are open or their own nodes; the cut-away faces
are finished. The bomber is seen 2 m from the lens on frame 0: give it real detail.
No real brands, logos, readable words, insignia or numbers. Signs, the newspaper and the chalkboard use the blank materials.
Write videos/volcano-bomb/assets/assets.json (with "parts" for every moving node, and the notes the brief asks for).
Run: node tools/check-assets.mjs videos/volcano-bomb/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/volcano-bomb/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera route table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not touch files outside videos/volcano-bomb/assets/. Do not merge.
```
