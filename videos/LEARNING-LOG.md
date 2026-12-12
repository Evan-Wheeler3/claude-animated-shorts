# Hold Up — learning log

The raw numbers and observations. The conclusions, confidence levels and the study log are in `LEARNINGS.md` (root):
update both after every upload.

One row per upload. Add a row after every release and re-pull at 48 h and 7 d. Rules for reading it:
`SHORTS-STORYTELLING.md` → "Learning from uploads" (observations ≠ hypotheses; change 1-2 variables at a time).

**Source:** YouTube Analytics via the Windsor.ai connector, pulled 2026-11-25 (last 30 days; Analytics data ends
2026-11-22 Pacific, so anything published after that is still blank).

## How each column is measured
| Column | Meaning | Caveat |
|---|---|---|
| 48 h / 7 d | Views on the publish day + next day / first 7 days, by Analytics calendar day (Pacific) | Calendar-day buckets, so "48 h" is 24-48 h depending on publish time |
| Stayed (Studio) | YouTube Studio "Stayed to watch" (viewed vs swiped) | **Not in the API or Windsor.** Copy it from Studio → Analytics → the Short → "Viewed vs swiped away" |
| Engaged ÷ views | `engaged_views / views`: share of plays that got past the first seconds | Closest proxy for Stayed. Views include replays, so this reads lower than Stayed |
| Avg % viewed | YouTube `average_view_percentage` | Counted over viewers who stayed; replays can push it past 100% |
| RRP min | Lowest "relative retention performance" on the curve and where it happens. 0 = worst vs. YouTube videos of similar length, 1 = best | Only pulled for 7 Shorts so far |
| End kept | `audience_watch_ratio` at the last 1%: plays still watching at the end ÷ views | |
| Captions | CC track per the API (none on any upload). Burned-in captions: none on Niagara and Vasa (repo); **owner to confirm** for the rest | |
| Voice / hook | From the repo where the story lives there; `?` = owner to fill | |

