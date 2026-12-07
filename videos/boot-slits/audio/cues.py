# boot-slits SFX cues (CC0, assets/sfx) keyed to the same words as src/Boot.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
END = W[-1]['end'] + 1.8
soles = ev('L02', 8, True); crew = ev('L02', 10); slid = ev('L03', 14); ship = ev('L03', 5); rail4 = ev('L04', 11); over = ev('L04', 9)
storm = ev('L05', 2); grabbed = ev('L05', 11); walked = ev('L06', 2); it6 = ev('L06', 5, True)
nt = ev('L07', 4); slid7 = ev('L07', 6); rail7 = ev('L07', 9); caught = ev('L07', 13)
every = ev('L08', 3); lands = ev('L08', 6); opn = ev('L08', 10); floats = ev('L09', 3); puck = ev('L09', 12)
squee = ev('L09', 20); wipes = ev('L09', 22); grips = ev('L09', 29); l10 = ev('L10', 0); tires10 = ev('L10', 8); l11 = ev('L11', 0)
STRIKES = [storm - .05, grabbed - .2, slid7 + .15]
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate)); t += seg - xf
bp_in, bp_out = every - .25, l11 - .1
# rain + sea + hull creaks under the deck scenes; heavier in the storm; the street has its own rain
bed(0, storm, 'rain-heavy', -22, 9.0); bed(storm, bp_in + .4, 'rain-heavy', -15, 9.0)
bed(0, bp_in + .4, 'waves-against-hull', -21, 10.0); bed(storm - .2, bp_in + .4, 'waves-against-hull', -14, 10.0, rate=.85)
bed(0, bp_in + .2, 'ship-hull-creak', -24, 9.0)
bed(storm, bp_in, 'wind-gust', -17, 6.0, .8)
# L01-L02: the knife: a slice per slit (from Boot.tsx cutAt: 9 slits from -.25 s to soles + .05)
span = soles + .3; dur = span / 9
for i in range(9):
    t = -.25 + i * dur
    if t >= 0: C.append(dict(t=t, name='knife-slice-paper', db=-11, dur=min(.55, dur * .8), fade=.08, rate=.75))
    else: C.append(dict(t=0, name='knife-slice-paper', db=-11, dur=.3, fade=.08, rate=.75, start=-t))
C += [dict(t=crew - .15, name='men-laughing', db=-12, dur=3.2, fade=.6)]
# L03: crane up over the boat; the deckhand slips
C += [dict(t=ship - .4, name='woosh', db=-18),
      dict(t=slid - .08, name='shoe-squeak', db=-12),
      dict(t=slid + .25, name='body-fall-bench', db=-12)]
# L04: over the rail: a big wave slaps the hull
C += [dict(t=over - .3, name='woosh', db=-17, rate=.8), dict(t=rail4 - .1, name='water-spray-long', db=-14, dur=1.6, fade=.6)]
# L05-L07: the storm: thunder on each strike, the deck groans, ropes, the slide, the catch
C += [dict(t=s, name='thunder', db=-8 if i == 0 else -12, dur=5.0, fade=1.5) for i, s in enumerate(STRIKES)]
C += [dict(t=storm + .9, name='wood-creak-short', db=-13, rate=.7), dict(t=grabbed, name='wood-creak-short', db=-14, rate=.8, pan=.3)]
step = .62
t = walked - .2
while t < it6: C.append(dict(t=t, name='shoe-squeak', db=-22, dur=.18, fade=.05, rate=.7)); t += step
C += [dict(t=slid7 - .05, name='shoe-squeak', db=-10, rate=.85), dict(t=slid7 + .1, name='body-fall-bench', db=-11),
      dict(t=slid7 + .2, name='wood-roll', db=-16, dur=1.0, fade=.3),
      dict(t=caught - .05, name='whip-crack', db=-20, rate=.6), dict(t=caught, name='impact-heavy-slam', db=-18, rate=1.3)]
# the blueprint: woosh in, the landing, slits open, the slide, the squeegee, grip, the tire
C += [dict(t=bp_in, name='woosh', db=-15),
      dict(t=lands - .05, name='impact-heavy-slam', db=-20, rate=1.6),
      dict(t=opn - .05, name='sparkle-wink', db=-20),
      dict(t=floats, name='woosh-quick', db=-18, rate=.8),
      dict(t=puck, name='woosh-quick', db=-18, rate=1.1),
      dict(t=squee - .1, name='squeegee-sweep', db=-13),
      dict(t=wipes, name='squeegee-sweep', db=-12, rate=.9),
      dict(t=grips - .05, name='metal-click-quick', db=-15),
      dict(t=l10 + .1, name='woosh', db=-16, rate=.9),
      dict(t=tires10 - .1, name='sparkle-wink', db=-19)]
# L11: the street in the rain, a car hisses past
bed(bp_out, END, 'rain-heavy', -19, 9.0)
C += [dict(t=bp_out, name='woosh', db=-17, rate=1.1), dict(t=l11 + .6, name='car-passing-wet', db=-17)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
