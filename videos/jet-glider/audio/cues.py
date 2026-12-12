# jet-glider SFX cues (CC0 assets/sfx) keyed to the same words as src/Jet.tsx -> sfx-cues.json
#   python3 cues.py ../voice sfx-cues.json
# Owner rules: layered impact SFX; a silent beat before the big action (the nose wheel snap).
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
def ev(line, i, end=False):
    ws = L(line); w = ws[max(0, min(len(ws) - 1, len(ws) + i if i < 0 else i))]; return w['end' if end else 'start']
END = W[-1]['end'] + 1.6
# the same times as Jet.tsx T
because, l2, mech, poking, math, plenty1, pilots, plenty2 = ev('L01', 10), ev('L02', 0), ev('L02', 8), ev('L02', 14), ev('L02', 21), ev('L02', 25), ev('L02', 28), ev('L02', 33)
l3, ding, quiet, right = ev('L03', 0), ev('L03', 7), ev('L03', 13), ev('L03', 16)
l4, capt4, black = ev('L04', 0), ev('L04', 6), ev('L04', 16)
l5, bad, tons = ev('L05', 0), ev('L05', 8), ev('L05', 15)
l6, land = ev('L06', 0), ev('L06', 11)
l7, racetrack, today, raceday = ev('L07', 0), ev('L07', 11), ev('L07', 15), ev('L07', 18)
l8, eating, comes, silently, sideways = ev('L08', 0), ev('L08', 9), ev('L08', 13), ev('L08', 19), ev('L08', 20)
l9, drops, brick = ev('L09', 0), ev('L09', 11), ev('L09', 14)
l10, snaps, drags, and10, stops = ev('L10', 0), ev('L10', 3), ev('L10', 6), ev('L10', 15), ev('L10', 18)
l11, hose = ev('L11', 0), ev('L11', 11)
l12, he12, pounds, kilos, half, thought = ev('L12', 0), ev('L12', 6), ev('L12', 11), ev('L12', 16), ev('L12', 21), ev('L12', 25)
l13, and13 = ev('L13', 0), ev('L13', 2)
SNAP, STOP = snaps + .05, stops + .2; MAIN_TD = SNAP - 1.1; ENG_L, ENG_R = quiet - .3, right + .05
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1, start=0):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate, start=start)); t += seg - xf
# L01 frame 0: the cockpit hum + the chime LOUD, an engine spooling down under the captain's face
bed(0, because - .05, 'cabin-drone', -22, 6, .4)
C += [dict(t=0, name='airplane-ding', db=-12), dict(t=.05, name='turbine-spooldown', db=-15), dict(t=.6, name='airplane-ding', db=-17)]
# "Because of a stick": a hard cut to the ramp (a whoosh), ramp ambience; the stick rattling up into the wing
C += [dict(t=because - .08, name='woosh-quick', db=-16, rate=.9), dict(t=ev('L01', 13), name='metal-click-quick', db=-16)]
bed(because, l3 - .1, 'machine-whir', -36, 6, .5, rate=.5)
C += [dict(t=l2 - .05, name='woosh-quick', db=-20), dict(t=mech - .05, name='woosh', db=-22),
      dict(t=poking, name='ratchet-click', db=-20, rate=1.2), dict(t=poking + .4, name='metal-clink-ping', db=-22, rate=.8),
      dict(t=math, name='pencil-drop', db=-24, rate=1.4), dict(t=plenty1 + .1, name='sparkle-wink', db=-18), dict(t=plenty2 + .1, name='sparkle-wink', db=-18, rate=1.1)]
# L03 cruise: the jet passing + the cabin drone; DING; the left engine spools down (the contrail cuts), then the right
C += [dict(t=l3 - .1, name='jet-passby', db=-17, dur=3.2, fade=.6)]
bed(l3 + 2.5, ENG_R, 'cabin-drone', -26, 6, .4)
C += [dict(t=ding - .02, name='airplane-ding', db=-10), dict(t=ding + .05, name='smoke-alarm-beep', db=-30, rate=.8),
      dict(t=ENG_L, name='turbine-spooldown', db=-12), dict(t=ENG_R, name='turbine-spooldown', db=-12, rate=.9)]
bed(ENG_R + 1.5, l7, 'wind-gust', -28, 6, .8)    # just wind over the airframe once both engines are dead
# L04: a heartbeat under the looks; then the screens go black: power-down + a sub drop, then SILENCE
C += [dict(t=l4, name='heartbeat-thump', db=-20), dict(t=capt4, name='heartbeat-thump', db=-18),
      dict(t=black - .25, name='power-down', db=-12, rate=1.6), dict(t=black, name='sub-boom-drop', db=-10), dict(t=black, name='metal-box-close', db=-16, rate=.7)]
