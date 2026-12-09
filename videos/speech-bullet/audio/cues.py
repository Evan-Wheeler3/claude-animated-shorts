# speech-bullet SFX cues (CC0 assets/sfx + one original tone) keyed to the same words as src/Speech.tsx -> sfx-cues.json
#   python3 cues.py ../voice audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
END = W[-1]['end'] + 1.8
# the same times as Speech.tsx T / derived constants
man = ev('L01', 1); crowd = ev('L01', 6, True); shot = ev('L01', 8)
l2 = ev('L02', 0); wasnt = ev('L02', 3); so2 = ev('L02', 7)
l3 = ev('L03', 0); pulled = ev('L03', 6); speech = ev('L03', 9)
l4 = ev('L04', 0); folded = ev('L04', 2); bullet4 = ev('L04', 5); punched = ev('L04', 8); caseW = ev('L04', 17)
l5 = ev('L05', 0); he5 = ev('L05', 8); l5e = ev('L05', -1, True)
l6 = ev('L06', 0); that6 = ev('L06', 7); shot6 = ev('L06', 12); but6 = ev('L06', 13); moose = ev('L06', 23)
l7 = ev('L07', 0); and7 = ev('L07', 5); bullet7 = ev('L07', 7)
BANG = shot; FZ0 = min(crowd + .06, BANG - .25); BT0 = BANG + 14 / 30; BT1 = max(BT0 + 1.3, l2 - .45); HIT = BT1
PA0 = l2 - .05; TP0 = punched - .1; TC = max(caseW, TP0 + 1.3); TSTOP = TC + .75; PAN0 = l5e + .1
FLASH = [.15, .55, 1.0, 1.35, 1.75, 2.3]
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1, start=0):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate, start=start)); t += seg - xf
# L01: a night street crowd (murmur + cheers), flash powder pops; everything cuts dead at the freeze (the silent beat)
bed(0, FZ0, 'stadium-ambience', -22, 8.0, .3, rate=.92, start=4)
C += [dict(t=0, name='crowd-cheer-mass', db=-24, dur=FZ0, fade=.4, rate=.95)]
for f in FLASH:
    if f < FZ0 - .1: C.append(dict(t=f, name='camera-flash-old', db=-17, rate=1.0))
C += [dict(t=man - .05, name='woosh-quick', db=-20, rate=.8), dict(t=crowd - .32, name='metal-click-quick', db=-14, rate=.8),   # the hammer cocks
      dict(t=crowd - .3, name='heartbeat-thump', db=-14)]
# THE SHOT: a reversed whoosh sucks into it, then the layered bang: sub boom + a whip crack + a heavy slam + a wood
# crack burst + the echo off the buildings (thunder); then the ear ring under the slow-motion bullet time
C += [dict(t=BANG, name='woosh-reverse', db=-12, align='peak'),
      dict(t=BANG, name='sub-boom-drop', db=-5), dict(t=BANG, name='whip-crack', db=-6, rate=.7), dict(t=BANG, name='impact-heavy-slam', db=-8, rate=1.2),
      dict(t=BANG, name='wood-crack-burst', db=-10, rate=1.4), dict(t=BANG + .05, name='thunder', db=-14, dur=2.0, fade=1.0, rate=1.3),
      dict(t=BANG + .1, name='tinnitus-ring', db=-22),
      dict(t=BT0, name='freezing-whoosh', db=-15, rate=.45), dict(t=BT0 + .1, name='woosh-reverse', db=-20, rate=.35),
      dict(t=HIT - .05, name='woosh-quick', db=-14, rate=.7), dict(t=HIT, name='impact-heavy-slam', db=-10, rate=.8), dict(t=HIT, name='knife-slice-paper', db=-12, rate=.6),
      dict(t=HIT + .35, name='crowd-gasp-quick', db=-13), dict(t=HIT + .5, name='crowd-yells-baseball', db=-22, dur=2.8, fade=1.0, start=1, rate=.9)]
