# lightning-armor: shot list v2 (2026-12-04; bigger hook, harder payoff)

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
  frazzled-but-fine (smoking, plume singed), x-ray (skeleton flash, X eyes, no armour), "ow" (elbow), sheepish.
  A cartoon heart icon in his chest (shown only in the x-ray/cut-away beats L06, L07, L10).
- **The car driver:** tiny, seen through the windscreen, gives a thumbs-up after the strike.

## Strike effect (built once, used for the knight and the car)
1. Leader: a faint branching bolt crawls down (0.15 s).
2. Return stroke: full bright bolt to the sword tip, white flash frame, camera shake kick (7 f decay).
3. **Current over the shell:** glowing blue-white ribbons race over the OUTSIDE of the armour (sword -> gauntlet ->
   arm -> breastplate -> legs -> sabatons) and spread into the grass as a ground ripple (radial glow + steam puffs).
4. Afterglow: armour faintly hot-orange at the joints, wisps of smoke from the plates, plume singed.
For L07 the same frames play in **cut-away**: the near half of the armour becomes see-through (clean section, edges
inked), showing the knight's body inside, untouched and dark while the current glows around the shell.

## Beats
| t (s) | line | camera | action / acting | sound |
|---|---|---|---|---|
| 0.0-4.0 | L01 "If you're ever about to get hit by lightning, wear a full suit of metal armor." | **Frame 0, already moving:** low and close on the knight's face under the raised visor, rain on the steel, a bolt forking in the sky behind him. Slow push in; on "metal armor" a quick tilt down the shining breastplate and back up. | He squints up at the sky, water dripping off his moustache; a far bolt lights his face on "lightning"; on "armor" he knocks on his breastplate (clang), smug. | Rain + wind from frame 0; distant thunder on "lightning"; a metal *clang* on "armor". |
| 4.1-7.1 | L02 "Watch. This knight's stuck on a hilltop in a thunderstorm." | On "Watch." pull up and back in one 1.5 s swoop to a high wide: the lone knight on the bare hill, the short tree beside him, the storm overhead, the castle far off. | He trudges a step, slips a little in the mud, plants his feet. Background bolt on "thunderstorm". | Thunder crack on "thunderstorm"; piano enters soft. |
| 7.2-11.2 | L03 "He's the tallest thing up here... and he just raised his sword." | Creep in on the wide; on "tallest" a quick down-and-up tilt compares him with the tree (he's clearly taller). On "raised" swing low behind him, looking up past his shoulder at the sword tip against the clouds. | On "sword" he defiantly raises it at the sky (proud, chin up), shouting at the storm. Static crackle on the tip (tiny sparks). | Rising static buzz under "raised his sword". |
| 11.3-14.1 | L04 "Thirty thousand amps... and he's still standing." | **The strike, full size (the payoff of the hook, shown, not told).** Hard white flash on "Thirty"; camera kick. During the pause, a slow push in on him from the front (medium close). | Bolt hits the sword tip; current races down the armour into the ground; grass ripples, steam. On "still standing": smoke curls off him, plume singed, face blank... then he blinks and grins. | THUNDER CRACK (big, dry, close) on "Thirty"; sizzle tail; silence in the pause except rain. |
| 14.2-18.2 | L05 "Because lightning takes the easiest path, and steel is way easier than you." | Hold close, then on "easiest path" swing round to his side (1 s) as a slow-motion replay begins. | Replay: the bolt arrives again, frozen mid-air as a glowing path; on "steel" the path brightens along the plates; on "you" the knight points at himself, eyebrows up. | Slowed, pitched-down thunder; electric hum. |
| 18.3-22.3 | L06 "Without armor, that path goes right through your body, and can stop your heart." | **The contrast (what you'd get without it).** Same angle, the armour pops off him (cartoon *poof*, he's in his underclothes, shivering). Replay the bolt: on "through your body" the classic **x-ray flash** (his skeleton shows, bright current line straight through the chest); push in to the chest on "heart". | On "heart" a cartoon heart icon in his chest jolts and stops (beat of stillness), his eyes go to Xs for 6 frames... then *rewind* (tape-rewind whoosh): the armour flies back on. | Bigger crack; x-ray buzz; a single heartbeat thump, then silence; tape-rewind on the reset. |
| 22.4-26.4 | L07 "With it, the bolt runs around the outside of the armor, and down into the ground." | **Cut-away:** the near half of the armour turns see-through (clean section); camera tracks down his body with the glow (1.5 s) and lands low at his feet as "ground" is spoken. | Inside, the knight is dark and untouched (heart icon beating calmly; he looks down at himself, relieved); the current ribbons race over the shell, out of his boots and into the soil as a spreading ground glow. | Rushing electric whoosh downward; a ground "thump"; steady heartbeat under it. |
| 26.5-30.9 | L08 "Same reason you're safe in a car. It's the metal shell, not the rubber tires." | Carry-through: from the ground glow, swoop down the hillside (1.5 s) to the road below, landing beside a car in the rain as "car" is spoken. | A bolt hits the car roof; the same glow runs over its metal body into the road; on "not the rubber tires" a quick push to a tyre (which does nothing), then up to the driver: tiny thumbs-up. | Thunder crack on "car"; rain on metal; a little horn "beep". |
| 31.0-35.2 | L09 "And no, the armor didn't attract it. Lightning goes for tall, not metal." | Swoop back up the hill (1.5 s) to a wide side-on: knight, tree, a dropped metal helmet lying in a puddle by a boulder. | On "didn't attract it" a background bolt ignores the metal helmet on the ground; on "tall" the camera tilts up the knight-plus-sword to its tip (the highest point on the hill); he looks up at his own sword. | Background thunder; a soft piano "uh-oh". |
| 35.3-39.8 | L10 "Where the plates meet, it can spark and burn... but a burnt elbow beats a stopped heart." | Push into his elbow joint (close insert, DOF on), then up to his face for the answer. | Sparks crackle in the elbow gap on "spark"; on "burn" a puff of smoke and he yelps, flapping his arm, then blows on it; on "beats a stopped heart" he shrugs and pats his chest (heart icon beating): fair trade. | Sparks-short on "spark"; sizzle + yelp-like piano sting on "burn"; heartbeat on "heart". |
| 39.9-42.2 | L11 "Just... maybe put the sword down." | Slow creep in to his face; on "down" a tiny tilt up to the sword still raised over his head. | Beat on "Just...": the sky flickers above him; he looks up at his raised sword, realises, and slowly lowers it on "down" with a sheepish grin. Button: the next bolt hits the tree instead (now the tallest thing); he flinches. | Final thunder crack on the tree; piano button chord. |

End frame holds ~1.8 s (the tree smoking, knight sheepish), matching `END = last word + 1.8`.

## Checks before the look stills
- The tree must read as shorter than the knight + sword in every wide (the L08/L11 logic depends on it).
- The cut-away (L07) must never show the body being hit: the glow stays on the outside of the shell.
- Captions never cover the strike point or the knight's face.
