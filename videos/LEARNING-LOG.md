# Learning log: every upload, what it tested, what happened

Data: YouTube Analytics via the Windsor.ai connector (last 30 days, pulled 2026-12-04). "Stay" = engaged views ÷ views:
the share of plays that went past the first seconds (the connector cannot read Studio's "Stayed to watch"; this is the
closest proxy). "Avg %" over 100 means people rewatched. Lifetime views are from the YouTube Data API.
Add a row for every new upload at 48 h and 7 days, with what it tested (hook, length, captions, voice, title).

## Diagnosis (2026-12-04)
1. **Every Short lands on the same plateau.** 28 Shorts with data: median 1,224 views, almost all between 950 and 1,500,
   whatever the topic or production quality. That pattern means YouTube shows each Short to a first test batch of
   ~1,000 people and none earns a wider push.
2. **About half of viewers swipe away in the first seconds, on every video.** Stay proxy median 52% (27-68%). This is the
   bottleneck: retention among people who stay is often good (several over 100% = rewatches), but they are only half.
3. **Shortest video = best video.** "Why are Barrels Shaped like that??" (13 s) got 2,872 views, 2x the median, with 95%
   viewed. One data point, but it is the only breakout. 29-32 s videos (tires, seatbelt) also sit at the top of the plateau.
4. **Nothing gets shared.** 3 shares across 28 Shorts. Shares are the clearest sign YouTube looks for to push wider.
5. **Seven uploads are titled with a date** ("November 29, 2026" x3, "November 23, 2026" = Vasa ...). Every Short needs a
   real title: it shows on screen and is the only text viewers see.
6. **Posting volume is not the problem:** 32 uploads in 30 days, often 2-3 a day. More of the same won't break the plateau.
7. **Vasa ("November 23, 2026"):** only 205 views, yet the people who watched stayed (avg 173% = watched it ~1.7 times).
   The content held viewers; it never got the first test batch. It went up 24 h after the guardrail Short and with a date
   for a title. The data can't separate those causes.

## Next tests (one change at a time)
- Frame 1 + first spoken line show the claim (target: stay proxy over 65%).
- Length: 20-35 s versions vs 45-60 s.
- Real statement titles on every upload; no date titles.
- A share-worthy payoff ("send this to someone who...") fact at the end; track shares.
- Captions on vs off.