## Uploads
| Published (UTC) | Short (title as uploaded) | Hook line | Len | Captions | Voice | 48 h | 7 d | Stayed (Studio) | Engaged ÷ views | Avg % viewed | RRP min | End kept | Likes / com / shares / subs | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11 Nov | How to Escape from Alcatraz! | ? | 125 s | no CC | ? | 1,173 | 1,177 | | 55% | 60% | | | 26 / 1 / 0 / 4 | Longest upload |
| 12 Nov | "November 11, 2026" (topic ?) | ? | 104 s | no CC | ? | 1,192 | 1,202 | | **68%** (best) | 56% | | | 25 / 0 / 0 / 1 | Date as title, yet best engaged ratio |
| 12 Nov | How Much $ Will GTA VI Make??? | ? | 90 s | no CC | ? | 1,212 | 1,217 | | 58% | 55% | | | 33 / 0 / 1 / 0 | |
| 13 Nov | Beach Whale + Dynamite = ??? | ? | 71 s | no CC | ? | 1,258 | 1,288 | | 46% | 70% | | | 56 / 0 / 0 / 0 | Most likes |
| 13 Nov | The Great Emu War! | ? | 70 s | no CC | ? | 1,114 | 1,116 | | 59% | 50% | | | 22 / 0 / 0 / 3 | |
| 14 Nov | The Eiffel Tower has been scheduled for demolition for almost 100 years! | ? | 60 s | no CC | ? | 1,044 | 1,248 | | 50% | 44% | 0.26 @ 9 s | 20% | 32 / 0 / 0 / 2 | Worst relative dip |
| 14 Nov | Would you Survive a Western Standoff? | ? | 46 s | no CC | ? | 1,283 | 1,302 | | 46% | 60% | | | 23 / 1 / 0 / 1 | |
| 14 Nov | Why Airplane Windows are Round | ? | 67 s | no CC | ? | 1,238 | 1,429 | | 58% | 54% | 0.35 @ 9 s | 21% | 27 / 0 / 0 / 2 | **Same topic as the Step 2 candidate** |
| 15 Nov | Why are Barrels Shaped like that?? | ? | 13 s | no CC | ? | 2,432 | **2,868** | | 49% | 95% | 0.67 @ 6 s | 68% | 27 / 0 / 0 / 1 | Only upload pushed past its seed (days 2-4) |
| 16 Nov | That annoying seatbelt lock is the same thing that saves you in a crash. | ? | 32 s | no CC | ? | 1,417 | 1,467 | | 53% | 67% | | | 25 / 0 / 0 / 1 | |
| 16 Nov | "November 16, 2026" (topic ?) | ? | 31 s | no CC | ? | 806 | 808 | | **27%** (worst) | 105% | 0.50 @ 9 s | 27% | 9 / 0 / 0 / 0 | Date title; most swiped |
| 16 Nov | Why are School Buses Yellow?? | ? | 47 s | no CC | ? | 1,358 | 1,438 | | 57% | **100%** | 0.61 @ 7 s | 34% | 44 / 0 / 0 / 1 | Best hold for its length |
| 17 Nov | The line to buy GTA VI is 3,000 miles long! | ? | 41 s | no CC | ? | 408 | 946 | | 57% | 62% | | | 15 / 1 / 0 / 0 | Seed arrived on day 2 |
| 18 Nov | The 63yo Woman who survived Niagara Falls in a Barrel! | "In 1901, a 63-year-old woman decided to go over Niagara Falls." | 36 s | none | ? | 1,271 | 1,293 | | 49% | 69% | 0.34 @ 9 s | 46% | 28 / 2 / 0 / 2 | Repo: `videos/niagara-barrel` |
| 18 Nov | This Toilet Sunk a Submarine! | ? | 41 s | no CC | ? | 1,190 | 1,230 | | 53% | 52% | | | 21 / 0 / 0 / 4 | |
| 19 Nov | Stupid Phil Won't Leave! | ? | 53 s | no CC | voice B (Qwen3 clone) | 1,786 | 1,795 | | 46% | 71% | 0.49 @ 10 s | 52% | 37 / 3 / **2** / 3 | 2nd most views; most comments and shares; best ending (RRP 0.95) |
| 23 Nov | How a Guardrail Saves Lives! | ? | 42 s | no CC | ? | 1,103 | (pending) | | 47% | 70% | | | 33 / 1 / 0 / 1 | |
| 24 Nov | "November 23, 2026" = **Vasa** | "Sweden's largest warship only sailed for twenty minutes!" | 58 s | none | am_puck (Kokoro) | (pending) | (pending) | | (pending) | (pending) | (pending) | (pending) | — | Public counter 193 views at about 1.5 days. Analytics has no data yet. Re-pull 27 Nov |
| 26 Nov | How Matches Were Invented! (safety-matches) | "The oldest way to make fire is to rub two sticks together." | 57 s | **read-along (yellow active word)** | voice B (Qwen3 clone) | 1.2K at 8 h (flat after ~4 h) | (pending) | **60.5%** | (pending) | **~139%** (AVD 1:19 on 57 s; Studio: "0:41 more than usual") | (pending) | (pending) | (pending) | First Short in look v2 + Fix-Fail Chain + captions. Best hold by far (loops/rewatches); views still one test batch. 98.3% Shorts feed. Retention curve pending (2 days) |
| 1 Dec | Can A Penny Off The Empire State Building Kill You? (penny-drop) | "A man tosses a penny off the Empire State Building and makes a wish." + on-screen "COULD THIS PENNY KILL SOMEONE?" from frame 0 | 47 s | read-along | voice B (Qwen3 clone, +8 % speed) | (pending) | (pending) | **55.6%** | (pending) | **~118%** (AVD 0:55 on 46.8 s; Studio: "0:15 more than usual") | (pending) | (pending) | (pending) | First upload with the full new opening: frame-0 penny close-up already moving, big hook question from frame 0, voice on frame 0, loops to the start. Codex 3D assets. Screenshot at ~4 h |
| 2 Dec | Why Farmers Spray Water Be… (orange-freeze) | (repo: `videos/orange-freeze/SCRIPT.md`) | 48 s | read-along | voice B (Qwen3 clone) | 1.0K at 23 h (flat after ~4 h) | (pending) | **62.9%** | (pending) | ~63% (AVD 0:30 on 48 s; Studio: "about the same as usual") | (pending) | (pending) | (pending) | First K13 story-engine upload with real SFX. 97.1% Shorts feed. Screenshot 3 Dec, 7:49 AM |
| 2 Dec | Feed Your Cows Magnets! (cow-magnet) | (repo: `videos/cow-magnet/SCRIPT.md`) | 52 s | read-along | voice B (Qwen3 clone) | 998 at 19 h (two steps: ~550 in the first hours, ~400 more around 12-14 h) | (pending) | **62.6%** | (pending) | **~86%** (AVD 0:45 on 52 s; Studio: "0:03 more than usual") | (pending) | (pending) | (pending) | Owner: animation weak (K22). 97.9% Shorts feed. Screenshot 3 Dec, 7:49 AM |
| 2 Dec | Why Pencils Have 6 Sides?! (hex-pencil v3) | "An architect sanded six flat sides onto her pencil." | 45 s | read-along | voice B (Qwen3 clone), even ~3.1 words/s | 1.2K at 16 h (no views for ~9 h, then one batch) | (pending) | **70.2%** (best so far) | (pending) | ~78% (AVD 0:35 on 45 s; Studio: "about the same as usual") | (pending) | (pending) | (pending) | K22 simple build + K23 fixes (even pacing, 18 shots of 1.4-3.7 s). 97.4% Shorts feed. Screenshot 3 Dec, 7:48 AM |
| 4 Dec | Why The Military Bombed Lav… (volcano-bomb) | "If you ever see lava about to swallow a city, dropping bombs on it might save everyone." | 57 s | read-along | owner's cloned voice (first upload with it) | **1,065 at 39 h** (flat after ~2 h; "about the same as usual") | (pending) | 66.5 % | (pending) | 64.8 % (AVD 0:37 on 57 s) | (pending) | ~25 % (curve) | 1 sub | **First 3D continuous-camera, Ricks Clips look upload** (frame 0 = pilot in a diving bomber, lava below; BOOM at ~2.5 s). Owner: "probably our highest quality video yet". Uploaded the farm render v4 (town ground shows as dirt from ~30 s; v5 fixes it). Owner's suspects to test only after the numbers: pacing, camera movement, asset clipping. Change nothing until this one's data is in. |
| 4 Dec (~23:00) | Why Manhole Covers Are Round (manhole-covers) | "If you ever make a square manhole cover, it's going straight down the hole." | 38 s | read-along | owner's cloned voice | **3.3K at 39 h** (still rising to ~30 h; "2.0K more than usual") | (pending) | **70.6 %** (best so far) | (pending) | **81.9 %** (AVD 0:31) | (pending) | ~45 % (curve) | 1 sub | First upload past one test batch since *Barrels*: a second push at ~10-20 h. Curve starts ~140 % (rewatches) and falls smoothly, no cliff. Screenshot 6 Dec, 8:02 AM |
| 5 Dec (~03:00) | The Real Purpose of Eyepatch… (eye-patch) | "Pirates might have worn eye patches over a perfectly good eye." | 35 s | read-along | owner's cloned voice | **2.0K at 35 h** ("721 more than usual") | (pending) | 64.9 % | (pending) | 69.6 % (AVD 0:24) | (pending) | ~25 % (curve) | 0 subs | **Cliff at ~4-5.5 s** (~110 % → ~85 %) during "Watch. This pirate's up on deck, in blazing sun." (scene-setting, no action). Long slide from ~0:24 to the end. Screenshot 6 Dec, 8:03 AM |
| 6 Dec | "December 6, 2026" (lightning-armor v2) | "Wearing a suit of armor in a lightning storm makes you invincible." | 34 s | 2-word captions | owner's cloned voice | 222 at ~2 h ("268 less than usual"), flat after ~20 min | (pending) | **52.7 %** (target was 75 %) | (pending) | ~62 % (AVD 0:21) | (pending) | (pending) | 0 subs | Experiment failed. Frame 0 = the payoff mid-strike, thunder at sample 0, outrageous claim, rewind at ~3 s. **Date as title** (a confound: the two earlier date titles were among the worst). Screenshot 6 Dec, 12:04 PM |
| 7 Dec (~9 AM) | Why He Cut Up His Brand-New B… (boot-slits) | "He took a knife to his brand-new boots. On purpose." | 45 s | 1-2-word captions | owner's cloned voice | **1,528 at ~5 h** (typical 800-1.1K; "428 more than usual"; four steps in the first ~4 h, then a steady climb instead of the usual flat line) | (pending) | **74.9 %** (best so far; 73.8 % at ~4 h) | (pending) | ~76 % (AVD 0:34 on 44.6 s; "about the same as usual") | (pending) | (pending) | 0 subs | Owner-picked "breaking something that turns out good" premise: frame 0 = knife going into a new boot sole, stated on purpose; mocker (crew laughs) -> storm -> vindication (the catch) -> X-ray mechanism -> tire tie-in. First 3D ship-deck upload. 96.1 % Shorts feed, 2.2 % other features, 1.4 % search. Screenshots 7 Dec, 12:56 PM and 1:58 PM |

