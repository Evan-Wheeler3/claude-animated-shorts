# Hold Up — what we've learned (living document)

**Read this before choosing a topic, writing a script or planning an opening.** It is the one place that sums up
everything learned from our uploads and from studying other channels. Detail lives in the files linked from each entry;
this page holds the conclusions and how sure we are of them.

Owner rule (2026-12-01): everything we learn or study gets saved here, every time.

## How to keep it up to date
- **After every upload:** add the numbers to the table in `videos/LEARNING-LOG.md` (Studio "Stayed to watch", average
  view duration, views at ~24 h and 7 d), then add one dated line to the Study log below saying what it showed.
- **After every study** (a reference Short, an outlier search, a research report): save the raw material under
  `research/` or `refs/`, then add a dated entry to the Study log with the source, the finding, and a link.
- **When a finding changes what we believe:** edit "What we know now" and its confidence. Don't delete old beliefs;
  move them to "Retired beliefs" with the date and the reason.
- Keep **observations** (what the numbers or frames show) apart from **hypotheses** (why we think so). One video is a
  data point, not a rule. Confidence labels: **strong** (several uploads or studies agree), **medium** (2-3 data
  points), **weak** (one data point or an outside opinion).

## What we know now
| # | Belief | Confidence | Evidence |
|---|---|---|---|
| K1 | **The swipe in the first 1-2 s is what limits us, not the body.** Every upload gets one ~1-1.3K test batch and stops; 44-61 % stay to watch, while those who stay watch 90-139 % of the video. | strong | `videos/LEARNING-LOG.md` observations 1-3, 9, 12, 13 |
| K2 | **The production look is not the barrier.** A channel in almost our format (2D round-headed characters on low-poly 3D, ~2.5 s shots, outlined captions) gets 1.3K-6.9K on most Shorts, like us, and 762K on one. GrubWick ranges 10K-3.2M in a similar look. | medium | Study log 2026-12-01 |
| K3 | **Breakouts open, from 0:00, on one concrete, strange image with a person in it: usually someone doing a weird physical thing, left unexplained** ("He poured cooking oil into the sea with a pirate ship right behind them"; "He sawed gaps into a railroad every 39 ft"). Also strong: "If you [do X], [absurd result]" and a paradox ("Gambling is illegal in Japan. Yet..."). Rufus states premise + consequence ("A fired man worked ten more years, because the email that fired him went to spam."). Ours open on a set-up and make the viewer wait ("A man tosses a penny... and makes a wish"). | strong (13 outside Shorts agree; 0 of ours tested) | `research/ricksclips/2026-12-01-analysis.md` |
| K4 | **The first shot acts the first sentence out while it is spoken** (calendar flipping 2014 -> 2024 as he ages, on "worked ten more years"); each later picture is the line it plays under. | medium | Study log 2026-12-01 (screen recording) |
| K5 | **A bigger, more on-screen hook doesn't fix the swipe.** Penny had the full recipe (hero object moving on frame 0, big question text, voice on frame 0, loop) and stayed 55.6 %, the same as Jeans with none of it. | medium | `videos/LEARNING-LOG.md` observation 13 |
| K6 | **One subject per shot, cut to the noun, a new picture every 2-2.5 s, big expressive faces.** | medium | `ANIMATION-PLAYBOOK.md` 1b (2 references) + 2026-12-01 studies (2.2-2.5 s shots) |
| K7 | **"Plain" must not become "cheap".** Flat colour-wall sets (lottery-couple) did worse on every measure than the textured look v2 sets. | weak (1 upload) | `videos/LEARNING-LOG.md` observation 11 |
| K8 | **Explaining an abstract mechanism loses people; show it through a character failing or acting.** | weak | lottery-couple vs safety-matches |
| K9 | **Stories that escalate by cause and effect to an ironic payoff** ("and then... so...") are the shape of every breakout studied; ours mostly run "is it true? but... but...". | medium (outside only) | Study log 2026-11-28, 2026-12-01 |
| K10 | **Outside hits use many sound effects over a music bed**; we use solo piano only. | medium (outside only; untested on us) | Study log 2026-12-01 |
| K12 | **Brief what the camera sees, not just the object.** Elevator's shaft was briefed alone, so cutaways showed black void where the building should be. The asset brief now has a camera-coverage table: every shot's background must be covered by an asset or flagged as a gap. | strong (process) | elevator-jump stills; `ASSET-BRIEF-TEMPLATE.md` |
| K13 | **The hit story engine:** strange action -> "You see," stakes (either a situation that matters to the story, e.g. a pirate ship right behind them, or a more vivid look at the strange thing itself, e.g. eight bronze dragons around a jar; **never the reason for the strange action**, and never stakes that go nowhere: owner 2026-12-01) -> someone important mocks or overrules him -> escalation -> he's proved right and the mocker pays -> SHOW the answer before explaining it (an X-ray, a cutaway; never a "So how did X work?" line that hands over the payoff, owner 2026-12-01) -> the real mechanism LAST, in 2-4 sentences, via an everyday analogy (soup, a car on a hairpin). 7 of Ricks Clips' 9 biggest use it. | strong (outside) | `research/ricksclips/2026-12-01-analysis.md` |
| K14 | **Misses:** a question as line 1, a "you" scene with no conflict, an invented world, a list of facts, or under ~45 s (Ricks Clips: <= 45 s median 4.3M vs 60-90 s 10.2M). | medium | same |
| K15 | **Titles:** statements, "The [thing] That [surprising verb]" or "Why [group] [did odd thing]"; no questions among the hits. | medium | same; `research/vasa/REPORT.md` |
| K16 | **Character craft rules (owner, 2026-12-01):** brows never sit on hair or a hat (the kit clamps them below the edge); hat bills and brims stay attached and tilt with the head; expressions blend between states and are specific to the beat (smug, mock, worried, shiver, sheepish...), not one generic smile; a character who speaks moves his mouth. | strong (owner rule) | `templates/bridge/toon.ts` faceFront / hatEdge / hatOn |
| K17 | **Water and actions must look real at a glance:** blue streaks and a continuous jet, never white orbs; the tool that does the action (a hose with a nozzle) is on screen and the effect starts from it. | strong (owner rule) | `ANIMATION-PLAYBOOK.md` 10; `kit/water.ts` |
| K18 | **Stills catch what scripts can't:** camera inside foliage, a prop at real size that vanishes, an untextured Codex dial, a first-frame camera bug. Render a contact sheet of every shot after each pass and fix before rendering. | strong (process) | `ANIMATION-PLAYBOOK.md` 10 |
| K19 | **Clarity rules from the orange-freeze v2 watch (owner, 2026-12-01):** (1) with two people of the same kind on screen, never a bare "he": say "the farmer" / "the neighbor" every time; (2) **one idea per video**, no side-plots (the 3 a.m. hose + evaporation twist was cut); (3) comparisons must be things everyone already knows (a hand warmer needed its own explanation, so it was cut: say the fact plainly over a picture of it); (4) short, simple sentences: long comma-heavy lines are where the cloned voice's intonation goes strange; approve the voice preview before rendering. | strong (owner rule) | `videos/orange-freeze/SCRIPT.md` v3 |
| K20 | **Voice model: Qwen3-TTS 1.7B** (owner A/B, 2026-12-02: current 0.6B vs 1.7B vs Chatterbox calm/lively on the same lines; the 1.7B sounded most human). Same reference voice; ~25-50 s per take on 4 CPU cores. | medium (owner ear test, 3 lines) | `videos/orange-freeze/voice/voice-model-comparison.mp3`; `tools/voice/test_*.py` |
| K21 | **The portrait frame is narrow:** at 40° vertical FOV a 1080×1920 frame shows only about 0.41 m of width per metre of distance (2 m away = 0.8 m wide). A 2 m cow card needs the camera about 6-7 m back, or frame only her head. Lay out who stands where *for the frame* (subject and partner within ~1.2 m sideways), flip cow cards so they face whoever acts on them, and check the stills of every shot: on cow-magnet's first sheet 6 of 17 shots had heads or actors off-frame. |
| K22 | **Pick stories our tools animate well (owner, 2026-12-02, after cow-magnet: "animation was not the best ... pick simpler things"):** prefer premises told by *rigid objects doing simple motions* (a ball swings, a wheel spins, a train slides, a building sways) in *one or two locations*, with at most one or two people who mostly react. Avoid stories that hinge on characters/animals doing hand work or body actions (feeding, throwing, holding tools to another body), many sets, or effect-heavy scenes (fire, avalanches, big water). Diagrams are fine and read well. |
| K23 | **hex-pencil review (owner, 2026-12-02: "almost great ... pacing is sporadic, it ends on an incomplete sentence, the pencil tips are huge, doesn't come across as Ricks Clips style"):** (1) *Pacing:* lines ran 2.75-4.4 words/s (L06 4.4, L07 2.75) and shots 0.8-6.2 s. Ricks holds ~2.9-3.2 w/s and an even cut rhythm. Pick takes for ~3.0 w/s, time-stretch each line toward it, keep atempo off when the takes are already fast, and keep shots 1.5-3 s (split long diagrams into 2-3 pictures). (2) *Endings:* the last line must be a complete sentence with a clear payoff ("Even the coworker's." reads as cut off). (3) *Prop scale:* the cartoon x1.8 pencil and a 1.6x graphite cone read as black arrowheads in the cup shot; check every prop close-up for scale. (4) *Simple must not mean small:* K22 took us to a low-stakes premise (a broken pencil tip) at 38 s. Ricks' misses are exactly the <=45 s, low-conflict ones. Keep the build simple, but the story needs real stakes, a mocker who pays, escalation, and 55-65 s. |
| K24 | **Best "stayed" so far came from the simplest, most evenly paced build:** hex-pencil v3 kept 70.2 % (orange 62.9 %, cow 62.6 %, earlier 44-60 %). Its opening is a physical action on frame 0 (sanding a pencil) and the mockery in line 2; voice at an even ~3.1 words/s, shots 1.4-3.7 s. But all three still got one ~1-1.2K batch, so stayed % alone is not what unlocks a second push; AVD fell to 63-86 % (safety-matches ~139 % from rewatches). Next: keep the K22/K23 recipe and test a stronger loop/rewatch ending plus 55-65 s stakes. | low-medium (one upload) | `videos/LEARNING-LOG.md` observation 15 |
| K25 | **Look v3 (owner 2026-12-03, after comparing with Ricks Clips):** our characters read as clinical: thick pure-black uniform outlines, perfect shapes, plain-colour bodies, flat unlit faces. Ricks: thinner warm, uneven lines, lopsided shapes, real outfits (collars, ties, pockets with pens, uniforms), eye whites with irises, and light from the scene on everything. Shading must be procedural (from the shot's lights), never a painted shape; every look change must live in the shared kit so it rolls over. Built: lit cards, hand ink, iris eyes, outfit pieces (ANIMATION-PLAYBOOK section 11). | owner rule | ANIMATION-PLAYBOOK 11 |
| K26 | **The look is LOCKED (owner 2026-12-03: "Perfect! Lock this in ... written in stone").** `STYLE-LOCK.md` is the look for every future video: hand-drawn ink, iris eyes (always matching), hair built from locks, outlined facial hair, clothes fitted to the torso outline, procedural shading only (lit cards, overlays wrap the body, contact shadows, no chin shadow), v3 post. Never restyle it per story; extend it only in the shared kit, with owner approval. | locked (owner rule) | sand-rails look stills, `references/style-lock/` |
| K27 | **Scenery budget (owner 2026-12-03, sand-rails):** the render farm draws without a GPU, so distant filler costs real time. sand-rails v1 placed up to 2,600 far pines for a horizon forest; the default is now ~800 slightly larger ones (same read at 55-475 m, about a third of the cost). Spend geometry where the camera is close; far bands get few, big shapes or a painted strip. | medium (render-time reasoning; v1 render as baseline) | `STYLE-LOCK.md` world rules; `videos/sand-rails/remotion/src/yard.ts` (`farTrees`) |
| K31 | **Next-video scope (owner 2026-12-04, after volcano-bomb): "why are manhole covers round" level of simplicity.** One everyday object, one place, one physical reason shown by the object itself; spend the effort on quality, not scale. Check `videos/` and the learning log before pitching: sky-ball already did Taipei 101. | strong (owner rule) | this conversation |
| K32 | **Just tell the story (owner 2026-12-07):** no names, no "the story goes" hedges, no dates or history bits in the narration; they read as boring and drop attention. Keep the sourcing and dramatisation notes in STORY.md, not in the voice. | strong (owner rule) | boot-slits script v2 |
| K33 | **Anime layer over our look is the house style (owner 2026-12-07 on golf-dents: "Love the style!").** Keep impact frames, sound words, speed/focus lines, smears, Dutch angles and manga panels. Next video adds: never a blurry subject (focus on the subject, checked per shot), longer impact frames on twos (~0.4-0.5 s), layered impact sound, and a silent beat before major action. | strong (owner rule) | `STYLE-LOCK.md` section 6 |
| K33 | **Hook = strange action + "because tomorrow he has to [impossible thing]" (owner 2026-12-07, golf-dents):** line 1 pairs the weird act with a deadline challenge on screen ("...because tomorrow he has to hit it over this lake"); line 2 raises it: nobody has ever done it, not even the champion, and there is a prize. Then the mocker, the attempt where everyone else fails, his success, and the mocker pays. Present tense through the story. | strong (owner rule) | owner reference Short; `videos/golf-dents/SCRIPT.md` v2 |
| K34 | **Owner notes on golf-dents v2 (2026-12-07):** (1) numbers beat words: give the exact count (336 dents, 250 yards) and a simple big invented prize ($100,000); (2) the mocker gets a quoted line ("You've ruined your ball. Everyone knows smoother is better."); (3) show the win itself first (the hole in one), the reward last; (4) the explanation must grow out of the story (the champion staring at the dents, a slow-mo replay) so it does not feel like a lesson; (5) action beats get intense, almost anime framing: extreme close-ups, impact frames, speed lines, chase cams, slow motion. | strong (owner rule) | `videos/golf-dents/SCRIPT.md` v3 |
| K35 | **End on the story's payoff; no "here's why" section (owner 2026-12-08).** In all three anime-era videos the explanation starts where the average view ends: boot-slits explains from 28.8 s (AVD 0:35), golf-dents from 38.0 s (AVD 0:37), bat-cup from 33.1 s. So: show the reason inside the action, in at most one line landing on the payoff ("Watch his boots: every time one lands, the cuts spread open"); the last line ends the story (no coda, no "look at your tires"). Target ~30-38 s. Check against the retention curves when they arrive. | medium (3 videos, curves pending) | owner's Studio stats 2026-12-08; `videos/*/voice/lines.json` |
| K11 | **YouTube's own line:** the swipe works like a thumbnail impression; Shorts that lose their seed batch's swipe test don't get pushed. There is no ideal length; posting time and volume are not levers. | strong (official) | `research/vasa/REPORT.md` |
| K28 | **No cuts: one moving camera through a big set (owner 2026-12-03, after sand-rails v3).** Ricks Clips' camera glides through a large 3D set from beat to beat, holds still only once the action is framed (1-2 s), and changes place with a fade or crossfade. Smooth, never rapid. Replaces the cut rhythm in K6 and K23; sets and assets must be bigger and better since the camera travels through them. | locked (owner rule) | owner observation; `STYLE-LOCK.md` section 4 |
| K29 | **Copy Ricks Clips as closely as possible (owner 2026-12-04), from the first frame study of 5 of their Shorts:** the camera moves ~2/3 of the time in eased 0.5-2 s swoops that land on a new framing every 2-3 s, holds 0.5-1.5 s; places change by carry-through moves, whips, short crossfades or story-material wipes; textured, richly lit, densely dressed sets with no ink on them; explanations as 3D macros, cut-aways and words on things in the world; 1-2-word captions; big faces and crowds. | locked (owner rule) + measured | `research/ricksclips/2026-12-04-frame-study.md`; `STYLE-LOCK.md` sections 3-5 |
| K30 | **Narrator = the owner's own cloned voice (owner 2026-12-04: "Perfect! Now let's use that voice going forward").** Qwen3-TTS 1.7B clone from 12 s of the owner's lively "Upload Your Brain" take, picked per line by script accuracy, then pitch within 1.5 semitones of the reference, then most pitch movement. Replaces voice B (a clone of a clone, which the owner heard as obviously AI). Never clone from a clone; check the reference is not silent (a silent reference made the model invent a woman's voice). | strong (owner ear test) | `tools/voice/gen_voice_owner.py` |

## Open questions and experiments
| Question | Test | Status / result |
|---|---|---|
| Does a silent, picture-only first 1.5 s beat a voiced opening? | elevator-jump: no voice, no text for 1.5 s; else = penny-drop | Rendered 2026-12-01; **waiting for upload + Studio numbers** (baseline: penny 55.6 % stayed) |
| Does the hit story engine (K3 opening + K13 arc + mechanism last) lift "stayed to watch" above ~60 %? | Next video built on K3/K13/K14, 55-65 s, plus SFX | Planned |
| Do sound effects lift retention? (K10) | One upload with SFX added over the piano, nothing else changed | Not started (needs owner OK: piano-only rule) |
| Do captions at mid-height, bigger, 1-2 words help? | Caption-only change | Not started |
| Warm saturated colour and bigger, more detailed faces vs our grey/white look? | Look-only change | Not started |
| Does a cause-and-effect story beat the myth-debunk chain? (K9) | A story-shape change with the same opening rules | Not started |
| Do dubbed audio tracks widen distribution? (GrubWick has them) | Enable YouTube's auto-dubbing on one upload | Not started |

## Study log (newest first)
- **2026-12-08: Ricks Clips public stats, 5 Shorts** (owner's Mac analysis) -> `research/ricksclips/2026-12-08-public-stats.md`.
  - All 61-66 s, no metadata, plain titles.
  - Titles, likes and metadata don't explain the reach. That agrees with the 12-01 hits/misses study: the difference is the opening and the story engine.
  - Open tests:
    1. One Short at 60-65 s, only if the story needs the time (never padded).
    2. One people/culture topic, to see if comments and subscribers rise.
- **2026-12-08: boot-slits at ~13 h vs golf-dents at ~5 h** (owner's Studio screenshots).
  - boot-slits ("Why He Cut Up His Brand-New B..."): **2.1K views, +81 % on typical**, still climbing at 13 h (no flattening). **77.0 % stayed** (best yet), AVD 0:35 on 44.6 s (~78 %).
  - golf-dents ("He Hammered His Balls!"): 1,139 views at 5 h, i.e. typical. Boot-slits had 1,528 at the same age. **66.0 % stayed**, AVD 0:37 on 61.6 s (~60 %); the AVD line dips at the end of the window.
  - Both start with someone deliberately damaging something new. The differences: boot-slits has a plain "Why he..." curiosity title, is short (45 s) and keeps the mechanism tight. golf-dents has a pun title, runs 62 s, and is the first anime-style video (impact frames, panels).
  - The swipe-away gap (23 % vs 34 %) is decided in the first seconds, before any of the anime style shows. So the title/first frame and the premise are the likely cause, not the new look.
  - bat-cup (the same premise shape, 48 s, the anime look with the fixes) was uploaded 2026-12-08; log its numbers when the owner shares them.
  - Next: keep the "Why He [damaged] His Brand-New [thing]" title shape. Stay near 45 s: bat-cup is 48 s. Compare the retention curves when they arrive (up to 2 days). Check both at 24 h.
- **2026-12-07: boot-slits at ~5 h:** 1,528 views (typical 800-1.1K), 74.9 % stayed, AVD 0:34. After four batch steps the line keeps climbing instead of flattening: the first sign of moving past the seed stage since manhole. Check at 24 h.
- **2026-12-07: boot-slits at ~4 h:** **73.8 % stayed (best yet**, prior best manhole 70.6 %), AVD 0:34 on 45 s (~76 %), 1.3K views and still stepping up ("216 more than usual"). Hook = a person deliberately damaging a new thing, said plainly ("On purpose."), plus a mocker and a vindication: more support for K3/K13. Hold is average, not better: the middle (storm) is the place to look when the curve arrives. -> `videos/LEARNING-LOG.md`
- **2026-12-03: look v3.** Owner wanted more life and less clinical characters; procedural lit cards, hand-drawn ink, iris eyes, outfits and v3 post built into the shared kit -> K25.
- **2026-12-03: stats for orange, cow, hex (16-23 h).** Stayed 62.9 / 62.6 / **70.2 %**, AVD 0:30 / 0:45 / 0:35, views 1.0K / 998 / 1.2K. Hex is the best stayed yet; still one test batch each -> K24, observation 15.
- **2026-12-02: hex-pencil rendered; owner: "this sucks, almost great"** -> K23 (pacing, ending, prop scale, stakes).
- **2026-12-02: cow-magnet posted.** Owner: the animation was the weak point (card characters doing hand actions, cows held up by layout fixes) -> K22. Log stayed %/AVD for orange and cow when shared.
- **2026-12-02: cow-magnet built** (2D cow cards in `videos/cow-magnet/remotion/src/cow.ts`, SVG stomach cutaway/X-ray/herd diagrams, 33 CC0 SFX cues). First stills: off-frame subjects in portrait -> K21.
- **2026-12-01: orange-freeze built** on the K13 story engine with real SFX, a cartoon ice shell, blue water + hose, new
  expressions and hats (owner notes). Craft rules -> `ANIMATION-PLAYBOOK.md` section 10, code -> `templates/holdup/remotion/src/kit/water.ts`, `ice.ts`,
  `templates/bridge/toon.ts`. Log its Studio numbers here when it is up.
- **2026-12-01: Ricks Clips, 17 transcripts (9 hits, 8 misses) + full upload list** (vidIQ; all 95 credits used).
  Hits open on a person doing a strange physical thing, left unexplained; a mocker; vindication; mechanism last via an
  everyday analogy. Misses open on questions, 'you' scenes, invented worlds or lists, or run under 45 s. The last three
  uploads (17-22 Nov) sit at 0.9-1.7M vs a 9.7M median: the format may be saturating.
  -> `research/ricksclips/2026-12-01-transcripts.md`, `research/ricksclips/2026-12-01-analysis.md`
- **2026-12-01: owner calls elevator-jump a dud** before upload (debunk chain, explanation in the middle, no mocker or
  payoff; same premise as GrubWick's 26K Short). Log its numbers anyway if it goes up.
- **2026-12-01: Rufus Rambles "Nobody Told Him He Was Fired!!", first 7.6 s** from the owner's phone screen recording.
  The opening shot is a face filling the frame while a calendar flips FEB 2014 -> JAN 2024 and he ages; sound at full
  level from 0.0 s; 1-2-word captions at mid-height; warm orange/teal colours; each shot acts out its line.
  -> `research/outliers/2026-12-01-vidiq.md`, `research/outliers/3_ir331wloc-first-7s.jpg`, `frame0-rufus-vs-elevator.jpg`
- **2026-12-01: vidIQ outlier study** (connector now available: transcripts, "watch" walkthroughs, channel lists,
  outlier search). Rufus Rambles' breakout 762K vs 1.3-6.9K for its other Shorts; GrubWick 10K-3.2M, breakouts at
  1.5M (dishwasher fired) and 2.9M (helicopter ship). Every opening states premise + consequence in sentence 1.
  GrubWick's "He Fell 47 Floors And Survived" (premise nearly our Elevator's) was one of its weakest (26K).
  -> `research/outliers/2026-12-01-vidiq.md`, `videos/LEARNING-LOG.md` observation 14
- **2026-12-01: penny-drop at ~4 h:** 55.6 % stayed, AVD 0:55 on 47 s (~118 %). The full frame-0 hook recipe did not
  move the swipe. -> `videos/LEARNING-LOG.md` observation 13
- **2026-11-30: jeans-rivets at 6 h:** 55 % stayed, AVD ~90 %; seed stall at ~950 views. -> observation 12
- **2026-11-28: lottery-couple (simplicity experiment):** 43.8 % stayed, AVD 62 %, worse than safety-matches on every
  measure. -> observation 11
- **2026-11-28: reference study, *Why Humans Can't Pick Random Numbers* (9.7M) and *Money Glitch in Pudding* (3.4M):**
  one subject per shot, new picture every 2-2.5 s, big faces, small white captions, "person beats a system" stories with
  a huge number as payoff. -> `ANIMATION-PLAYBOOK.md` 1b, `refs/TgyHSIttwdM`, `refs/inwRErTlFHg`
- **2026-11-26: safety-matches at 8 h:** first Short in look v2 + Fix-Fail Chain + read-along captions; 60.5 % stayed,
  AVD ~139 % (best hold so far), but the usual ~1.2K test batch. -> observation 9
- **2026-11-25: first YouTube Analytics pull (17 Shorts):** one test batch each, ~half swipe early, worst relative
  retention at 6-10 s on every curve, only *Barrels* (13 s) pushed past its seed. -> observations 1-8
- **2026-11-23: Vasa research report:** YouTube's official account of the Shorts feed; the Ricks Clips format and title
  patterns. -> `research/vasa/REPORT.md`

## Retired beliefs
- *"Chunky low-poly, flat colours"* sets (STYLE-LOCK world rule 3) and read-along captions: replaced by K29 (2026-12-04).
- *"Cut to the noun, a new picture every 2-2.5 s"* (K6) and the even cut rhythm with 1.5-3 s shots (K23): replaced by K28
  (2026-12-03): one continuous camera move through the set; fades or crossfades only.
- *"No captions or labels in the video"* (`SKILL.md`, bridge era): replaced by read-along captions from safety-matches
  (2026-11-26); captions are now standard.
- *"Plain backgrounds"* as a rule (`ANIMATION-PLAYBOOK.md` 1b, 2026-11-28): softened after lottery-couple (K7); keep
  one subject per shot but on textured look-v2 sets.

## Research tools (2026-12-01)
- **vidIQ connector** (connected): outlier search, any video's transcript (5 credits), a scene-by-scene "watch" of a Short
  (10), channel upload lists (5), title/thumbnail scoring, keyword and trend research. Per-Short "Stayed to watch" for our
  own channel (`shorts_stayed_to_watch` report, 5) works once the vidIQ browser extension is installed and signed in on the Mac.
  Plan: 150 credits a month, renewing on the 8th, plus 20 add-on credits.
- **GitHub render farm** (`.github/workflows/render.yml`, free on this public repo): push `render-requests/<story>.json`
  (or Actions -> "Render a Short" once it is on main). 20 machines in parallel; orange-freeze (1,942 frames, 1440x2560) took
  ~50 min vs ~6 h in the cloud container. Output: Releases -> `render-<story>`. Next: re-render only changed shots; cheaper scenes.
- **Freesound** (CC0 sound effects, free, API key saved on the cloud environment): `tools/sfx/freesound.py search|get`
  downloads to `assets/sfx/` with sources in `assets/sfx/sources.json`; `tools/sfx/place.py` lays a cue sheet
  (`videos/<id>/audio/sfx-cues.json`) into `audio/sfx.wav`, which `audio/music.py` mixes in (ducked 3 dB under words).
- **Windsor.ai connector** (connected): our channel's YouTube Analytics (views, retention curves, traffic sources).
- **Phone screen recording** of a reference Short: frames at 4 per second plus audio; best for studying openings.
- `tools/refs/grab.sh` on the Mac: full frame/audio/cut packs of reference Shorts.

## Where the detail lives
- Upload numbers, observations, hypotheses: `videos/LEARNING-LOG.md`
- Outside studies: `research/` (reports, outlier notes, frames) and `refs/<video-id>/` (frames, audio, cuts, transcripts)
- Craft rules that came out of the learning: `ANIMATION-PLAYBOOK.md`, `SHORTS-STORYTELLING.md`, `QUICK-WHY.md`
- Per-video experiment notes: `videos/<story-id>/STORY.md` (`experiment:` line)
