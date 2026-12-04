# Ricks Clips frame study (2026-12-04)

First real frame-by-frame study. Before this we had 17 transcripts (text only) and one video's 2 fps stills.
Source: `refs/<id>/` grabbed on the owner's Mac with `MOTION=1 DETAIL=1 tools/refs/grab.sh` (12 fps motion frames,
1 fps 720 px stills, 2 fps stills, audio, scene-change times).

| id | title | views | length |
|---|---|---|---|
| aD73kaL_PtY | The Instinct That Makes You Crash (tree) | 13.2M | 59 s |
| TRUkQ1wbV2E | How Mine Salting Worked | 7.6M | 61 s |
| R-mWVMM-LAs | Why Samurai Feared The Flying Thunder | 1.8M | 59 s |
| 7dGWuCeZ8Ic | The Prisoner Who Tunneled Into a Bank | 1.2M | 55 s |
| NpRAk-5VKlo | Why Astronauts Can't Flush in Space | 1.0M | 61 s |

Not yet grabbed (download failed on the Mac): VS1Z_Q-Klt8 (jar, 35.9M), 7xS87iActkU (railroad, 32.5M),
5WMQhPObNqQ, i4hYq1oSXTg.

## 1. Camera: measured
Method: `tools/motion.py` matches features between consecutive 12 fps frames (captions masked) and fits pan / zoom /
roll; `tools/segs.py` splits the timeline into moves (> 12 % of the frame per second) and holds.

| video | moving | moves (median) | holds (median / 80th pct / max) | new framing every | hard cuts* |
|---|---|---|---|---|---|
| tree | 62 % | 0.96 s | 0.71 / 1.22 / 2.0 s | 2.1 s | 6 |
| prisoner | 67 % | 1.92 s | 0.79 / 1.63 / 2.4 s | 3.1 s | 1 |
| astronaut | 61 % | 0.50 s | 0.50 / 1.37 / 3.3 s | 2.5 s | 7 |
| samurai | 69 % | 1.58 s | 0.58 / 1.25 / 2.5 s | 2.8 s | 3 |
| mine | 68 % | 1.17 s | 0.58 / 1.08 / 2.5 s | 2.8 s | 14 |

*scene-change detector; several are flashes, dust wipes or fast whips, not cuts.

What that looks like (tree, 0-6 s at 12 fps): close on the farmer planting (0.8 s) -> the tree grows and the camera
swoops back and up in ~0.5 s to a wide of tree + road -> holds ~1.5 s while a car drives in -> pushes in ~0.5 s as it
hits -> holds ~1.3 s on the farmer and a rolling tyre -> cranes up ~0.6 s to a high aerial of the empty road -> holds.
**Rule: a smooth, eased move of 0.5-2 s lands on each new framing as its word is spoken; hold 0.5-1.5 s (never more
than ~3 s) while something moves inside the frame; then the next move.** The camera is moving two thirds of the time.
It is not a slow continuous drift, and it is not a cut every 2 s: it is a chain of quick, smooth swoops.

## 2. Transitions between places
Each video visits 3-6 places. Ways across, in order of use: a camera move that carries over (fly out of the cell,
through a 3D cross-section of the ground, up into the vault); a fast whip with motion blur; a 0.3-0.5 s crossfade;
a full-frame wipe made of the story's own stuff (a dust cloud, a white explosion flash, smoke).

## 3. Sets and assets
- Rich, textured 3D sets: rock, wood planks, grass blades, asphalt, metal with real materials, not flat colours.
  Lots of set dressing (lanterns, crates, posters, signs, tables of props). Real lighting: warm lamplight pools,
  moonlight, light shafts, bloom, soft depth of field. Mood lighting changes for the explanation (the tree video goes
  to a dark, rainy night).
- Words live in the world, not as overlays: road signs ("TARGET FIXATION"), screens ("NO FLUSHING TONIGHT",
  "OFF COURSE"), a "DAYS SINCE LAST CRASH" board, newspaper headlines, a mine sign.
- Explanations are 3D macro shots of the real object (the fuse on its spool, gold dust on a plate, a gold pan) or a
  3D cut-away (the ground in layers with the tunnel through it). No 2D diagram boards, no magnifier bubbles.

## 4. Characters
- 2D cards in the same family as ours: round white heads, thin black limbs, outfits, hats.
- Framed big: medium shots with the head 25-40 % of the frame width, frequent face close-ups filling the frame,
  extreme close-ups for reactions (eyes, sweat, glasses glint). Wides are short and used to show a place or a crowd.
- Crowds are common (5-15 extras in the samurai camp, the prison canteen, the mine).
- Faces change on almost every caption word; characters hold and use props constantly.

## 5. Captions
One or two words at a time, white bold with a black outline, centred about 70 % down the frame. (Ours: a read-along
line with the current word highlighted.)

## 6. Where we differ most (for the owner)
1. **Camera rhythm:** ours cut every 2-2.5 s or drifted; theirs swoops smoothly to a new framing every 2-3 s.
2. **Set quality:** theirs are textured and richly lit; ours are chunky low-poly with flat colours (STYLE-LOCK world
   rule 3). This is the biggest visual gap and is a locked rule, so it is the owner's call.
3. **Explanations:** theirs are in-world 3D (macro shots, cut-aways, signs); ours used 2D bubbles and tags.
4. **Captions:** 1-2 words vs our read-along line.
5. **Framing:** they go much closer on faces and use crowds.