Engaged ÷ views across the 17 Shorts with data: median **53%**, range 27-68%. Views: median **1,248**. Totals:
3 shares and 26 subscribers gained on about 23k views.

## What the data shows (observations)
1. **Every Short gets one test batch and stops.** About 1,000-1,300 Shorts-feed views arrive within roughly 24 h, then
   near zero. 84-100% of 7-day views come in the first 48 h. 94-97% of views come from the Shorts feed (`SHORTS`
   traffic source), with search at 1-4% and subscribers at almost nothing. Only *Barrels* got a second push (2,868 views).
   This is the "seed audience" stage YouTube describes (`research/vasa/REPORT.md`, official line): no upload has passed it.
2. **About half of each test batch swipes in the opening seconds.** Engaged ÷ views has a median of 53%.
3. **The worst stretch is seconds ~6-10, on every curve.** All 7 retention curves reach their lowest relative
   performance at 6-10 s (0.26-0.67), i.e. worse than similar-length YouTube videos at exactly that point. After that,
   relative performance climbs every time and ends at 0.68-0.95: viewers who get past ~10 s watch better than average.
   The middles and endings are not the problem.
4. **Long uploads bleed through the middle.** *Eiffel* (60 s) and *Airplane windows* (67 s) lose half their viewers by
   the 25% mark and keep 20-21% at the end. The 13-47 s Shorts keep 27-68% at the end.