# L02: the manga page: heartbeats (DOKUN); the scuffle; the X-ray hum
C += [dict(t=PA0 + .1, name='heartbeat-thump', db=-9), dict(t=PA0 + .75, name='heartbeat-thump', db=-10),
      dict(t=PA0 + .5, name='body-fall-bench', db=-16), dict(t=so2 - .05, name='freezing-whoosh', db=-22, rate=1.4), dict(t=so2, name='sparkle-wink', db=-20, rate=.7)]
# L03: the hand into the coat; the paper slides out; the reveal (a whoosh + shimmer)
C += [dict(t=l3 + .1, name='woosh-quick', db=-22, rate=.8), dict(t=pulled, name='knife-slice-paper', db=-16, rate=.5),
      dict(t=speech - .05, name='woosh', db=-12, rate=.8), dict(t=speech, name='sparkle-burst', db=-16, rate=.8)]
# L04: the pages fan (paper); the X-ray: the bullet tearing through page after page, punching the case, stopping
C += [dict(t=folded, name='knife-slice-paper', db=-18, rate=.8), dict(t=bullet4 - .05, name='woosh-reverse', db=-18, rate=.6)]
n = 12
for k in range(n):
    tk = TP0 + (TC - TP0) * (1 - (1 - (k + .5) / n) ** (1 / 1.6))
    C.append(dict(t=tk, name='knife-slice-paper', db=-19 - k * .3, rate=1.6 - .06 * k))
C += [dict(t=TC, name='metal-clang-light', db=-10, rate=.8), dict(t=TC, name='impact-stone-heavy', db=-16, rate=1.3), dict(t=TC + .02, name='metal-hollow-impact-squeak', db=-18, rate=1.2),
      dict(t=TSTOP - .1, name='heartbeat-thump', db=-14)]
# L05: back on the street; the walk (a coat-flap whoosh); then the SILENT PAGE: a heartbeat, a door creak, the house murmur
bed(l5 - .05, PAN0, 'stadium-ambience', -30, 8.0, .4, rate=.92, start=10)
C += [dict(t=l5 - .05, name='woosh', db=-19, rate=.8), dict(t=he5 - .05, name='wind-gust', db=-20, dur=1.8, fade=.5, rate=1.1),
      dict(t=PAN0 + .02, name='door-slam', db=-22, rate=.8), dict(t=PAN0 + .35, name='heartbeat-thump', db=-15), dict(t=PAN0 + .62, name='crowd-aah', db=-28, dur=1.0, fade=.4, rate=.8)]
# L06: the hall: a murmur; a gasp at "shot"; the moose: impact layers then the ROAR (cheers + yells)
bed(l6 - .05, moose, 'stadium-ambience', -32, 8.0, .4, rate=.85, start=20)
C += [dict(t=l6 - .06, name='woosh', db=-18, rate=.7), dict(t=shot6 + .2, name='crowd-gasp-quick', db=-15),
      dict(t=but6 - .05, name='woosh-reverse', db=-22, rate=.7),
      dict(t=moose, name='sub-boom-drop', db=-9), dict(t=moose, name='impact-heavy-slam', db=-10, rate=.9), dict(t=moose + .02, name='whip-crack', db=-16, rate=.9),
      dict(t=moose + .45, name='crowd-cheer-big', db=-10, dur=4.5, fade=1.5), dict(t=moose + .5, name='crowd-yells-baseball', db=-16, dur=4.0, fade=1.5, start=2)]
# L07: the time-lapse (a clock ticking fast), then quiet; a low heartbeat on "the bullet"; the end
C += [dict(t=l7 - .05, name='woosh', db=-20, rate=.8), dict(t=l7, name='stopwatch-ticking', db=-18, dur=and7 - l7, fade=.3, rate=2.0),
      dict(t=and7 - .05, name='woosh-reverse', db=-24, rate=.8), dict(t=bullet7, name='heartbeat-thump', db=-14), dict(t=bullet7 + .7, name='heartbeat-thump', db=-16)]
bed(l7, END, 'stadium-ambience', -34, 8.0, .6, rate=.85, start=30)
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
