# Codex prompt: hex-pencil

Script approved 2026-12-02 (v2 + shot list v1). The brief is on branch `claude/keen-brown-kfp2nk` (not yet on main).

```text
Deliver assets for hex-pencil.
Read AGENTS.md, then videos/hex-pencil/ASSET-BRIEF.md and videos/hex-pencil/SHOTLIST.md on branch claude/keen-brown-kfp2nk
(STORY.md there has script_status: approved).
Work on a new branch codex/hex-pencil from main. Deliver exactly these assets: drafting-office, drafting-desk, desk-props.
Do NOT build pencils, people or effects: Claude builds the pencils in code.
Search assets/library/catalog.json first (Kenney Furniture Kit, Quaternius furniture/interior packs); then CC0 sources
(Kenney, Poly Haven, Quaternius, Poly Pizza CC0); CC-BY-4.0 only with a credit line; model the rest.
Each asset: one self-contained uncompressed GLB in videos/hex-pencil/assets/, metres, +Y up, -Z forward, pivot, size,
triangle budget, material names and separate nodes exactly as the brief says.
The look is warm, sunny, chunky stylised low-poly. Black ink outlines turn fine detail into scribble: books and plans are
colour blocks, no wood-grain lines.
Separate nodes with origins on their pivots: door (hinge edge, closed, opens inward +Z around +Y) in drafting-office;
top (origin at the centre of its low edge) in drafting-desk; pencil-cup, desk-lamp, paper-stack, coffee-mug in desk-props.
The drafting desk top tilts ~12 degrees, low edge toward -Z, with NO ledge or lip: pencils must be able to roll off it.
The office is open on the -Z side for cameras; every camera in the brief's "Camera coverage" table must see finished
geometry in every direction it looks.
Write videos/hex-pencil/assets/assets.json (with "parts" for door and top).
Run: node tools/check-assets.mjs videos/hex-pencil/assets/assets.json and fix the files until every asset passes.
Then render previews: cd templates/holdup/remotion && npm ci && ASSETS_DIR=../../../videos/hex-pencil/assets ./preview.sh /tmp/preview
Look at every preview against the brief, the camera coverage table and the Common defects list; fix and re-run until
they all read right at phone size.
Commit and push. Reply in the AGENTS.md reply format (branch, SHA, checker output, preview notes per asset, MISSING).
Do not touch files outside videos/hex-pencil/assets/. Do not merge.
```
