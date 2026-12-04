# Animation playbook: what the safety-matches fixes taught us

> **LOCKED STYLE (owner 2026-12-03): read `STYLE-LOCK.md` first. The look v3 rules in section 11 are locked for every video.**

Read this before animating any Hold Up short. It records what the owner rejected in the first cut of
`videos/safety-matches` (2026-11-26), why, and the fix that was approved, so the next video starts where that one ended.
Code for the reusable pieces is in `templates/holdup/remotion/src/kit/acting.ts`; full worked examples are the 16 shots in
`videos/safety-matches/remotion/src/Matches.tsx`.

## 1. The owner's standard (what "good" means)

The first cut was rejected for three reasons. Check every shot against all three before showing it.

1. **Characters must act.** A character standing still while the narration describes an action is a fail. Every
   character on screen does the verb of the line with their body: hands on the tool, body rocking or bobbing, a face
   that changes on the beat. "The factory workers" means visibly working, not three people standing there.
2. **Nothing clips.** No prop passes through another, and no hand ends somewhere it couldn't reach. Work positions out from
   real dimensions (section 4) instead of eyeballing them.
3. **Show the claim literally.** If the line says "neither half can catch fire on its own", show both halves being
   tried and failing. Symbolic stand-ins (a match waved near a stone, two props drifting apart) confused the owner.
   - Ask: could someone with the sound off say what this shot claims?
   - Use real technique (a hand drill, a match angled on the striker strip).
   - Show cause then effect on screen (drips fall *from* the flame, the cap flies *to* the strip).

Comic exaggeration is welcome *on top of* a literal action: the bottle crammed into the pocket with a huge bulge, noodle
arms, a TUNA label on the "sealed tin". Make it funny only once it's clear.

## 1b. Simplicity: one thing per shot (reference study, 2026-11-28)

The owner felt our shots were over-complicated. Two outside Shorts in nearly our format (2D toon characters in simple 3D
sets) were studied frame by frame: *Why Humans Can't Pick Random Numbers* (Ricks Clips, 9.7M views, 47 s) and *This Man
Found a Real-Life Money Glitch… in Pudding* (Timeless moments, 3.4M views, 59 s). Frames, cut times and transcripts are
in `refs/` (`tools/refs/grab.sh` fetches more on the Mac). Only two references: treat these as strong defaults to test,
not proven laws. Side by side with traffic-lights, the difference was not the format, it was how much each shot carries.

- **One subject per shot.** Either one character (often a close-up filling half the frame) or one prop alone on a plain
  surface: the pudding cup on a table for "the pudding company", an envelope with barcodes flying in for "mail in 10
  barcodes", a calendar with the 31st circled for "end of the month". Our shots held a character plus pole, horses,
  barrels, wall and ground texture, so nothing read first at phone size.
- **Cut to the noun.** When the line names a thing, the picture *is* that thing within ~0.3 s. Wide establishing shots
  only briefly (≤ 2 s), then go in close.
- **A new picture every 2–2.5 s.** Pudding: 24 cuts in 59 s. Random numbers moves the camera to a new subject instead
  of cutting, same rate. Ours changed every ~3 s, but many shots reused the same wide set, so it felt slower. A shot
  "changes" only when the subject changes, not when the same set is re-framed.
- **Plain, bright backgrounds.** Flat-colour or simply striped walls, empty sky, clean floors; bright, saturated,
  high-key lighting. No busy textures (stone, timber, cobbles) behind characters: with ink outlines they turn into
  noise, and the dim brown palette of traffic-lights read muddy next to the references.
- **Big characters, big faces.** The face changes on every beat (smug → sweating → shocked) and is large enough to read.
  Characters are centred and fill a third to a half of the frame height most of the time.
- **One idea = one picture.** Abstract ideas become one simple visual: elevator buttons for "most numbers start with
  1", a 10×10 coin grid with a streak lighting up for "randomness is streaky", a winged coin for "every quarter was 100
  air miles".
- **Captions: one small white word at a time** in both references (no highlight colour). Ours are 1–3 words with a
  yellow active word. Not yet changed in the kit: test it as its own variable (see LEARNING-LOG experiments).