5. **Almost nobody shares.** 3 shares in total, 2 of them on *Phil*. Likes are 2-10% of engaged views.
6. **Length alone doesn't sort the results.** The 13 s *Barrels* got the most views. The 47 s *School buses* held 100%
   viewed and still got only a seed batch.
7. **Captions are untested.** No upload has a CC track, and the repo's rule is "no captions or labels". There is no
   captions comparison in this data.
8. **Vasa is the first Short whose test batch itself is small:** 193 public views at about 1.5 days, against
   1,100+ in the first day for every other Short. Analytics hasn't caught up, so the data can't say why yet.

9. **safety-matches (8 h):** the new format holds viewers far better than anything before (AVD 1:19 on a 57 s Short,
   ~139%, so many watch it more than once; previous best Avg % viewed was 105%). But the test batch was the usual size
   (~1.2K, flat after ~4 h), and 39.5% still swiped away at the start. So the body works; the **opening** is what
   limits distribution. Its first line is a calm statement ("The oldest way to make fire is...") over a caveman
   sitting down, with no question or surprise in the first 2 s.

10. **Reference study (2026-11-28), outside channels in our format:** *Random numbers* (9.7M views, 47 s) and
    *Pudding money glitch* (3.4M, 59 s). Both: one subject per shot, a new picture every 2–2.5 s, plain bright sets,
    big expressive faces, one small white caption word, and a "person beats a system" story with a huge number as the
    payoff. Details and rules: `ANIMATION-PLAYBOOK.md` section 1b; frames and transcripts in `refs/`.

11. **lottery-couple (22 h 45 m), the simplicity experiment: worse than safety-matches on every measure.** 507 views
    (rank 9 of 10), 43.8 % stayed to watch (safety-matches 60.5 %), AVD 0:37 = 62.3 % of a 60 s Short (safety-matches
    1:19 ≈ 139 %), 14 likes, engaged views flat after ~5 h. Published under the title "November 27, 2026" (a date title).
    Changed at once: plain flat sets, one prop per shot, ~2.2 s pictures, a "person beats a system" story with a maths
    explanation in L02-L05. One video, so it can't say which change hurt; the retention curve (where people left) is needed.

12. **jeans-rivets (6 h): body works, opening doesn't.** ~950 views and flat (the usual seed-batch stall), **55 % stayed
    to watch**, AVD 0:34 of a 37.8 s Short (≈ 90 %). Title "How Blue Jeans Were Invented"; look v2 textured sets;
    hook line "Blue jeans were invented for one woodcutter." over a stick man chopping a log, read-along caption only.
    Every Short so far stalls at ~1–1.4K with 44–61 % stayed; none has reached the ~65–70 % that outside guides name
    as the first gate. The "hook as big on-screen text on frame 1" experiment (row 1 of Experiments) has never actually
    been run: jeans' frame 1 showed a woodcutter, not jeans, and no question.

