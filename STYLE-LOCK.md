# Hold Up: locked style (written in stone, owner 2026-12-03)

> "Perfect! Lock this in. Make sure this is the style we use for every future video. These rules are to be written in
> stone." (owner, 2026-12-03, approving the sand-rails look)

This is the look of **every** Hold Up video from sand-rails on. It is not a starting point to restyle per story. A story
may choose colours, outfits, hairstyles, expressions and sets. It may **not** change, switch off or work around anything
below. Only the owner can change this file, in their own words. Claude never loosens a rule on its own judgement.
If a story needs something the locked look can't do, ask the owner first, then add the new piece **to the shared kit**
so it rolls over too.

Reference images (the approved look): `references/style-lock/`
- `cast-backlit-frontlit.png`: the same cast lit from behind (left) and from the front (right)
- `faces.png`, `moustache.png`, `clothes-and-shading.png`

Every new story **starts from the shared kit** (`templates/holdup/remotion/src/kit/` + `templates/bridge/toon.ts`).
Improvements made in a story go back with `bash tools/kit-sync.sh <story>`. Before the look stills (Gate B), run
`bash tools/check-style.sh <story>`. It must print `STYLE LOCK: PASS`.

## 1. Characters
1. **Reference build:** `refStyle({...})` gives a white face, black stick limbs and the bold face. `refStyle` turns on
   hand-drawn ink and iris eyes by default. Never turn `hand` off.
