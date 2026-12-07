# bat-cup SFX cues (CC0, assets/sfx) keyed to the same words as src/Bat.tsx -> audio/sfx-cues.json
#   python3 cues.py ../voice audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
END = W[-1]['end'] + 1.8
# the same times as Bat.tsx T / derived constants
his1 = ev('L01', 8); because = ev('L01', 11); stadium1 = ev('L01', 22)
l2 = ev('L02', 0); champ2 = ev('L02', 6); money = ev('L02', 20); l3 = ev('L03', 0); now3 = ev('L03', 12)
l4 = ev('L04', 0); big4 = ev('L04', 6); crushes = ev('L04', 10); bangs = ev('L04', 14)
l5 = ev('L05', 0); one5 = ev('L05', 4); pitch5 = ev('L05', -1, True); l6 = ev('L06', 0); swingsE = ev('L06', 1, True)
l7 = ev('L07', 0); wall7 = ev('L07', 5); stadium7 = ev('L07', 9); parking = ev('L07', 12); splashes = ev('L07', 15)
l8 = ev('L08', 0); l9 = ev('L09', 0); heavy9 = ev('L09', 10); l10 = ev('L10', 0); whip = ev('L10', 5); and10 = ev('L10', 11)
l11 = ev('L11', 0); cup11 = ev('L11', 15)
PT = .42; IC = crushes + .06; TW = max(IC + 1.8, bangs + .04); IH = swingsE + .02; FRZ = 1.15; T0 = IH + FRZ
TS = max(T0 + 3.2, splashes + .12); PAN0 = pitch5 + .12
C = []
def bed(t0, t1, name, db, seg, xf=.5, rate=1, start=0):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2), rate=rate, start=start)); t += seg - xf
# the ballpark at night: a crowd murmur bed. It drops out for the silent beat before the pitch (PAN0 -> IH), and comes
# back as a roar when the ball leaves. Outside the park (the lot, the lake) it is distant.
bed(his1 - .3, PAN0, 'stadium-ambience', -25, 12.0, 1.0)
bed(T0 + 2.0, l9, 'stadium-ambience', -24, 12.0, 1.0, start=6)
bed(l9, END, 'stadium-ambience', -31, 12.0, 1.0, start=3)
# L01: the drill (BRRRRRR!) then the curls dropping
C += [dict(t=0, name='drill-electric', db=-11, dur=min(his1 - .05, 2.4), fade=.25, rate=1.15), dict(t=.05, name='machine-whir', db=-22, dur=min(his1, 2.2), fade=.3, rate=1.3),
      dict(t=because - .1, name='woosh', db=-17, rate=.8), dict(t=stadium1 - .05, name='woosh-quick', db=-17, rate=.8)]
# L02: the champion; the cash
C += [dict(t=l2 - .05, name='woosh', db=-17, rate=.75), dict(t=champ2 - .05, name='woosh-quick', db=-19),
      dict(t=money - .05, name='woosh-quick', db=-14, rate=1.2), dict(t=money + .2, name='cash-register', db=-10), dict(t=money + .24, name='impact-heavy-slam', db=-18, rate=1.4)]
# L03: he laughs
C += [dict(t=l3 + .05, name='men-laughing', db=-14, dur=2.6, fade=.5, rate=.95), dict(t=now3 - .05, name='woosh-quick', db=-20, rate=.9)]
# L04: the champion's hit: crack, the crowd rises, BONK off the top of the wall, the crowd groans
C += [dict(t=big4 - .05, name='woosh', db=-19, rate=.7),
      dict(t=IC - PT, name='woosh-quick', db=-21, rate=1.4), dict(t=IC - .2, name='woosh-quick', db=-16, rate=1.1),
      dict(t=IC, name='bat-hit-field', db=-9, align='peak'), dict(t=IC, name='wood-crack-burst', db=-13, rate=1.2), dict(t=IC, name='impact-stone-heavy', db=-19, rate=1.6),
      dict(t=IC + .15, name='crowd-cheer-mass', db=-19, dur=1.6, fade=.6),
      dict(t=TW, name='metal-hollow-impact-squeak', db=-12, rate=.8), dict(t=TW, name='impact-heavy-slam', db=-14, rate=1.1),
      dict(t=TW + .25, name='crowd-aah', db=-15, dur=2.0, fade=.7)]
