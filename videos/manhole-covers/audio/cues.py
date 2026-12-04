# manhole-covers SFX cues (CC0, assets/sfx) keyed to the same words as src/Manhole.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
wi = lambda line, i: [x for x in W if x['line'] == line][i]['start']
G = 9.8
drop = wi('L03', 3); bonk = drop + (2 * .84 / G) ** .5; floor = bonk + .22 + (2 * 1.72 / G) ** .5
shoves, every, wont = wi('L08', 5), wi('L08', 8), wi('L08', 12)
C = [
  dict(t=wi('L02', 3) + .1, name='metal-hollow-impact-squeak', db=-16, pan=-.1),          # lid prised up
  dict(t=wi('L02', 9) + .2, name='metal-click-quick', db=-14),                             # tipped onto its edge
  dict(t=wi('L03', 1), name='sandpaper', db=-15, start=.2, dur=.5, fade=.15, rate=.8),     # it slips round onto the diagonal
  dict(t=drop, name='woosh-quick', db=-18, rate=.9),
  dict(t=bonk, name='metal-clang-heavy', db=-6),                                           # BONK on the hard hat
  dict(t=bonk + .08, name='sparkle-wink', db=-16, pan=.2),                                 # stars
  dict(t=floor, name='metal-crash-large', db=-13, dur=.9, fade=.3),                        # lands at the bottom
  dict(t=wi('L07', 0) - .12, name='woosh', db=-14),                                        # whip to the round one
  dict(t=wi('L07', 1) + .3, name='metal-click-quick', db=-15),
]
t = shoves
while t < every: C.append(dict(t=round(t, 3), name='metal-clink-ping', db=-15, rate=.75)); t += .32       # shoves: stopped by the rim
for k in range(4): C.append(dict(t=round(every + .25 + k * .3, 3), name='metal-clang-light', db=-19, rate=.8 + .05 * k))
for d in (wi('L10', 4), wi('L10', 9)): C.append(dict(t=round(d + .335, 3), name='metal-clang-light', db=-10, rate=.7))   # seats with a clunk
C.append(dict(t=round(wi('L11', 7) + .35, 3), name='wood-roll', db=-17, rate=.75, fade=.6))                             # rolling away
json.dump(C, open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