- **Story shape (both references):** a person beating, or failing to beat, a system. Line 1 names the person and the
  surprising thing they did ("A man walked into a cheap grocery store, bought every single cup of chocolate pudding").
  Then why it worked → a setback (deadline, blisters; or the auditor) → a clever fix or the catch → a huge concrete
  number as payoff ("1.25 million air miles... Europe 31 times"). Prefer this over "how an object evolved".

Per-shot test before building: *name the one subject of this shot in two words.* If you can't, split the shot.

## 2. Workflow that avoids trial and error

- **Plan each shot as beats tied to words.** Write the comment first: "on *give* the arms flop; on *poison* fumes rise".
  - Time every beat with `T(line, wordIndex)`; never use frame numbers.
  - After a re-record, beats then follow the voice automatically. That is how the L08/L09 split needed only one line
    changed in the shot code.
  - Word indices are per line; check `voice/words.json`. After a line changes, any index past its new end breaks.
    Search the code for `T('Lnn'` and for `w('Lnn'` in `audio/music.py`.
- **Verify with a frame strip, not one still.** Use 5–8 frames across the shot, including each word-cue frame:
  `./stills.sh MatchesShort /tmp/s .4 <frames> && python3 ../../../tools/frame_strip.py /tmp/s`.
  Look at it as if you were the owner. Common surprises it catches:
  - something hidden by draw order (section 3)
  - something outside the portrait frame (section 5)
  - translucent smoke turning into grey discs (section 6)
  - a pose that reads as standing when it should be sitting
- **Scale 0.4 stills are enough** to judge staging. Render a ≤ 5 s proof only for motion questions; do full renders on the Mac.
- **Fix one shot, commit, move on.** One commit per fix made the 13-item list easy to review and revert.

## 3. Characters (`templates/bridge/toon.ts` `bodyFront`)

- **`armPose(side, shoulder, g)`** returns any arm polyline (shoulder first, hand last), per side, per frame. Use it for
  every working hand. It takes a 3-point curve or a longer polyline; `noodle()` and `reach()` in `kit/acting.ts` build them.
  The costume `hand` hook gets the real hand positions in `k.hands`, so props held in the hand line up.
- **`armFront: true`** draws posed arms in front of the torso. Use it whenever the hands work in front of the chest.
- **Draw order is the #1 cause of invisible things.**
  - Order: legs → arms (behind) → torso → costume `torso` hook → `hand` hook → front arms → head → `head` hook.
  - Anything that must show over the face (stink lines, X-ray, sweat) goes in the `head` hook.
  - Hands touching the face must sit on the cheek *edge* (`cheek()`), or the head covers them.
- **Dress outfits (`o.dress`, e.g. GIRL) skip the torso hook.** Body costume effects (X-ray ribs) won't show on them.
- **Sitting:** use `mode: 'sit'` and give the Card `SIT_H(height)`, otherwise the auto-sizer makes him giant.
  - Draw your own knees-up legs in the hand hook (the default seated legs are stubs).
  - Clear the grass: `meadow(c, 1.3)` adds a dirt patch, so the legs aren't hidden.
- **Walking:** a front-view card walking sideways looks like it's gliding.
  - Walk it toward the camera, or diagonally: `mode: 'stroll'`, `lift: 48`, phase ≈ 1 cycle/s, about 1.2 m/s.
  - High `lift` reads as a march.
  - The side view (`bodySide`) has a planted-foot walk but no ref face and no costume hooks yet.
- **New expressions:** `exhausted` (droopy lids, panting), `strain` (gritted teeth), `proud` (smirk). Change the face on
  the beat: nervous → strain while cramming the bottle; strain → exhausted when the arms give out.
- **Card ↔ world:** `onCard(card, x, y)` gives the world position of something drawn on the card (a flame in a hand, for
  drips or a 3D toss). `toCard(card, wx, wy)` sends a hand to a 3D prop. Draw the card once at setup first, because its
  scale is only set after the first draw.
- Motion vocabulary that worked:
  - rub cycles: `sin(t·22)`, opposite per hand
  - hands sliding down then hopping back up: `(t·.55) % 1`
  - body rock: tilt ±3.5°, head counter-tilt
  - jelly settle: `exp(-k·t)·sin(ω·t)`
  - overshoot "pop": `1 + .35·exp(-6s)·cos(18s)`
  - cough jerks: tilt `.5 + .5·sin(t·14)`