# L05: his turn: the walk up, "One pitch" focus lines (a heartbeat), then the SILENT BEAT under the panels
C += [dict(t=l5 - .05, name='woosh', db=-18, rate=.8), dict(t=one5 - .05, name='heartbeat-thump', db=-13),
      dict(t=PAN0, name='heartbeat-thump', db=-15, rate=.9), dict(t=PAN0 + .2, name='woosh-quick', db=-24, rate=1.3),
      dict(t=PAN0 + .4, name='woosh-quick', db=-24, rate=1.2)]
# L06: THE HIT. The pitch whistles in, a reversed whoosh sucks into the contact, then the layered crack:
# a sub boom + the bat crack + a wood burst + a slam + a whip snap; a ringing tail through the slow-motion hit-stop,
# and the release whoosh as the ball leaves. The crowd erupts after the ball is gone.
C += [dict(t=IH - PT, name='woosh-quick', db=-18, rate=1.5), dict(t=IH, name='woosh-reverse', db=-12, align='peak'),
      dict(t=IH, name='sub-boom-drop', db=-6), dict(t=IH, name='bat-hit-field', db=-5, align='peak'), dict(t=IH, name='wood-crack-burst', db=-8, rate=.95),
      dict(t=IH, name='impact-heavy-slam', db=-9, rate=1.0), dict(t=IH + .01, name='whip-crack', db=-10, rate=.85),
      dict(t=IH + .03, name='metal-clink-ping', db=-21, rate=.5, dur=1.2, fade=.8), dict(t=IH + .05, name='freezing-whoosh', db=-18, rate=.7),
      dict(t=IH + .47, name='impact-stone-heavy', db=-15, rate=.8),
      dict(t=T0 - .05, name='woosh', db=-8, rate=1.25), dict(t=T0 + .1, name='crowd-cheer-big', db=-11, dur=6.0, fade=1.5),
      dict(t=T0 + .3, name='crowd-yells-baseball', db=-17, dur=5.0, fade=1.5, start=2)]
# L07: the ball rips over the wall, out of the stadium, over the lot, SPLOOSH into the lake
bed(T0 + .2, TS - .1, 'wind-gust', -17, 4.0, .5, rate=1.3)
C += [dict(t=wall7 - .05, name='woosh', db=-14, rate=1.4), dict(t=stadium7 - .05, name='woosh-quick', db=-15, rate=.9),
      dict(t=parking - .05, name='woosh', db=-15, rate=1.1), dict(t=parking + .2, name='car-passing-wet', db=-27, dur=2.0, fade=.6),
      dict(t=TS - .2, name='woosh-quick', db=-15, rate=.8), dict(t=TS, name='liquid-plop', db=-7, rate=.55, align='peak'),
      dict(t=TS, name='water-spray-long', db=-10, dur=2.2, fade=.7, rate=.8), dict(t=TS + .02, name='impact-heavy-slam', db=-18, rate=.7)]
# L08: the cheque, fireworks, the crowd
C += [dict(t=l8 - .05, name='woosh', db=-15, rate=.8), dict(t=l8, name='cash-register', db=-11), dict(t=l8 + .1, name='sparkle-burst', db=-17),
      dict(t=l8 + .2, name='fireworks-ballgame', db=-15, dur=min(4.0, l9 - l8), fade=.8, start=3), dict(t=l8 + .3, name='crowd-cheer-mass', db=-16, dur=3.5, fade=1.0)]
# L09-L10: the explainer bats spinning; heavy drags (slow, low), hollow whips (fast, high); the race
C += [dict(t=l9 - .05, name='woosh-quick', db=-18, rate=.9)]
for k in range(4):
    C.append(dict(t=heavy9 - .2 + k * 1.21, name='woosh', db=-19, rate=.7))
C += [dict(t=l10 - .05, name='woosh-quick', db=-18), dict(t=whip, name='whip-crack', db=-14, rate=1.2)]
for k in range(5):
    C.append(dict(t=whip + .3 + k * .83, name='woosh-quick', db=-19, rate=1.3))
C += [dict(t=and10, name='bat-hit-field', db=-15, align='peak'), dict(t=and10 + .05, name='bat-hit-field', db=-19, align='peak', rate=1.1),
      dict(t=and10 + .1, name='woosh', db=-14, rate=1.2)]
# L11: the rack: wood knocks; the cup reveal
C += [dict(t=l11 - .05, name='woosh', db=-19, rate=.8), dict(t=l11 + .1, name='wood-creak-short', db=-22),
      dict(t=cup11 - .05, name='sparkle-wink', db=-14), dict(t=cup11 + .02, name='wood-roll', db=-22, dur=.6, fade=.2)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
