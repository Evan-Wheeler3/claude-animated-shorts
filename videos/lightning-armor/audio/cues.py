# lightning-armor SFX cues (CC0, assets/sfx) keyed to the same words as src/Armor.tsx -> audio/sfx-cues.json
# (rain and far rumble are synthesised in audio/music.py)
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
s1, drop, s2, ground = ev('L02', -1), ev('L03', 7), ev('L06', 9), ev('L07', -1)
fuse, boom = ev('L08', 5), ev('L08', -1, True) + .35
FLIGHT = .85
C = [
  # frame 0: the strike is already happening -> a hard transient at sample 0, then the thunder
  dict(t=0.0, name='whip-crack', db=-6),
  dict(t=0.0, name='thunder', db=-4),
  dict(t=0.02, name='sparks-short', db=-12, pan=.15),
  dict(t=0.25, name='body-fall-cartoon', db=-18, pan=-.4, rate=1.1),        # soldiers already dropping
  dict(t=ev('L01', -1), name='metal-clink-ping', db=-16, rate=.9),          # "invincible": he taps the plate
  dict(t=ev('L02', 0) - .05, name='tape-rewind-short', db=-10, dur=.6, fade=.15),
  dict(t=ev('L02', 5), name='metallic-clink', db=-14, pan=.2),              # sword drawn on "charge"
  dict(t=s1 - .08, name='sparks-short', db=-16, rate=1.3),                 # static on the tip
  dict(t=s1, name='whip-crack', db=-5),
  dict(t=s1, name='thunder', db=-3),
  dict(t=s1 + .05, name='sparks-long', db=-12, pan=.1, dur=2.0, fade=.6),
  dict(t=ev('L04', 1), name='steam-hiss', db=-20, dur=1.2, fade=.5),         # he smokes
  dict(t=ev('L05', -1), name='sparks-short', db=-18, rate=.8),
  dict(t=s2 - .2, name='woosh', db=-14, rate=.6),                          # slow-motion replay
  dict(t=s2, name='thunder', db=-10, rate=.6),
  dict(t=ev('L06', -1), name='heartbeat-thump', db=-10),
  dict(t=ev('L06', -1) + .5, name='heartbeat-thump', db=-12),
  dict(t=ground - .9, name='freezing-whoosh', db=-15, rate=.8, dur=1.0, fade=.3),   # current runs down the shell
  dict(t=ground, name='impact-stone-heavy', db=-13, rate=.8),               # into the ground
  dict(t=fuse, name='steam-hiss', db=-24, rate=1.6, dur=1.3, fade=.2, pan=-.5),   # fuse fizz
  dict(t=boom - .22, name='impact-heavy-slam', db=-5, pan=-.4),             # cannon fires
  dict(t=boom, name='metal-clang-heavy', db=-4),                            # ball hits the breastplate
  dict(t=boom + .05, name='woosh', db=-10),
  dict(t=boom + FLIGHT, name='body-fall-cartoon', db=-8),                   # lands in the mud
  dict(t=boom + FLIGHT + .1, name='metal-clink-ping', db=-14, rate=.7),     # helmet rolls off
  dict(t=boom + FLIGHT + .45, name='metal-clink-ping', db=-18, rate=.75),
]
for i in range(9): C.append(dict(t=round(drop + .07 * i, 3), name='body-fall-cartoon', db=-15 - (i % 3), pan=round(-.6 + .15 * i, 2), rate=1.0 + .04 * (i % 4)))   # dominoes
for i in range(4): C.append(dict(t=round(s1 + .02 + .03 * i, 3), name='sparks-short', db=-20, pan=round(-.5 + .33 * i, 2), rate=1.5))   # soldiers zapped
far = [1.6, 4.8, 9.6, 13.2, 19.8, 24.5, 29.1]   # distant bolts (Armor.tsx); thunder arrives a beat later
for i, t in enumerate(far): C.append(dict(t=t + .6, name='thunder', db=-20 - 2 * (i % 2), rate=.75, pan=round(.6 * (-1) ** i, 2)))
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
