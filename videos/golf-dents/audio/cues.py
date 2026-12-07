# golf-dents SFX cues (CC0, assets/sfx) keyed to the same words as src/Golf.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
END = W[-1]['end'] + 1.8
because = ev('L01', 11); lake1 = ev('L01', 20); l2 = ev('L02', 0); champ2 = ev('L02', 16); money = ev('L02', 27); l3 = ev('L03', 0); you = ev('L03', 5)
l4 = ev('L04', 0); first = ev('L04', 12); drops4 = ev('L04', 19); l5 = ev('L05', 0); by5 = ev('L05', 1); other5 = ev('L05', 4); short5 = ev('L05', 7)
l6 = ev('L06', 0); swings = ev('L06', 8); lands = ev('L07', 10); drops7 = ev('L07', 16); aHole = ev('L07', 20)
l8 = ev('L08', 0); here = ev('L08', 6); para = ev('L08', 26); l9 = ev('L09', 0); a9 = ev('L09', 19); l10 = ev('L10', 0); today = ev('L10', 9); three10 = ev('L10', 15); every10 = ev('L10', 21); hammer = ev('L10', 28)
# the same derived times as Golf.tsx
HAM0, HZ = .1, 4; NH = max(1, int((because - .15 - HAM0) * HZ) + 1)
IC = first + .04; TCS = max(IC + 2.2, drops4 + .45); IH = swings + .1; FRZ = .45
TL = max(IH + FRZ + 1.6, lands + .05); TD = max(TL + 1.4, drops7 + .25); TIN = TD + .3
OTHERS = [by5 + .15, other5 + .1, short5 + .25]
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate)); t += seg - xf
# dusk: a calm lake; morning: wind howling off the water, birds; the slow-motion world is quiet air
bed(0, l4, 'water-trickle', -30, 8.0)
bed(l4 - .05, here, 'wind-gust', -17, 6.0, .8); bed(l4 - .05, here, 'wind-cold', -22, 8.0); bed(l4 - .05, l6, 'birds-morning', -27, 9.0)
bed(here, a9, 'wind-cold', -28, 8.0, rate=.6)
bed(l10, END, 'birds-morning', -27, 9.0); bed(l10, END, 'wind-cold', -26, 8.0)
# L01: a hammer blow on the ball, 4 a second (Golf.tsx hammerAngle)
for i in range(NH):
    C.append(dict(t=HAM0 + i / HZ, name='metal-clink-ping', db=-12 if i else -8, dur=.22, fade=.05, rate=1.25 + .05 * (i % 3)))
C += [dict(t=HAM0, name='impact-heavy-slam', db=-14, rate=1.6)]
C += [dict(t=because - .1, name='woosh', db=-16, rate=.8)]
# L02: the skim (fast woosh), the champion, the cash
C += [dict(t=l2 - .05, name='woosh', db=-14, rate=.7), dict(t=champ2 - .05, name='woosh-quick', db=-20),
      dict(t=money - .05, name='woosh-quick', db=-14, rate=1.2), dict(t=money + .22, name='cash-register', db=-10), dict(t=money + .26, name='impact-heavy-slam', db=-17, rate=1.4)]
# L03: he laughs
C += [dict(t=l3 + .05, name='men-laughing', db=-15, dur=2.4, fade=.5, rate=1.05)]
# L04: the champion's drive: whoosh + crack; the ball whistles away; the splash in slow motion; a gasp
C += [dict(t=IC - .2, name='woosh-quick', db=-16, rate=1.2), dict(t=IC, name='whip-crack', db=-11, rate=1.1), dict(t=IC, name='impact-stone-heavy', db=-17, rate=1.8),
      dict(t=IC + .1, name='woosh', db=-19, rate=1.4), dict(t=TCS - .05, name='water-spray-long', db=-11, dur=2.2, fade=.6, rate=.8),
      dict(t=TCS, name='liquid-plop', db=-9, rate=.55), dict(t=TCS + .35, name='crowd-gasp-quick', db=-14)]
# L05: three splashes short
for k, t in enumerate(OTHERS):
    C += [dict(t=t - .02, name='liquid-plop', db=-13 - k, rate=.7 + .08 * k), dict(t=t, name='water-spray-long', db=-19, dur=1.0, fade=.4, rate=.9)]
# L06: the ball set on the tee; the backswing; the HIT (hit-stop), the release
C += [dict(t=l6 + .85, name='pencil-drop', db=-20, rate=1.3),
      dict(t=IH - .3, name='woosh-quick', db=-14, rate=.9), dict(t=IH, name='whip-crack', db=-7, rate=.9), dict(t=IH, name='impact-heavy-slam', db=-9, rate=1.3),
      dict(t=IH + .02, name='freezing-whoosh', db=-20, rate=1.4), dict(t=IH + FRZ - .05, name='woosh', db=-9, rate=1.3)]
# L07: the ball ripping through the wind; the thump on the green; the roll; the drop into the cup; the crowd erupts
bed(IH + FRZ, TL - .1, 'wind-gust', -13, 4.0, .5, rate=1.3)
C += [dict(t=TL, name='body-fall-bench', db=-16, rate=1.8), dict(t=TL + .5, name='body-fall-bench', db=-22, rate=2.0),
      dict(t=TIN + .08, name='pencil-drop', db=-12, rate=.75), dict(t=TIN + .12, name='metal-clink-ping', db=-13, rate=.7), dict(t=TIN + .14, name='impact-heavy-slam', db=-15, rate=1.5),
      dict(t=TIN + .45, name='crowd-gasp-quick', db=-11), dict(t=TIN + .7, name='hand-clap-slow', db=-14, dur=2.4, fade=.6, rate=1.5),
      dict(t=TIN + .75, name='hand-clap-slow', db=-16, dur=2.4, fade=.6, rate=1.8, pan=.4), dict(t=TIN + .8, name='hand-clap-slow', db=-16, dur=2.4, fade=.6, rate=1.35, pan=-.4),
      dict(t=aHole, name='sparkle-burst', db=-16)]
# L08-L09: the stare; into the slow-motion world; the parachute; the race
C += [dict(t=l8, name='heartbeat-thump', db=-16), dict(t=here - .1, name='downlifter', db=-15), dict(t=here - .05, name='sparkle-wink', db=-18),
      dict(t=para - .05, name='woosh', db=-17, rate=.7), dict(t=l9 - .05, name='woosh-quick', db=-18, rate=.9),
      dict(t=a9 - .05, name='sparkle-wink', db=-18), dict(t=a9 + .35, name='woosh', db=-16, rate=1.2), dict(t=a9 + 2.35, name='liquid-plop', db=-15, rate=.7)]
# L10: the case; the dimples; the last hammer blow
C += [dict(t=l10 + .2, name='metal-box-close', db=-18), dict(t=today - .05, name='woosh-quick', db=-19), dict(t=three10, name='sparkle-burst', db=-19),
      dict(t=every10 - .05, name='woosh-quick', db=-18), dict(t=hammer + .05, name='metal-clink-ping', db=-6, rate=1.1), dict(t=hammer + .05, name='impact-heavy-slam', db=-11, rate=1.2)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
