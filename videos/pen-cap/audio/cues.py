# pen-cap SFX cues (CC0, assets/sfx) keyed to the same words as src/Pen.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
steal, chew, slip, swallow = ev('L02', 3), ev('L02', 8), ev('L02', 15), ev('L02', 19)
plug, l4, air = ev('L03', 7), ev('L04', 0) - .05, ev('L04', 5)
l5, help_, out = ev('L05', 0), ev('L05', 7), ev('L05', -1)
FLY = .6
C = [
  # frame 0: chewing from sample 0 (the cold open)
  dict(t=0.0, name='chewing-crunchy', db=-12, dur=1.6, fade=.3),
  dict(t=ev('L02', 0) - .05, name='tape-rewind-short', db=-10, dur=.6, fade=.15),
  dict(t=steal, name='woosh-quick', db=-12, pan=.3),                       # snatch
  dict(t=chew, name='chewing-crunchy', db=-13, dur=1.4, fade=.3),
  dict(t=slip, name='metal-click-quick', db=-12, rate=1.4),                # the cap pops off
  dict(t=swallow, name='gulp-hard', db=-6),
  dict(t=plug, name='wood-crack-burst', db=-22, rate=1.8, dur=.25, fade=.1),   # cork thunk
  dict(t=plug + .3, name='heartbeat-thump', db=-10),
  dict(t=plug + 1.2, name='heartbeat-thump', db=-11, rate=.92),
  dict(t=plug + 2.2, name='heartbeat-thump', db=-12, rate=.85),
  dict(t=l4, name='tape-rewind-short', db=-10, dur=.5, fade=.15),
  dict(t=air, name='wind-gust', db=-18, rate=1.6, dur=1.6, fade=.4),        # air whistling through the hole
  dict(t=l5, name='shoe-squeak', db=-16, pan=.5),
  dict(t=l5 + .35, name='shoe-squeak', db=-17, pan=.4, rate=1.1),
  dict(t=out - .05, name='crowd-gasp-quick', db=-16, rate=1.2, dur=.4, fade=.1),
  dict(t=out, name='metal-click-quick', db=-8, rate=.8),                    # POP
  dict(t=out + .02, name='woosh-quick', db=-12, pan=-.2),
  dict(t=out + FLY, name='liquid-plop', db=-6),                             # into your coffee
  dict(t=ev('L06', -1) + .2, name='chewing-crunchy', db=-13, dur=1.6, fade=.4),
]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