# L05: the sailplane (birds, a bright breeze), then back to the silent jet + "100 TONS" (a heavy clang)
C += [dict(t=l5 - .05, name='woosh', db=-18, rate=1.1), dict(t=l5, name='birds-morning', db=-26, dur=bad - l5, fade=.3),
      dict(t=bad - .05, name='woosh-reverse', db=-20), dict(t=tons - .05, name='metal-clang-heavy', db=-13, rate=.7)]
# L06: the co-pilot; the approach (a long wind)
C += [dict(t=land - .1, name='woosh', db=-18, rate=.7)]
# L07: the old base (a gust), the drag cars LAUNCH, the crowd on race day
C += [dict(t=l7 - .05, name='wind-cold', db=-24, dur=racetrack - l7 + .3, fade=.4),
      dict(t=racetrack - .4, name='race-car-launch', db=-12), dict(t=racetrack, name='tire-skid', db=-20, rate=.8),
      dict(t=today - .1, name='crowd-cheer-big', db=-20, dur=3, fade=.6)]
bed(today, MAIN_TD - 1.0, 'stadium-ambience', -30, 6, .6)
# L08: the hot dog (a chew); the jet coming SILENTLY (only a wind, no engines); "Sideways" (a whoosh)
C += [dict(t=eating + .1, name='chewing-crunchy', db=-20, dur=1.4, fade=.3), dict(t=comes, name='wind-gust', db=-22, rate=.8),
      dict(t=sideways - .1, name='woosh-reverse', db=-14, rate=.8)]
# L09: the drop ("like a brick": a falling whistle + a heavy thud), then the SILENT beat (nothing) before the snap
C += [dict(t=drops, name='downlifter', db=-16), dict(t=brick + .3, name='impact-stone-heavy', db=-18, rate=.9)]
# L10: main gear touch (skid), THE SNAP (layered impact), the scrape + sparks, the stop
C += [dict(t=MAIN_TD, name='tire-skid', db=-10), dict(t=MAIN_TD + .05, name='impact-heavy-slam', db=-18, rate=.7),
      dict(t=SNAP - .3, name='woosh-reverse', db=-12, align='peak'),
      dict(t=SNAP, name='sub-boom-drop', db=-7), dict(t=SNAP, name='metal-crash-large', db=-8, rate=.85), dict(t=SNAP, name='wood-crack-burst', db=-12, rate=.7),
      dict(t=SNAP + .02, name='impact-heavy-slam', db=-10, rate=.8), dict(t=SNAP + .1, name='crowd-scream', db=-20, dur=2.2, fade=.5),
      dict(t=SNAP + .15, name='metal-scrape-long', db=-11, dur=STOP - SNAP, fade=.4), dict(t=SNAP + .2, name='sparks-long', db=-14, dur=STOP - SNAP, fade=.4),
      dict(t=drags, name='metal-scrape', db=-14, rate=.7),
      dict(t=STOP - .1, name='metal-hollow-impact-squeak', db=-14, rate=.8), dict(t=STOP, name='impact-heavy-slam', db=-16, rate=1.1),
      dict(t=STOP + .4, name='crowd-gasp-quick', db=-16)]
# L11: the racers run + the extinguishers
C += [dict(t=l11 - .05, name='shoe-squeak', db=-20, rate=1.2), dict(t=hose - .05, name='extinguisher-blast', db=-11), dict(t=hose + .8, name='extinguisher-blast', db=-15, rate=.9),
      dict(t=hose + .2, name='steam-hiss', db=-20, dur=1.6, fade=.4)]
# L12: back to the mechanic (a whoosh), the cut-away (hum), POUNDS / KILOGRAMS (clinks), HALF (the fuel draining), sheepish
C += [dict(t=l12 - .08, name='woosh', db=-18, rate=.9), dict(t=he12 - .1, name='woosh-reverse', db=-18, rate=.8),
      dict(t=pounds, name='metal-clink-ping', db=-16), dict(t=kilos, name='metal-clang-light', db=-14),
      dict(t=half - .2, name='water-trickle', db=-16, dur=1.4, fade=.3), dict(t=half, name='downlifter', db=-18, rate=1.2), dict(t=thought, name='gulp-hard', db=-16)]
# L13: the crowd cheers; the jet flies off (a jet passing)
C += [dict(t=l13, name='crowd-cheer-mass', db=-18, dur=2.4, fade=.6), dict(t=and13 - .1, name='jet-passby', db=-16, dur=END - and13 + .1, fade=1.0)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
