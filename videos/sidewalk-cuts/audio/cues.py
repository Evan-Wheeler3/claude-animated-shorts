# sidewalk-cuts SFX cues (CC0 assets/sfx) keyed to the same words as src/Sidewalk.tsx -> sfx-cues.json
#   python3 cues.py ../voice sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
def ev(line, i, end=False):
    ws = L(line); w = ws[max(0, min(len(ws) - 1, len(ws) + i if i < 0 else i))]; return w['end' if end else 'start']
END = W[-1]['end'] + 1.6
# the same times as Sidewalk.tsx T
l2, laughed, smooth2, wasnt = ev('L02', 0), ev('L02', 2), ev('L02', 7), ev('L02', 11)
l3, shrinks, tears = ev('L03', 0), ev('L03', 2), ev('L03', 11)
l4, split, middle = ev('L04', 0), ev('L04', 4), ev('L04', 8)
l5, frost, water, froze, shoved = ev('L05', 0), ev('L05', 3), ev('L05', 4), ev('L05', 8), ev('L05', 10)
l6, toe, flying, l6e = ev('L06', 0), ev('L06', 9), ev('L06', 12), ev('L06', -1, True)
l7, caught7 = ev('L07', 0), ev('L07', 2)
l8, thinnest, towel, so8, only = ev('L08', 0), ev('L08', 9), ev('L08', 18), ev('L08', 19), ev('L08', 24)
l9, those, someone = ev('L09', 0), ev('L09', 6), ev('L09', 11)
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1, start=0):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate, start=start)); t += seg - xf
# morning street under everything (birds); a little colder + windy once the frost comes
bed(0, l5, 'birds-morning', -30, 8.0, .6)
bed(l5, END, 'wind-cold', -30, 8.0, .8)
bed(l6, END, 'birds-morning', -36, 8.0, .6, start=3)
# L01-L03: the saw. Frame 0 is LOUD (the hook: the blade already biting), then it sits under the voice; dies at L04.
C += [dict(t=0, name='machine-whir', db=-13, dur=1.6, fade=.3, rate=.75), dict(t=0, name='drill-electric', db=-16, dur=1.6, fade=.3, rate=.6),
      dict(t=0, name='sparks-long', db=-17, dur=1.6, fade=.3, rate=.9)]
bed(1.3, l4 - .2, 'machine-whir', -26, 6.0, .5, rate=.75)
bed(1.3, l2, 'sparks-short', -28, 1.2, .3)
C += [dict(t=l4 - .45, name='woosh-reverse', db=-28, rate=1.3)]   # the saw winds down into the time cut
# L02: the laugh; the sip; the glint on "smooth as glass"; the cut across the lot line
C += [dict(t=l2 - .08, name='woosh-quick', db=-18, rate=.9), dict(t=laughed, name='men-laughing', db=-17, dur=1.6, fade=.5),
      dict(t=smooth2 + .2, name='sparkle-wink', db=-18), dict(t=wasnt - .06, name='woosh', db=-22, rate=1.1)]
# L03: the strain: a low creak building, then the strain line flashes on "tears"
C += [dict(t=shrinks, name='ice-crackle-pressure', db=-24, dur=tears - shrinks + .4, fade=.6),
      dict(t=tears, name='wood-creak-short', db=-16, rate=.7), dict(t=tears + .05, name='heartbeat-thump', db=-16)]
# L04: "3 weeks later" (a page-turn whoosh + a sip), then a silent beat, then THE SPLIT: layered impact
C += [dict(t=l4 - .05, name='woosh', db=-18, rate=.8), dict(t=l4 + .5, name='sip-coffee', db=-20),
      dict(t=split - .3, name='woosh-reverse', db=-12, align='peak'),
      dict(t=split, name='sub-boom-drop', db=-7), dict(t=split, name='wood-crack-burst', db=-8, rate=.8), dict(t=split, name='impact-stone-heavy', db=-9),
      dict(t=split + .02, name='ice-crack', db=-10, rate=.7), dict(t=split + .08, name='nails-drop-many', db=-24, rate=1.4),   # the chips
      dict(t=middle + .1, name='crowd-gasp-quick', db=-16, rate=1.1)]
# L05: the frost sweeps in; water trickles; it freezes (crackle); the heave (stone grinding up)
C += [dict(t=l5 - .05, name='freezing-whoosh', db=-14), dict(t=frost, name='frost-crackle', db=-18, dur=1.6, fade=.5),
      dict(t=water, name='water-trickle', db=-20, dur=froze - water + .1, fade=.25),
      dict(t=froze, name='ice-crack', db=-14, rate=1.2), dict(t=froze + .05, name='frost-crackle', db=-18, dur=1.0, fade=.4),
      dict(t=shoved - .05, name='ice-chunk-crunch', db=-11, rate=.8), dict(t=shoved, name='impact-stone-heavy', db=-15, rate=.7)]
# L06: the door, footsteps on frost, the toe catch (impact), the silent hang, oranges everywhere
C += [dict(t=l6, name='door-slam', db=-22, rate=1.1), dict(t=toe, name='shoe-squeak', db=-14),
      dict(t=toe + .02, name='impact-heavy-slam', db=-11, rate=1.3), dict(t=toe + .02, name='whip-crack', db=-18, rate=1.1),
      dict(t=flying - .05, name='woosh', db=-11, rate=.8), dict(t=flying + .3, name='fruit-squelch', db=-20, rate=1.2),
      dict(t=flying + .5, name='wood-roll', db=-24, dur=1.2, fade=.4, rate=1.4)]
# L07: THE CATCH: a beat of silence, then a glove-catch slap + body thump; a relieved exhale (sparkle)
C += [dict(t=caught7 - .02, name='glove-catch', db=-8), dict(t=caught7, name='body-fall-cartoon', db=-14, rate=1.2),
      dict(t=caught7 + .02, name='impact-heavy-slam', db=-16, rate=1.4), dict(t=caught7 + .5, name='sparkle-burst', db=-22)]
# L08: the X-ray: a whoosh in, a hum; THINNEST ping; the towel rip; the crack (small) under the line
C += [dict(t=l8 - .1, name='woosh-reverse', db=-16, rate=.8), dict(t=l8, name='tape-rewind-short', db=-26, rate=.7),
      dict(t=thinnest, name='metal-clink-ping', db=-17), dict(t=towel, name='orange-peel-rip', db=-18, rate=1.2),
      dict(t=so8 + .2, name='ice-crack', db=-14, rate=.9), dict(t=only, name='wood-creak-short', db=-20, rate=1.2)]
# L09: back outside; a soft sparkle on the line
C += [dict(t=l9 - .08, name='woosh', db=-20, rate=.9), dict(t=those, name='sparkle-wink', db=-20, rate=.8)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