2. **Hand-drawn ink** (`HAND` in toon.ts): warm dark-brown ink (#2a1c17), wobbling line weight, slightly jittered shapes.
   Never clinical pure-black uniform outlines or perfect geometric shapes.
3. **Eyes:** real eye whites, a coloured iris (`iris:` per character), a pupil and a catchlight.
   - **Both eyes always match.** One eye closed only via the explicit `wink` expression, and only when the script calls for a wink.
4. **Hair** (`hat: 'hair'`, `hairStyle: 'short' | 'messy' | 'slick' | 'curly' | 'balding'`):
   - Built from overlapping locks, each its own outlined shape. The silhouette gets heavy ink; lock edges get thin lines with a few strands.
   - Balding and curly use round puffs.
   - Never a flat blob with lines on it.
5. **Facial hair:**
   - `stache: 'walrus' | 'handlebar' | 'chevron' | 'pencil'` (colour = `moustache`), `beard: 'full' | 'chin' | 'stubble'`, `brows: '<colour>'` for bushy brows.
   - All are filled, outlined shapes with strands.
   - Walrus lobes are rounded (zigzags read as teeth).
   - A handlebar is two tapered halves parted under the nose, with waxed tips curling up to cheek height.
   - White-haired characters are grey (#bcb6ad), never pure white.
6. **Hats sit ON the head, almost 3D, like the hair** (owner 2026-12-03: "not filled in skin tight").
   - A hat has its own crown with volume, standing above and a little wider than the skull, plus a band round the head.
   - A peak or bill is hinged under the band (never floating, never clipping) and projects over the forehead. It shades the forehead.
   - Each piece is its own outlined surface, so the scene light shades it. Brows stay visible below the bill.
   - Pieces overlap (the crown runs down under the band, the bill tucks under the band) over a solid dark underlay, so the hand-drawn wobble never opens a gap to the face. Stitch lines are a darker tone, never pale.
   - Done for the peaked `cap` (`capV3` in toon.ts). Build any new hat the same way, in the shared kit.
7. **Outfits are layered and believable:** collar, tie, waistcoat, overalls, neckerchief, glasses, badges and so on, from `kit/costume.ts`.
   - Add new pieces there, never inline in a story.
8. **Clothes fit the body:**
   - Every piece is laid out from the torso outline (`torsoTop(k, x)`), never from fixed offsets.
   - Edges that meet the body line run past it, and the torso clip trims them exactly on the line.
   - Straps go from the buckle over the chest and past the shoulder line.
   - Neck pieces wrap the base of the neck along the collar line.
   - Waistcoats open in a V, then close on the centre line.

## 2. Shading (procedural only, never painted)
1. **Nothing is painted.** No painted crescents, shadow shapes, sheen, gradient shadows or cheek shapes.
   - All light and shade comes from the scene's own lights (sun direction and colour, sky/ground ambient, lamps) and from the set's cast shadows.
   - It changes naturally when the light moves. This holds for characters, faces, clothes and everything else in the shot.
2. **Lit cards:** call `card.light()` on every character card. While drawing, every outlined shape is labelled.
   - **Body surfaces** (head, torso, limbs, hair locks) are each one full rounded form, scaled to their own size.
   - **Overlays** (clothes, straps, collars, eyes, facial hair) wrap the body under them, with a small raised cloth rim.
     Draw overlays inside `p.over(() => ...)`. Costume and face hooks already are.
3. **Contact shadows** (ambient occlusion from the shapes): a surface that sits below its neighbourhood darkens by its depth
   (under the collar, beside a strap, the neck under the head, hair onto the forehead).
   - **Face surfaces** (`p.face = true` on the head) take no shadow from shapes drawn before them, so the chin is never smudged.
   - Do not apply a draw-order rule anywhere else: it wrecked the approved hair shading.
4. **Cards receive set shadows.** An invisible twin 12 cm behind each card casts the character's shadow, so a card never shadows itself.
   - A soft light-ratio ceiling keeps white faces from blowing out in hard sun.
5. **Flat fills + paper grain** under the hand-drawn ink, with a soft 3-step toon ramp.

## 3. Light, colour, post
1. **Light rig:** `lightRig(renderer, scene, env, {pal})`: a low side sun with soft shadows and a low HDRI ambient.
   - Pick `pal` for the story's time of day; `'sunrise'` and `'day'` exist.
   - Place the sun for a readable form on the faces (side or three-quarter). Back-lit is allowed for mood, but key story beats need the face lit.
2. **Post:** `makePost(...)` uses the look v3 chain by default:
   - bloom 1.0 at threshold .97 (only the hottest highlights glow, never white faces)
   - saturation +.14, contrast +.1, vignette .38
3. **Sets match Ricks Clips (owner 2026-12-04, replaces the old "chunky low-poly, flat colours" rule):**
> "Yes, copy ricksclips as closely as possible." (owner, 2026-12-04, after the frame study
> `research/ricksclips/2026-12-04-frame-study.md`)
   - Textured, richly dressed 3D sets: real materials (rock, wood planks, grass blades, asphalt, metal, glass) with
     texture maps, not flat colours. Dense set dressing (lamps, crates, posters, signs, tables of props, crowds).
   - Rich light: warm lamp pools, moonlight, light shafts, bloom, soft depth of field. The mood light changes with the
     story beat (the explanation may go dark and stormy).
   - **No ink outlines on sets** (NOINK layer): only characters and the props they hold are inked.
   - Props still go through `softShade()` (no faceted panels).
   **No ends on camera:** ground runs to the horizon (endless terrain, fog), and tracks, fences, roads, spills etc.
   continue past the frame; never a plane edge or a strip that stops.
   **Lean distant scenery (owner 2026-12-03):** far forests/crowds of props are a few hundred bigger instances (default
   ~800 tries, `farTrees` in sand-rails `yard.ts`), never thousands: the render farm has no GPU. Beyond ~150 m use
   fewer, larger shapes or a painted treeline strip; detail goes where the camera is close.

## 4. Movement (from ANIMATION-PLAYBOOK section 11, locked)
- **Camera: smooth swoops between framings, measured on Ricks Clips (owner 2026-12-03 and 2026-12-04):**
  > "there aren't really camera cuts. Rather the camera moves around in 3D space throughout the set ... If a camera cut
  > is needed it's more of a fade or crossfade ... Not rapid, just smooth"
  - The camera moves about two thirds of the time. Each move is eased, 0.5-2 s long, and lands on a new framing as
    that beat's word is spoken. Then it holds 0.5-1.5 s (never more than ~3 s) while something happens in the frame.
    A new framing every 2-3 s.
  - Each story visits 3-6 places. Get between them with a move that carries through (fly through a wall or a 3D
    cut-away), a fast blurred whip, a 0.3-0.5 s crossfade, or a full-frame wipe made of story stuff (dust, smoke, a
    flash). Hard cuts are rare.
  - Change of time: animate it in place (the sky turns, the light changes) rather than cutting.
  - **No wall clipping (owner 2026-12-04, after sky-ball):** the camera must never visibly slice through a wall, floor,
    window frame or prop: no half-wall, cross-section or interior of a mesh on screen, not even for a few frames. When
    a move has to pass through a wall, make it a clean pass: hide or cut away that wall (or a hole in it) for the moment
    the camera crosses, or hide the crossing in a whip blur, crossfade or full-frame wipe. Check every move with debug
    stills along the path (sample the camera every ~0.1 s through each crossing), not just the stops.
- **Framing:** faces big. Medium shots with the head 25-40 % of the frame width, frequent face close-ups, extreme
  close-ups for reactions. Wides are short (a place, a crowd, a reveal). Use crowds of extras where the story allows.
- The camera is never dead still for long: even a hold has a slight drift.
- Hands touch props.
- Knees bend on steps and landings.
- A face change on every stressed word.
- Motion blur on fast moves.
- Characters act the line while it is spoken.

## 5. Captions and explanations (owner 2026-12-04, to match Ricks Clips)
- **Captions:** one or two words at a time, white bold with a black outline, centred about 70 % down the frame,
  changing with the voice. No read-along line.
- **Explanations live in the world:** 3D macro shots of the real object, 3D cut-aways (the ground in layers, a wall
  sliced open), and words written on things in the scene (road signs, screens, newspapers, boards). No 2D diagram
  boards, magnifier bubbles or floating tags.

## 6. Anime framing and impacts (owner 2026-12-07 on golf-dents: "Love the style! For next video let's continue with this style")
Kept from golf-dents (code: `videos/golf-dents/remotion/src/anime.ts`, `Golf.tsx` drawOverlay / SHOTS / PANELS):
- **Impact frames** on each big hit: white flash, inverted ink silhouettes, a red frame, colour with a zoom punch and
  shake, and an ink starburst. Captions are hidden during them.
- **Manga sound words** (TINK!, THWACK!!, SPLOOSH, PLUNK!), tapered ink speed lines, focus lines on reaction faces,
  a sakuga smear on fast swings, Dutch angles on dramatic shots, and a slanted three-panel manga page for a wind-up.
- Characters, sets and the lit-card look stay as sections 1-5: the anime layer goes over our look, not instead of it.

Owner asks for the next video (2026-12-07):
- **No blurry subjects, ever.** The lens blur must focus on the shot's subject (the anchored character or object),
  not on the look point. Every shot gets a check that the subject's blur circle is near zero across the whole shot,
  run before any farm render.
- **Longer impact frames:** about 0.4-0.5 s for the big hit (12-14 frames), held two frames per drawing ("on twos")
  so each frame reads, then a short hold on the final colour frame.
- **Better impact sound:** a layered hit (sub boom + sharp crack + a reversed whoosh into it), and a ring or
  high tail through the hold.
- **A pause before major action:** 0.3-0.6 s of near silence (music and ambience dropped) and stillness or a slow
  push-in before the strike, then the hit. Build the gap into the voice timing (a beat after the line in `beats.py`).

How bat-cup met them (2026-12-07):
- **The blur bug was the pass order.** golf-dents ran N8AO before the lens blur; the lens then read a corrupted
  depth, so in-focus cards blurred while the far crowd stayed sharp. `makePost` (template kit) now runs the lens
  passes first. Each shot can name its subject with `f` (a point) or an anchor, and the lens focuses there.
- **Background soft, subject sharp** (owner: "you can soften background though"); characters are lit by a key plus
  a camera-following face light so night scenes never leave a face dark.
- **Faces never blocked:** the `check` debug flag draws FACE HIT/OK for any bat, prop or set piece over a face;
  `facecheck.sh` scans a time range before the farm render.

## How to keep it locked
- The code defaults are the locked look: `refStyle` turns on `hand` and iris eyes, and `makePost` uses v3. A story that needs
  them off is breaking the lock.
- `tools/check-style.sh <story>` fails a story whose kit has drifted from the template, or that turns the locked features off.
- Older shipped videos (before sand-rails) keep their own kit copies and are not re-styled.