13. **penny-drop (~4 h): the big on-screen hook did not change the swipe rate.** 55.6 % stayed to watch (jeans 55 %,
    safety-matches 60.5 %, lottery 43.8 %), AVD 0:55 on a 46.8 s Short (≈ 118 %, "0:15 more than usual"). This was the
    first upload with the whole frame-1 recipe: hero object moving on frame 0, a big question ("COULD THIS PENNY KILL
    SOMEONE?") from frame 0, voice from frame 0, loop ending. Stayed is now 44–61 % across five very different openings
    (calm statement, character action, question + big text), while the bodies hold 90–139 %. So the openings we have
    tried don't move the swipe much; whatever decides it is either something every upload shares, or the topic itself.

14. **Outlier study via vidIQ (2026-12-01, `research/outliers/2026-12-01-vidiq.md`).** Two channels in a look close to ours
    (2D or 3D characters on low-poly sets, ~2.2-2.5 s shots, outlined 2-3 word captions). Rufus Rambles' breakout got 762K while its
    other recent Shorts got 1.3K-6.9K, about where ours sit; GrubWick's range is 10K-3.2M. So the same channel, look and pacing
    produce both a ~1-5K video and a breakout. In all four videos read, the **first spoken sentence, from 0:00, states the
    whole premise with its consequence** ("A fired man worked ten more years, because the email that fired him went to spam").
    The hits are cause-and-effect stories that escalate to an ironic payoff, carry many sound effects plus music, and do not loop.
    GrubWick ran nearly our Elevator premise ("A cable snaps, and Alcides Moreno has 47 floors left to fall.") and that was one of
    its weakest Shorts (26K).

15. **orange-freeze, cow-magnet, hex-pencil (16-23 h, screenshots 3 Dec).** Stayed to watch: orange 62.9 %, cow 62.6 %,
    **hex 70.2 %**, the first upload over 61 % (safety-matches 60.5 %, penny 55.6 %). AVD: orange ~63 %, cow ~86 %, hex ~78 %
    of length, all below safety-matches (~139 %). Views are still one ~1.0-1.2K test batch each, 97-98 % from the Shorts
    feed. Hex got the most views (1.2K) after ~9 h with none. So: the simple, evenly paced hex opening (a physical action
    plus the mockery in line 2) cut the swipe from ~37 % to ~30 %, but 70 % stayed did not by itself earn a second push.

16. **sky-ball (~4 h, screenshots 4 Dec; title "Why Skyscrapers Hang Steel..."). One continuous camera, no hard cuts (K28),
    rich textured sets, Ricks Clips story shape.** 1,105 views (usual range 890-1,100), **69.9 % stayed to watch** (hex 70.2 %),
    **AVD 0:49 = ~63 % of 77 s**, 0:03 above the channel's usual; the AVD line was still climbing at hour 4. 0 subscribers.
    So the cut-free camera held the swipe rate at hex's level but did not lift it; the test batch is the same size.
    Retention curve not processed yet. Owner: "Perfect, that video looks great"; one note for next time: the camera must
    not clip through walls (now in STYLE-LOCK section 4).

17. **manhole-covers vs eye-patch (35-39 h, screenshots 6 Dec). Same format, same length band, same "Watch." second line.**
    Manhole: 70.6 % stayed (best so far), AVD 81.9 %, 3.3K views and a second push, curve smooth from start to end.
    Eye-patch: 64.9 % stayed, AVD 69.6 %, 2.0K views, and the one sharp drop sits at ~4-5.5 s. What differs there:
    manhole's line 2 is an action on the hero prop ("lifts the square lid off and tips it up") that starts the failure
    at once (it drops through at ~7 s); eye-patch's line 2 sets a scene ("up on deck, in blazing sun") and the
    failure (blind in the hold) only arrives at ~7-8 s. Manhole's hook also names a concrete, visual consequence
    ("going straight down the hole"); eye-patch's is a soft "might have". Eye-patch also lost far more in the last
    third (the MythBusters/plausible line and two-line outro), manhole held to the final second.
    Hypothesis for the next scripts: **seconds 3-6 must be an action on the hero object, never scene-setting**, and
    the payoff of the claim should be on screen by ~7 s.

18. **volcano-bomb (39 h, screenshot 6 Dec): 66.5 % stayed, AVD 64.8 % of 57 s, 1,065 views, one test batch only.**
    The curve loses its biggest share in one long slope from ~4 s to ~14 s (~118 % → ~70 %), exactly where the script
    turns from the hook to history set-up: "Because in 1935, the lava was a mile away from swallowing a town in Hawaii.
    Nothing could stop it, so a volcano scientist named Thomas Jaggar called the Army..." (date, place, name, no action
    on screen yet). Three uploads now agree (manhole, eye-patch, volcano): **the 3-10 s stretch must be the hook's
    action happening, not context.** Context costs the most viewers wherever it sits early.

