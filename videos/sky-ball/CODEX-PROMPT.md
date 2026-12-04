# Codex prompt: sky-ball

Script text approved by the owner 2026-12-03 (v2); narration preview to follow. The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for sky-ball.
Read AGENTS.md, then videos/sky-ball/ASSET-BRIEF.md, SCRIPT.md and STORY.md on branch claude/keen-brown-kfp2nk
(STORY.md there must have script_status: approved).
Work on a new branch codex/sky-ball from main. Deliver exactly these assets: tower-101, damper-atrium, rival-tower,
rival-office, city-plaza, tower-crane, small-props.
Do NOT build people, sky, clouds, rain, dust, debris particles or arrows: Claude builds those in code.
Search assets/library/catalog.json first; then CC0 sources (Kenney City Kit, Poly Haven, Quaternius, Poly Pizza CC0);
CC-BY-4.0 only with a credit line; model the rest (the towers and the damper will need modelling).
Each asset: one self-contained uncompressed GLB in videos/sky-ball/assets/, metres, +Y up, -Z forward, pivot, size,
triangle budget, material names and separate nodes exactly as the brief says.
The look is locked (STYLE-LOCK.md section 3, Ricks Clips): textured, richly detailed sets with real materials and PBR
texture maps (Poly Haven textures are CC0), dense set dressing, cartoon proportions. Sets are not inked, so window
mullions, panel seams and texture are welcome. No baked lighting or painted shadows.
The camera never cuts: it flies through the whole set (see the camera route table). Every surface on the route must
hold up close, and damper-atrium must fit exactly inside tower-101's top section.
Separate nodes with origins on their pivots: damper-ball (origin at the cables' top anchor), piston-1..8; rival-tower's
top and chunk-01..NN; chair, desk, mug, binoculars, chandelier in rival-office; ticket-queue; the crane's jib and hook.
No real brands, logos, words or characters (no Damper Baby). The rival tower must not look like any real building.
Write videos/sky-ball/assets/assets.json (with "parts" for every moving node, and the notes the brief asks for).
Run: node tools/check-assets.mjs videos/sky-ball/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/sky-ball/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera route table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not touch files outside videos/sky-ball/assets/. Do not merge.
```