## 4. Props and clipping

- **Close-ups use props at 4× real size.** Every gap, radius and offset must be multiplied by 4 too.
  - Compute positions from the geometry, e.g. match centre y = sheet thickness + gap/2, all × 4.
  - Clamp effects to the gap: the flame shows only once the head clears the paper edge.
- **Containers must be hollow** (`hollowCan()`): an open wall, a lighter inner wall so the depth reads, a bottom and a rim.
  - Lids are Groups with their origin on the hinge edge.
  - Anything inside stays within `r - wall`.
  - A closed cylinder with matches placed on it was rejected as "a random cylinder".
- **Give generic props an identity.** The sealed tin became a TUNA can (label, ribs, pull-tab). The box gets a red label
  and a dark striker strip. Cheap to do, and it's what the owner noticed.
- **Point at things with light, not labels:** an emissive pulse plus `pointRing()` on the cue word ("the head got…",
  "the strip on the box got…"). Captions already carry the words.
- **Wheels:** a wheel's axle runs along x: turn the tyre torus into the y-z plane (`rotation.y = π/2`), spokes rotated about x,
  and spin the wheel group about x (`rotation.x = dist / r`). Do NOT also give the group a z quarter-turn: that lays the wheel flat.
- **Moving vehicles near a character:** check lane offsets against half-widths (car ~.85 m, platform radius, card position) so
  a "near miss" stays inches away instead of passing through; two vehicles meeting head-on must stop before their models overlap.
- **Library pieces can render untextured** (downtown city blocks, the 4-way intersection): check a still before building a
  shot on them; a road (asphalt, kerbs, lane lines, zebras) and window-grid buildings in code are quick and look consistent.
- Library first (assets/library catalog). Build in code only what the library lacks: matches, boxes, cans, sandpaper,
  fireboards.

## 5. Portrait framing (1080 × 1920)

- At `fov 40` (vertical) the horizontal view is only about 24°, so the visible width ≈ 0.42 × camera distance. A side-by-side
  layout 0.4 m wide needs the camera about 1 m away.
- **Stage in depth or vertically, not sideways.** Pull the match out of the sandpaper *toward the camera*. Put the match in
  front of the box, not beside it. Walk the gent toward the lens.
- Check the first and last frames of every move: things entering or leaving frame was the second most common defect.
  Pull the camera back on the payoff (the campfire) so the result is in frame.
- Keep the action out of the caption band (lower ~25 %) where you can.

## 6. Effects

- **Fire and explosions use the CC0 Kenney effect sprites** (`assets/library/fx`, `kit/fx.ts`: `loadFx`, `explosion`, `fire`),
  not drawn cartoon shapes (owner, 2026-11-26: the drawn flames and burst rays "look so stupid"). An explosion is ~16 fireball
  sprites that swap shapes, grow, drift out and tint white -> orange -> soot, then hand over to rising black smoke; fire is three
  tinted additive flame layers flickering over a glow. Keep sprites above the ground (a sprite dipping into geometry gets a hard
  straight edge) and size big blasts with the frame in mind (k 1.7 already fills a wide shot).

- **Translucent spheres are only smoke when small.** Near the lens, or blurred by depth of field, they become big grey or
  green discs that cover faces. Use `smoke(..., size ≤ .02)` in close-ups (the drift scales with size), and few, faint puffs.
  For smells, use 2D `stinkLines()` instead of 3D fumes.
- **Flame:** `flame()` has an ignition flash (`on < .6`) and flares above 1.
  - Strike pattern: 1.5 for ~0.1 s, then settle to about 1 with a small decaying wobble.
  - Keep the flame upright whatever the match angle.
  - Sparks: 8–10 tiny unlit spheres on ballistic arcs for about 0.45 s.
- **Cause and effect:** drips swell under the source for about 0.25 s, then fall with real gravity (`y0 − 4.9·t²`). They
  spawn a small flame plus a scorch disc where they land.
