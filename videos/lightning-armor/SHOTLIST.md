# lightning-armor: shot list v1 (2026-12-04)

One continuous camera on one set (K28/K29, STYLE-LOCK section 4). The camera moves about two thirds of the time in
eased 0.5-2 s swoops, lands on each framing as its key word is spoken, and holds 0.5-1.5 s (creeping, never frozen)
while something moves in frame. Places change by a carry-through move or a whip; **no visible wall clipping.**
Faces big (head 25-40 % of frame width). Words live in the world, never as overlays (captions excepted).
Times are estimates at ~3.2 words/s; every beat re-anchors to `voice/words.json` once the voice is recorded.

## The set (one world: a stormy hilltop at night)
- **The hilltop:** wet grass, a few boulders, a stunted bare tree clearly SHORTER than the knight, puddles that catch
  the flashes. Rain streaks, wind in the grass.
- **The sky:** black-blue storm clouds lit from inside by flicker; far-off bolts in the background between strikes.
  A castle silhouette on the horizon (medieval-village megakit pieces, dark).
- **The road below:** a winding country road at the foot of the hill (stylized-nature terrain + a 2-lane road piece),
  one car with headlights on driving through the rain (cars library). Same place, reached by one camera swoop.
- **Light:** cold moonless blue; every strike is a white-violet flash that lights the whole set for 2-3 frames
  (exposure pop, hard shadows), then a fading glow on the armour. Lightning: a jagged branching 3D bolt (code-built,
  additive, with a bright core and a violet halo), not a texture.

## Cast (2D cards, STYLE-LOCK)
- **The knight:** full plate as a costume (silver-grey plates with rivets and joint lines, a plume on the helmet,
  visor up so we see his face: eyes, moustache), a long sword. Expressions: grumpy-in-the-rain, proud (sword up),
  frazzled-but-fine (smoking, plume singed), "ow" (elbow), sheepish.
- **The car driver:** tiny, seen through the windscreen, gives a thumbs-up after the strike.

## Strike effect (built once, used for the knight and the car)
1. Leader: a faint branching bolt crawls down (0.15 s).
2. Return stroke: full bright bolt to the sword tip, white flash frame, camera shake kick (7 f decay).
3. **Current over the shell:** glowing blue-white ribbons race over the OUTSIDE of the armour (sword -> gauntlet ->
   arm -> breastplate -> legs -> sabatons) and spread into the grass as a ground ripple (radial glow + steam puffs).
4. Afterglow: armour faintly hot-orange at the joints, wisps of smoke from the plates, plume singed.
For L06 the same frames play in **cut-away**: the near half of the armour becomes see-through (clean section, edges
inked), showing the knight's body inside, untouched and dark while the current glows around the shell.

## Beats
| t (s) | line | camera | action / acting | sound |
|---|---|---|---|---|
| 0.0-3.4 | L01 "A suit of armor might actually save you from a lightning strike." | **Frame 0, already moving:** low and close on the knight's face under the raised visor, rain on the steel, a bolt forking in the sky behind him. Slow push in. | He squints up at the sky, water dripping off his moustache; a far bolt lights his face on "lightning". | Rain + wind from frame 0; distant thunder roll on "strike". |
| 3.5-6.5 | L02 "Watch. This knight's stuck on a hilltop in a thunderstorm." | On "Watch." pull up and back in one 1.5 s swoop to a high wide: the lone knight on the bare hill, the short tree beside him, the storm overhead, the castle far off. | He trudges a step, slips a little in the mud, plants his feet. Background bolt on "thunderstorm". | Thunder crack on "thunderstorm"; piano enters soft. |
| 6.6-10.6 | L03 "He's the tallest thing up here... and he just raised his sword." | Creep in on the wide; on "tallest" a quick down-and-up tilt compares him with the tree (he's clearly taller). On "raised" swing low behind him, looking up past his shoulder at the sword tip against the clouds. | On "sword" he defiantly raises it at the sky (proud, chin up), shouting at the storm. Static crackle on the tip (tiny sparks). | Rising static buzz under "raised his sword". |
| 10.7-13.5 | L04 "Thirty thousand amps... and he's still standing." | **The strike.** Hard white flash on "Thirty"; camera kick. During the pause, a slow push in on him from the front (medium close). | Bolt hits the sword tip; current races down the armour into the ground; grass ripples, steam. On "still standing": smoke curls off him, plume singed, face blank... then he blinks. | THUNDER CRACK (big, dry, close) on "Thirty"; sizzle tail; silence in the pause except rain. |
| 13.6-17.6 | L05 "Because lightning takes the easiest path, and steel is way easier than you." | Hold close, then on "easiest path" swing round to his side (1 s) as a replay begins. | Replay in slow motion: the bolt arrives again; on "steel" the current visibly hugs the plates; on "you" the knight points at himself, eyebrows up. | Slowed, pitched-down thunder; electric hum. |
| 17.7-21.5 | L06 "So it runs around the outside of the armor, and down into the ground." | **Cut-away:** the near half of the armour turns see-through (clean section); camera tracks down his body with the glow (1.5 s) and lands low at his feet as "ground" is spoken. | Inside, the knight is dark and untouched (he looks down at himself, relieved); the current ribbons race over the shell, out of his boots and into the soil as a spreading ground glow. | Rushing electric whoosh downward; a ground "thump". |
| 21.6-26.0 | L07 "Same reason you're safe in a car. It's the metal shell, not the rubber tires." | Carry-through: from the ground glow, swoop down the hillside (1.5 s) to the road below, landing beside a car in the rain as "car" is spoken. | A bolt hits the car roof; the same glow runs over its metal body into the road; on "not the rubber tires" a quick push to a tyre (which does nothing), then up to the driver: tiny thumbs-up. | Thunder crack on "car"; rain on metal; a little horn "beep". |
| 26.1-30.3 | L08 "And no, the armor didn't attract it. Lightning goes for tall, not metal." | Swoop back up the hill (1.5 s) to a wide side-on: knight, tree, a puddle with a dropped metal helmet beside a boulder. | On "didn't attract it" a bolt in the background ignores the metal helmet on the ground; on "tall" the camera tilts up the knight-plus-sword to its tip (the highest point on the hill); he looks up at his own sword. | Background thunder; a soft piano "uh-oh". |
| 30.4-34.2 | L09 "It's not perfect. Where the plates meet, it can spark... and burn." | Push into his elbow joint (close insert, DOF on), then up to his face. | Sparks crackle in the gap between the arm plates on "spark"; on "burn" a little puff of smoke and he yelps, flapping his arm. | Sparks-short on "spark"; sizzle + yelp-like piano sting on "burn". |
| 34.3-36.0 | L10 "So he survives the strike." | Back out to a medium on the knight, smoking gently in the rain. | He pats himself down (all there), gives a satisfied nod. | Rain; piano resolves. |
| 36.1-38.4 | L11 "Just... maybe put the sword down." | Slow creep in to his face; on "down" a tiny tilt up to the sword still raised over his head. | Beat on "Just...": the sky flickers above him; he looks up at his raised sword, realises, and slowly lowers it on "down" with a sheepish grin. Button: a last bolt hits the tree instead (now the tallest thing); he flinches. | Final thunder crack on the tree; piano button chord. |

End frame holds ~1.8 s (the tree smoking, knight sheepish), matching `END = last word + 1.8`.

## Checks before the look stills
- The tree must read as shorter than the knight + sword in every wide (the L08/L11 logic depends on it).
- The cut-away (L06) must never show the body being hit: the glow stays on the outside of the shell.
- Captions never cover the strike point or the knight's face.