## Uploads (last 30 days)
| Published | Title | Length | Lifetime views | Views (30 d) | Stay | Avg % | Likes | Shares | Subs | Link |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-11-11 | How to Escape from Alcatraz! | 125s | 1178 | 1177 | 55% | 60% | 26 | 0 | 4 | [LeTgr0JWTO0](https://youtube.com/shorts/LeTgr0JWTO0) |
| 2026-11-12 | November 11, 2026 | 104s | 1203 | 1203 | 68% | 56% | 25 | 0 | 1 | [jMM4qQGGJqM](https://youtube.com/shorts/jMM4qQGGJqM) |
| 2026-11-12 | How Much $ Will GTA VI Make??? | 90s | 1217 | 1217 | 58% | 55% | 33 | 1 | 0 | [O0xa-eQMkbw](https://youtube.com/shorts/O0xa-eQMkbw) |
| 2026-11-13 | Beach Whale + Dynamite = ??? | 71s | 1289 | 1289 | 46% | 70% | 56 | 0 | 0 | [c7F884keEKU](https://youtube.com/shorts/c7F884keEKU) |
| 2026-11-13 | The Great Emu War! | 70s | 1117 | 1117 | 59% | 50% | 22 | 0 | 3 | [ZIYKn4_b6_o](https://youtube.com/shorts/ZIYKn4_b6_o) |
| 2026-11-14 | The Eiffel Tower has been scheduled for demolition for almost 100 years! | 60s | 1250 | 1250 | 50% | 44% | 32 | 0 | 2 | [dqV60NO8wkc](https://youtube.com/shorts/dqV60NO8wkc) |
| 2026-11-14 | Why Airplane Windows are Round | 67s | 1433 | 1433 | 58% | 54% | 27 | 0 | 2 | [bS8sjoTP7-k](https://youtube.com/shorts/bS8sjoTP7-k) |
| 2026-11-14 | Would you Survive a Western Standoff? | 46s | 1302 | 1302 | 46% | 60% | 23 | 0 | 1 | [65LMQBx6NCA](https://youtube.com/shorts/65LMQBx6NCA) |
| 2026-11-15 | Why are Barrels Shaped like that?? | 13s | 2873 | 2872 | 49% | 95% | 27 | 0 | 1 | [l2U7qqTSx9M](https://youtube.com/shorts/l2U7qqTSx9M) |
| 2026-11-16 | That annoying seatbelt lock is the same thing that saves you in a crash. | 32s | 1468 | 1468 | 53% | 67% | 25 | 0 | 1 | [7WAdnY-P2QQ](https://youtube.com/shorts/7WAdnY-P2QQ) |
| 2026-11-16 | November 16, 2026 | 31s | 808 | 808 | 27% | 105% | 9 | 0 | 0 | [pSvGn1-Vg10](https://youtube.com/shorts/pSvGn1-Vg10) |
| 2026-11-16 | Why are School Buses Yellow?? | 47s | 1438 | 1438 | 57% | 100% | 44 | 0 | 1 | [yq7bmVxyUuA](https://youtube.com/shorts/yq7bmVxyUuA) |
| 2026-11-17 | The line to buy GTA VI is 3,000 miles long! | 41s | 946 | 946 | 57% | 62% | 15 | 0 | 0 | [Kz8cHHHaIC4](https://youtube.com/shorts/Kz8cHHHaIC4) |
| 2026-11-18 | The 63yo Woman who survived Niagara Falls in a Barrel! | 36s | 1295 | 1295 | 49% | 69% | 28 | 0 | 2 | [bFAePlpvQXc](https://youtube.com/shorts/bFAePlpvQXc) |
| 2026-11-18 | This Toilet Sunk a Submarine! | 41s | 1232 | 1232 | 53% | 52% | 21 | 0 | 4 | [YeYActR33Qg](https://youtube.com/shorts/YeYActR33Qg) |
| 2026-11-19 | Stupid Phil Won't Leave! | 53s | 1798 | 1798 | 46% | 71% | 37 | 2 | 3 | [QFZeB2eklTM](https://youtube.com/shorts/QFZeB2eklTM) |
| 2026-11-23 | How a Guardrail Saves Lives! | 42s | 1389 | 1389 | 48% | 71% | 41 | 0 | 2 | [B5t5rKrBrg4](https://youtube.com/shorts/B5t5rKrBrg4) |
| 2026-11-24 | November 23, 2026 | 58s | 205 | 205 | 55% | 173% | 10 | 0 | 0 | [RWGpCRlq_iM](https://youtube.com/shorts/RWGpCRlq_iM) |
| 2026-11-25 | Why Are Tires Black? | 29s | 1379 | 1378 | 55% | 62% | 16 | 0 | 0 | [72y7KPJCCt8](https://youtube.com/shorts/72y7KPJCCt8) |
| 2026-11-25 | Why Coins Have Ridges | 58s | 1329 | 1328 | 28% | 53% | 19 | 0 | 1 | [wLDiZuD0z8E](https://youtube.com/shorts/wLDiZuD0z8E) |
| 2026-11-26 | How Matches Were Invented! | 58s | 1290 | 1289 | 54% | 139% | 43 | 0 | 2 | [S8ZNiEeloRM](https://youtube.com/shorts/S8ZNiEeloRM) |
| 2026-11-26 | How Traffic Lights Were Invented!? | 57s | 1067 | 1066 | 52% | 52% | 35 | 0 | 1 | [02qEQHFujEo](https://youtube.com/shorts/02qEQHFujEo) |
| 2026-11-28 | November 27, 2026 | 60s | 548 | 546 | 45% | 75% | 16 | 0 | 1 | [-oKY8pogWiA](https://youtube.com/shorts/-oKY8pogWiA) |
| 2026-11-29 | November 29, 2026 | 37s | 1125 | 1130 | 53% | 81% | 12 | 0 | 0 | [llXIRGcEW5Y](https://youtube.com/shorts/llXIRGcEW5Y) |
| 2026-11-29 | November 29, 2026 | 38s | 1174 | 1175 | 51% | 85% | 30 | 0 | 1 | [EvI4cMtn0ZU](https://youtube.com/shorts/EvI4cMtn0ZU) |
| 2026-11-30 | November 29, 2026 | 37s | 1062 | 1066 | 49% | 120% | 12 | 0 | 0 | [Y9G8Edp0JGY](https://youtube.com/shorts/Y9G8Edp0JGY) |
| 2026-11-30 | Can A Penny Off The Empire State Building Kill You? | 47s | 1243 | 1205 | 48% | 116% | 13 | 0 | 1 | [3NWpPfItxEM](https://youtube.com/shorts/3NWpPfItxEM) |
| 2026-12-01 | How to Survive a Falling Elevator!? | 48s | 827 | 794 | 41% | 73% | 13 | 0 | 0 | [sMOJGRkEdrw](https://youtube.com/shorts/sMOJGRkEdrw) |
| 2026-12-02 | Feed Your Cows Magnets! | 53s | 997 | - | lagging | 0% | 0 | 0 | 0 | [R-lu-9ECvGg](https://youtube.com/shorts/R-lu-9ECvGg) |
| 2026-12-02 | Why Pencils Have 6 Sides?! | 45s | 1337 | - | lagging | 0% | 0 | 0 | 0 | [AR5hOI_znx8](https://youtube.com/shorts/AR5hOI_znx8) |
| 2026-12-02 | Why Farmers Spray Water Before A Freeze | 48s | 1124 | - | lagging | 0% | 0 | 0 | 0 | [_bybO3NGnJk](https://youtube.com/shorts/_bybO3NGnJk) |
| 2026-12-03 | December 3, 2026 | 52s | 609 | - | lagging | 0% | 0 | 0 | 0 | [2Y1_JoHilYA](https://youtube.com/shorts/2Y1_JoHilYA) |