- **X-ray:** reveal with a scan line clipped down the head. Dark flesh, light bone, then one part glowing (canvas
  `shadowBlur`) plus a coloured point light. See `xray()` in Matches.tsx.

## 7. Voice, pauses and audio

- **Voice B (Qwen3-TTS clone) starts every take with about 100 ms of bright "ts" noise.** In the assembled narration it
  lands right after the previous sentence, so it sounds like a "t" at the end of every sentence. Always run
  `tools/voice/declick.py videos/<id>` after `emph_gain.py` and before `music.py`. It zeroes the noise without moving
  any timing.
- **Re-record only what changed:** `LINES=L08,L09 python gen_voice_b.py takes <ref> <takes_dir> 3`, then `pick` on the
  same takes folder. Unchanged lines re-pick the same takes, so their timing is identical (verify against the old lines.json).
- **A planned pause** = split the line (L08 / L09) and add a `BEAT` entry in `gen_voice_b.py` (0.45 s worked). In the music,
  stop the figure and hold one soft chord through the pause, then land the final chord on the punch word.
- **Python environment:** the TTS, whisper and scipy steps need the venv that has `qwen_tts`, `faster_whisper` and `scipy`.
  System python lacks scipy, so `music.py` fails there. Use `HF_HUB_OFFLINE=1` and `QWEN_DIR=<local snapshot>` to avoid
  stalls. The venv lives in the session scratchpad and does not survive a new container: reinstall from PyPI.
- `check_lines.py` flags spelling-only differences (matchmakers / match makers, phosphorous, jaw bones). Those are fine;
  only a real wrong word needs a re-take.