19. **lightning-armor (~2 h): 52.7 % stayed, the worst since penny-drop, against a 75 % target.** The "frame 0 = payoff,
    outrageous claim, rewind" opening did not lift the swipe; it fell. Sorting every upload with a Stayed number by
    **what kind of question it is** (owner prompt 2026-12-06: "what is working about manhole that analytics can't see"):

    | Kind of topic | Uploads (Stayed) |
    |---|---|
    | *Why is this everyday object shaped like that?*, answered by showing the wrong shape fail | manhole 70.6, hex 70.2, sky-ball 69.9 |
    | Everyday object, but told as history ("was invented for...", "the oldest way...") | safety-matches 60.5, jeans 55 |
    | History event / trivia | volcano 66.5, eye-patch 64.9, lottery 43.8 |
    | Odd practice most people have never seen | orange 62.9, cow 62.6 |
    | Myth / "would X happen?" | penny 55.6, lightning 52.7 |

    The top three are the same kind of video: an object the viewer has seen hundreds of times (no context needed at frame 0),
    a question many people have already wondered (manhole is a famous interview riddle), and an answer the viewer can
    check with their own eyes in a few seconds (the square lid visibly falls through; the round pencil visibly rolls off).
    The bottom group asks the viewer to accept a claim about something they've never experienced and can't check, and
    lightning-armor's claim is also hedged in its own last line. Hypothesis: **topic type, not the opening technique, is
    what has moved Stayed above 70 %.** Test: the next 2-3 uploads all "why is this everyday object shaped like that",
    with the wrong shape failing on screen, plain question titles.

20. **boot-slits (3,677 views, 65 % engaged, 119 likes = 3x any other upload; 30-day pull 2026-12-12).** Retention curves
    lined up against each script line (YouTube audience-watch ratio, at the end of each line):

    | | 2 s | ~8 s | ~15 s | ~25 s | end of explainer | last frame |
    |---|---|---|---|---|---|---|
    | boot | 1.18 | 0.99 | 0.91 | 0.84 | 0.76 | 0.49 |
    | manhole | 1.15 (3.3 s) | 0.96 | 0.83 | 0.75 | 0.67 | 0.40 |
    | bat (anime) | 1.06 (5 s) | 0.81 | 0.71 | 0.69 | 0.51 | 0.42 |
    | golf (anime) | 1.02 (5.6 s) | 0.70 | 0.61 | 0.58 | 0.42 | 0.26 |
    | speech (anime) | 1.11 (3.5 s) | 0.81 | 0.72 | 0.65 | 0.42 | 0.41 |

    - **All the difference is made in 0-15 s.** From ~15 s on, every video loses viewers at about the same slow rate
      (0.2-1.2 points/s). The anime set pieces (bat, golf and speech, 20-35 s) land in that flat stretch: they neither
      lift nor sink the curve, because the viewers who would leave have already left during the setup.
    - **Hook length:** boot's hook is 11 words / 2.0 s, one image, no clause. bat and golf hooks are 5-5.6 s single
      sentences carrying a "because tomorrow he has to..." stakes clause.
    - **What follows the hook decides it.** Boot's L02-L04 answer "why would he?" with a *danger the viewer feels*
      (soaked deck, "one slip can send you over the rail") by 15 s. golf's L02 spends 7.5 s on contest rules (yards,
      "no one has ever", champion, $100,000) and lost 27 points, the worst stretch measured on any video. bat's L02 (rules
      and prize) lost 13; speech's L02 (medical reasoning: coughing blood, lungs) lost 15.
    - **Pictures in the first 15 s:** boot holds 6 shots, each with a face or the hero's hands acting (a deadpan face
      looking at the lens on frame 0, a giant sole filling the frame as the knife cuts, the crew laughing); the wide
      establishing shot of the ship comes only at 8.5 s, after the hook. golf cuts 12 times, and 4-10 s are empty lake
      landscapes, a "250 YARDS" graphic and money stacks: no character on screen, in exactly the stretch that lost most.
    - **Colour:** boot's hero is one saturated yellow slicker against a dark blue rainy night. golf is pastel dusk.
    - **Pace:** the two best uploads (boot, manhole) are both read at 3.9 words/s; speech was slowed to ~3.0.
    - **Likes (hypothesis):** the stakes resolve as a rescue: the mocker slides toward the rail and the hero catches him
      by the collar. That's a warm, generous win, not a prize. Boot's explainer is shown on the boots ("Watch his boots")
      with two everyday similes (puck on ice, squeegee) and lost only 0.7 points/s.
    - **End:** boot drops sharply in its last 4 s ("Look at your car tires"), as viewers swipe once the answer lands.
      Fine, but it suggests ending one beat sooner.