- Final order: takes → pick → `align.py` → `emph_gain.py` → `declick.py` → `check_lines.py` → `music.py` → ffmpeg m4a.
- **Check where the voice starts and how long the pauses are** before the music (`check-pacing.py --voice`). Voice B takes can
  begin with ~0.5 s of silence (the declicked noise plus the take's lead-in), so the hook starts late; and the aligner stretches
  a word across a silence, so `words.json` gaps hide it. Look at the audio itself, trim the lead-in so speech starts by 0.1 s,
  and cut unplanned pauses to ~0.15 s inside a line and ~0.3 s between lines, shifting `words.json` and `lines.json` by the same
  cuts (jeans-rivets, 2026-11-29: 3.8 s removed, 41.7 s -> 37.5 s).

## 8. Captions

- **Small:** 74 px of 1920, 22 % above the bottom (`captionCss`, `CAPTION_BOTTOM`). 124 px hid the animation.
- **Read-along:** each word is a `<span>` (`captionWord`, spacing by margin, not spaces). The word being spoken gets
  `captionActive` (yellow, ×1.12). Between words nothing is highlighted.
- **Scale captions with the render width** (`transform: scale(width / 1080)` on the caption box): the px sizes are designed
  for 1080 wide, and run_mac renders the final at 1440 (captions 25 % too small) and the proof at 540 (twice too big).
- **Groups of up to 3 words never cross a line,** so a planned pause shows no caption and doesn't spoil the punchline.

## 10. Lessons from orange-freeze (owner notes, 2026-12-01)
Every item below was an owner correction or a defect found on stills. Treat them as rules for every video.

**Water and liquids**
- Water is **blue and streaky, never white orbs**. Drops are capsules stretched along their velocity, tinted `#2f9bff`,
  semi-transparent, a little emissive. A hose throws a **continuous jet** (a tube along the parabola) that breaks into
  streaks at its end. Code: `templates/holdup/remotion/src/kit/water.ts` (`drops`, `stream`, `hose`).
- **Show the tool doing the action.** Someone spraying holds a hose with a nozzle that runs to a coil on the ground; the
  spray starts at the nozzle tip, never at a bare hand. Same idea for any action: the object that causes it is on screen.

**Faces (`templates/bridge/toon.ts`)**
- **Brows never sit on hair or a hat.** `hatEdge()` gives the lowest hat/hair line and `faceFront` clamps both brow ends
  (and the raised "shock" arcs) 5u below it. The hairline sits at `HAIR_CUT = 0.3` of head height.
- **Expressions are specific to the beat**, not one generic smile: smug (one brow up), mock, worried, determined,
  panic, shiver (face trembles, teeth), sheepish (blush + sweat), delighted, suspicious, sip, content, plus the older
  set. Pick one per beat and change it on the word that triggers it.
- **Changes blend**: pass `exprFrom` / `exprT` (the Orange `act()` helper does it automatically over ~0.2 s: brows glide,
  a soft blink, the mouth squashes through). Eyes drift a little so nobody stares.
- **A character who speaks moves his mouth**: `talk` 0..1 from the word timings (`talkAt()` in `Orange.tsx`).

**Hats**
- Bills and brims are **attached and rotate with the head** (built inside `hatOn` with the head's rotation `R()`), never
  drawn as a separate overlay that can float. The cap visor is a crescent hinged 3u above the cap's lower edge; the straw
  hat (`hat: "straw"`, colour in `cap`, band in `belt`) draws brim, crown and band in one rotated set.

**Cameras and layout**
- **Close-ups never put the camera inside foliage.** Aim macro cameras outward from the canopy centre through the fruit
  (`macro()` / `frontFruit()` in `Orange.tsx`); keep hero trees unrotated in the front row.
- **Characters stand in open ground** in front of the set, not between rows, so their cameras have nothing in the way.
- **First frame of a shot:** run the shot's update twice (first places the camera, second places camera-facing props), or
  props computed from the camera land wrong on the first frame and in every single-frame still.

**Scale and look**
- Real-size small props vanish at set scale: oranges built at 9 cm were invisible on a 2.4 m tree; scale hero props up
  (x1.8) and brighten them. Check Codex textures too: its dials were plain colour, so faces were painted in code.
- Ice reads best as **one cartoon shell around the whole object** (glossy dome, dark outline, chunky icicles, white shine
  streaks), not per-fruit shells: `kit/ice.ts`.
- Warm saturated colour, big faces, captions bigger and at **mid-height** (`paddingBottom: '35%'`).

**Audio**
- Real CC0 sound effects on every beat (`tools/sfx/freesound.py`, `tools/sfx/place.py`), ducked under the voice.
- Re-read lines for TTS ambiguity: "The neighbor's splits open" was heard as "the neighbor splits open"; say the noun.
- **Check intonation by pitch, not by ear alone:** record 4 takes per line, then measure each take's pitch at the end versus
  its body. Statements must fall; a rising end makes a punchline sound like a question (orange-freeze v3: "Popsicles?"
  166 -> 246 Hz rejected, a falling take used). Questions in the script are the only lines allowed to rise.

## 11. Smooth movement like Ricks Clips (owner, 2026-12-03: "we want the animation much smoother, especially character actions")

**Status: preliminary.** Built from the 94 frames (2 per second) of *Why Humans Can't Pick Random Numbers* in
`refs/TgyHSIttwdM`. Two frames per second shows poses and staging, not timing. Next step: 12 frames per second of 3-4 hits
(`MOTION=1 bash tools/refs/grab.sh <urls>` on the Mac; YouTube blocks this cloud machine and vidIQ is out of credits), then
measure anticipation, easing, holds and blur and replace the "to measure" items below with numbers.

What the frames already show, against what our shorts do:
- **The camera never stops.** Every shot drifts: slow push-ins on faces, an orbit around the tower, a track alongside the
  walking auditor, a pull-out from the coin grid. Ours often hold a locked camera for 2-3 s. Rule: every shot gets a slow
  eased move (push 5-10 %, or a drift), never a dead-still frame.
- **Limbs bend and touch things.** Arms are thin ink lines with a clear elbow; hands reach for, press and hold objects
  (elevator buttons one by one, a magnifier, a pencil, a cheque), and the prop is attached to the hand and moves with it.
  Ours mostly hang arms or wave them in free space. Rule: when a line names an action, the hand makes contact with the
  object, with the prop parented to the hand.
- **Legs bend and the weight shifts.** Knees bend in stance and in a real walk (planted feet, hips rising and falling);
  people lean toward what they look at. Ours stand straight-legged. Rule: use the two-bone legs and `walk` in `toon.ts`
  for any move across the set; give standing characters a weight shift (hip offset plus a knee bend) instead of a bob.
- **The face changes about every half second.** Smug, then sweating, then wide-eyed, then gritted teeth, with sweat
  drops, within a few words. Each change lines up with a word. Rule: an expression change on every stressed word, plus
  blinks.
- **Heads turn.** Characters turn three-quarter toward the thing they react to, and the head leads the body.
- **Fast moves are blurred.** Several frames are smeared mid-move (the auditor turning, the camera whipping to the coin
  grid). Rule: fast moves get motion blur or a 1-2 frame smear, not a clean jump.

**Look v3 (2026-12-03, owner: "so much more life ... bloom, better lighting, shading"; "Ricks looks naturally pencil
drawn, ours too clinical"; "shading must be procedural, natural based on surroundings ... make sure all changes roll over
to the next video").** All of it lives in the shared code (`templates/bridge/toon.ts`, `templates/holdup/remotion/src/kit`);
a new story copies the template kit, and `bash tools/kit-sync.sh <story>` pushes a story's kit improvements back.
- **Lit cards (procedural shading), `card.light()` in `kit/cards.ts`.** No painted gradients or crescents: the character is
  drawn in flat colours, every outlined shape (head, torso, hair, clothes, eyes) is also filled into a label canvas, and each
  frame a height field is grown inside each shape (distance to its edge, rounded over ~12 % of the card width) and turned
  into a normal map. The card is a `MeshToonMaterial` (soft three-tone ramp) lit by the shot's own sun, sky/ground
  ambient and lamps, and it receives shadows from the set. An invisible twin 12 cm behind casts the character's shadow
  (no self-shadow stripes). A soft ceiling on lit/albedo (rolls off to ~1.12) keeps white faces from blowing out under a
  hard sun while keeping the light's colour. Backlit = cool body with a warm rim; front-lit = warm and bright; under a
  window, blind shadows fall across the face, all without per-shot work. Test: `videos/sand-rails/remotion` LookTest.
- **Hand-drawn ink, `Outfit.hand` (toon.ts `HAND`).** Outlines 60 % as thick, warm dark brown `#2a1c17` instead of black,
  every path nudged by smooth noise (shape wobble ~3.4 units, line tremble ~0.75), so heads and bodies are a little
  lopsided. With `hand`, `shadedFill`/`gradFill` draw flat colour (the scene does the shading). Paper grain (7 %) is laid
  over lit cards.
- **Eyes, `Outfit.iris`.** Whites with an ink rim, a coloured iris following `look`, pupil, catchlight; lid / slit / shock
  expressions lower a skin lid over the iris with a heavy line. Happy, squeeze, dash and wink eyes keep their line style.
- **Hair:** flat colour + a few strand lines; its light and shade come from the lit card (Ricks' hair is 2D, not 3D).
- **Outfits (`kit/costume.ts`):** `collar`, `tie` (striped), `pocketPen`, `overalls`, `neckerchief`, `waistcoat`, `bowtie`,
  `glasses`, `capBadge`, `sunHat`, `towel`. Every character gets 2-4 pieces; plain-colour bodies read as clinical.
- **Post, `makePost(..., {v3: true})`:** bloom 1.0 above luminance .97 (only real highlights: sun, lamps, sparks; lower
  thresholds made the snow and white faces glow and blurred the ink), ACES, saturation +.14, contrast +.1, vignette .38.
- **Sky:** `lightRig(..., {pal: 'sunrise'})` (peach horizon to blue) for golden-hour exteriors.

To measure from the 12 fps frames: anticipation length before an action, ease in and out curves, how long a pose holds,
mouth shapes against the voice, walk-cycle period, camera move speed, and how falls and impacts are timed (a slip and a
fall flat on the back is in the sand-rails script, L07).


## 12. Outdoor worlds: ground, coast and sky (volcano-bomb, owner 2026-12-04)
Owner notes: "no wide shots with floor drop-offs... the ground must not look like a flat plane with hard corners";
"the town is very clearly a random green square on the edge of the ocean"; "the sky should look more realistic";
"this angle looks unnatural, add a more curved randomized coast line". Getting there took about ten render rounds.
The rules below would have got it right on the first pass. The reference code is `videos/volcano-bomb/remotion/src/Volcano.tsx`:
search for `COAST`, `coastSD`, `seaD`, `landH`, `hills`, `grassify` and `SKY_FS`.

**Rules (plan these before the first wide shot)**
- **One shared ground, not one per asset.** Hide every asset's own ground slab (for example `coastal-ground` in a town
  kit). All sets stand on one procedural land mesh that runs out to the fog distance (±16 km). It is 25 m grid
  everywhere the camera can see the shore, and coarse only beyond the fog.
- **Hero terrain ends with an apron, never an edge.** Where a GLB terrain (the mountain) stops, the land mesh carries on
  from its edge heights and eases down over a distance that grows with the drop (`apronH`). The colour blends from rock
  to grass across a **noisy, irregular** line in both materials (`grassify` patches the GLB's own material too).
  Otherwise the GLB's rectangle shows.
- **Draw the coastline as a map first.** Write it as a closed island outline of hand-placed points, smoothed (Chaikin
  ×4), as a signed distance (`coastSD`), plus 4-5 layered sine wiggles. Calm the wiggles only at the wharf. Never build
  a coast from half-planes or `max()` of shore functions: they leave long straight lines the owner spots at once.
  Check it **before rendering** by printing an ASCII map of sea / land / hero footprint / town footprint (node, 1 s). It
  must show a sea gap of at least 50 m from every hero footprint, every town building on land, and the wharf end in
  the water.
- **Shores shelve.** Ease land height down to 0 over about 150 m before the shoreline, then −0.08 per metre under the
  water. Add a sand band by height (y < 0.05). Keep the sea plane 1 m below land level so it never z-fights.
- **Far land is never at sea level.** Gentle rolling hills (0.3 m base plus 10-30 m sines) away from the town and coast.
  Otherwise any grass-at-sea-level rule paints it all as beach.
- **Grass needs texture.** Multiply the procedural colour by the GLB's grass map at about 3 m tiling; flat colour reads cheap.
- **Sky:** a gradient from zenith `#2b67c0` to horizon `#c3d6e6` (power 0.4), sun glow and disc, sparse lit cumulus
  (coverage smoothstep .56-.76) with blue-grey bases fading at the horizon, a few cirrus streaks. Set fog to the horizon
  colour (1.5-10 km), and use a 6 km sky sphere with camera far 14 km. The night version adds stars.

**Pitfalls that cost rounds**
- **A cloned GLB material on your own geometry renders black.** It carries an aoMap, normalMap etc. that expect UV
  channels your mesh lacks. Use a fresh `MeshStandardMaterial({map})`. Test with a forced red albedo, then hide the mesh:
  if it stays black, it's lighting or material, not colour.
- `dbg.sh` used to hide bundle errors; it now prints them. A silent bundle failure renders the *old* code.
- ShaderMaterial colours are linear: put hex values through `untone()`, or pale colours wash out to cream.

**Required check for every outdoor story:** render far orbit views from 4 sides plus top-down at 0.3 scale (one contact
sheet), and the high wides from the shot list, before showing the owner. Look for straight shorelines, rectangle corners,
square ground patches, cliffs into the sea and black ground.

- **Downtown City megakit (manhole-covers, 2026-12-04):** several of its materials ship without textures as flat
  yellow placeholders (`MI_Asphalt`, `MI_StreetDecals`, `MI_RedBrick_Pale`, `MI_FakeInterior_*`, `MI_InteriorFloor`,
  `MI_Trim_MetalConcrete`), and its `COLOR_0` vertex colours are blend masks that tint facades red if used as colour.
  Run `fixMats()` from `videos/manhole-covers/remotion/src/Manhole.tsx` on the loaded library (it also turns vertex
  colours off) and build streets yourself (asphalt, paint, curbs, slab sidewalks): the kit's street tiles are untextured.
  When replacing materials, keep a single material single: an array on a mesh without geometry groups draws nothing.
- **Holes in the ground** (manholes, pits): cut them out of the ground shape (`ShapeGeometry` with `holes`), add an
  inward-facing shaft (`BackSide`) and a lamp inside; a card standing in a shaft may lean back at most ~25 degrees
  toward a camera above, or it pokes through the walls.

## 9. Pre-show checklist (per shot)

- [ ] **Correctness pass** (owner, 2026-11-28, after cars drove backwards in traffic-lights): render every picture with
      printed text or numbers at scale ≥ .5 and read it. Check: text not mirrored or upside down; numbers agree with the
      narration and the fact sheet ("nearly 27M" must not count to 27,000,000); labels name the right place and time (no
      "Mass." brochure in the Michigan part); symbols drawn as paths, not font glyphs (Lilita One has no ✔ ✖: they render
      as empty boxes); vehicles move nose-first and wheels turn the right way; clocks run clockwise; doors swing on their
      hinge side; nothing inside another object hides its face (number discs sunk into balls)
- [ ] One subject per shot (nameable in two words), on a plain bright background; the picture changes every 2–2.5 s
- [ ] The character does the line's verb with their body; their face changes on the beat
- [ ] Beats are timed with `T(line, i)` on the right words
- [ ] Frame strip: nothing clips, nothing hidden by draw order, nothing leaves the portrait frame unintentionally
- [ ] No big translucent blobs over faces or the subject
- [ ] With the sound off, the shot still shows the claim
- [ ] Captions small and not covering the action

### Hair, facial hair, eyes (look v3, owner 2026-12-03: "disappointed in the hair, especially facial hair. What is up with all the winking?")
- **Eyes always match.** Every face preset in `templates/bridge/toon.ts` closes both eyes the same way. One eye shut only via the explicit `wink` expression, used only when the script calls for a wink.
- **Hair** (`hat: 'hair'`, `hand: true`, front view): `hairStyle: 'short' | 'messy' | 'slick' | 'curly' | 'balding'`. It is built from overlapping locks. Each lock is its own outlined shape, so the lit card rounds every clump and the scene light shades it. The silhouette gets heavy ink, and lock edges get thin lines with a few strands. Balding and curly use round puffs. Nothing is painted on.
- **Facial hair:** `stache: 'walrus' | 'handlebar' | 'chevron' | 'pencil'` (colour = `moustache`) and `beard: 'full' | 'chin' | 'stubble'`. Filled, outlined shapes with strands. Moustache lobes stay rounded, because sharp zigzags read as teeth.
- **Bushy brows:** `brows: '<colour>'` draws one tufted, outlined brow. Give white-haired characters grey (#bcb6ad), not white, or the hair vanishes against the skin.
- Side and profile views still use the old hair. Port them when a story needs profile shots.

### Clothing fit and body shading (look v3, owner 2026-12-03: "clothes always fit naturally, especially straps, shoulders and necks; shading and procedural shadows on bodies/clothing too")
- **Fit:** clothes are laid out from the torso outline (`torsoTop(k, x)`), never from fixed offsets. Edges that meet the body line (bib sides, waistcoat sides, straps over the shoulder) run past it, and the torso clip trims them exactly on the line.
  - Straps run from the bib buckle up over the chest and past the shoulder line, following the body's curve.
  - Neckerchiefs and scarves are a rolled band round the base of the neck along the collar line, knotted at the front.
  - Waistcoats are open in a V to the chest, then closed and overlapping on the centre line, with buttons on the closing line.
  - Use `band()` for straps and rolled cloth, and `qbz()` for curved edges.
- **Body and clothing shading** is procedural, in `kit/cards.ts` `buildNormals` on lit cards:
  1. **Body surfaces** (head, torso, limbs, hair locks) are each one full rounded form, scaled to their own size.
  2. **Overlays** (clothes, straps, collars, eyes, facial hair) wrap around the body surface under them, plus a small raised cloth rim. Draw them inside `p.over(() => ...)`; costume torso and head hooks and the whole face already are.
  3. **Contact shadows / ambient occlusion:** wherever a surface sits below its neighbourhood (under the collar, beside a strap, the neck under the head) it darkens by its depth. Face surfaces (`p.face = true` while labelling the head: head skin and the features on it) take no shadow from shapes drawn before them, so the body never shades the chin; a shadow coming up onto the chin reads as a mistake (owner 2026-12-03). Everywhere else (hair locks, clothes) shadows are depth only: a global draw-order rule wrecked the approved hair shading.
  Then the scene's lights shade it all. Never paint shadows onto clothes.