## Hypotheses (not shown by the data)
- **(after lottery-couple) "Simple" was copied as "plain", and that read as cheap.** The references are simple per shot
  but their sets are rich (painted desert office, real 3D grocery aisles); ours were flat colour walls. The playbook 1b
  "plain backgrounds" rule overreached from two videos. Test: keep one subject per shot but return to the textured look-v2
  sets of safety-matches.
- **(after lottery-couple) Explaining a mechanism loses people.** L02-L05 (how a roll-down works) is 15 s of abstract
  explanation before anything happens to Jerry. safety-matches explained through a character failing on screen.
- **Our shots are too busy, not too many.** The references change the picture *more* often than we do, but each shot
  has one subject on a plain background. Test: the next video built to playbook 1b, same voice and length band.
- **Story type matters.** Both references are about one person and a clever stunt; traffic-lights is the history of
  an object. Compare its retention with safety-matches (people with a problem) when the numbers are in.
- The 6-10 s dip is the "orient" stretch after the hook (dates, names, setup), e.g. Niagara line 2-3 and Vasa L02-L04
  (guns, sculptures, "The King had approved the design himself."). It matches the "long dates/names before viewers
  know why they matter" warning in `SHORTS-STORYTELLING.md`. **Test:** a second hook or reveal by ~6 s.
- The low share count suggests the Shorts inform but don't give a "you have to see this" payoff. *Phil*, a comedy
  story, got 2 of the 3 shares.
- Vasa's small test batch: possibly an opening that reads poorly at phone size, or simple counter lag. The date title
  probably isn't the cause: the 12 Nov date-titled Short did fine. Check Studio's "Viewed vs swiped" for Vasa first.
- Titles probably matter little in the feed (search brings 1-4% of views), but a date title wastes the search and
  browse traffic there is.

## Experiments
| Next upload | Variable changed | Held constant | Success looks like |
|---|---|---|---|
| next after safety-matches | **Opening only:** first 1.5 s = a surprising claim or question shown on screen (e.g. "Matches used to explode in your pocket"), with motion on frame 1; body format unchanged (Fix-Fail Chain, look v2, read-along captions, voice B) | everything after ~3 s | Stayed to watch > 70%; views keep rising after hour 4 |
| next after traffic-lights | **Visual simplicity (playbook 1b):** one subject per shot, plain bright sets, picture change every 2–2.5 s, person-beats-a-system story | voice B, piano, read-along captions (1–3 words), hook on frame 1, ~45–60 s | Stayed to watch > 70%; Avg % viewed ≥ safety-matches |
| after that | **Captions only:** one small white word, no highlight | everything else | Stayed to watch and AVD not lower |
| (Step 2) | Hook extended: claim proven on frame 1 **and** a second reveal by ~6 s | voice, length band | Engaged ÷ views > 60%; RRP at 10 s > 0.5; any views past day 2 |
| lightning-armor (owner target 2026-12-05: **Stayed >= 75 %**) | **Frame 0 = the payoff mid-strike** (brightest frame: bolt on the raised sword, shocked face ~35 % of width, x-ray soldiers either side), thunder crack at sample 0, an outrageous flat claim ("...makes you invincible"), a rewind as a second hook at ~3 s, the full strike again by ~6 s | one continuous camera, owner voice, piano, 2-word captions, textured set (sky-ball / eye-patch format) | Stayed >= 75 % (best so far 70.2 %) |
