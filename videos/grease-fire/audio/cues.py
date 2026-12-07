# grease-fire SFX cues (CC0, assets/sfx) keyed to the same words as src/Grease.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
END = W[-1]['end'] + 1.8
hit = ev('L02', 7) - .22; cup = ev('L02', 2); rw1 = ev('L03', 0) - .1; RW = .5
bpIn = ev('L03', 2) - .15; boils = ev('L04', 10); seventeen = ev('L04', 14); blasts = ev('L05', 2); rips = ev('L05', 5)
ctch = ev('L05', 18); rw2 = ev('L06', 0) - .1; off = ev('L06', 2); heat = ev('L06', 4); on6 = ev('L06', 9)
C = []
def bed(t0, t1, name='fire-crackle-loop', db=-13, seg=4.6, xf=.4):
    t = t0
    while t < t1 - .2:
        d = min(seg, t1 - t + xf); C.append(dict(t=t, name=name, db=db, dur=d, fade=min(xf, d / 2))); t += seg - xf
def beeps(t0, t1, db=-15):
    t = t0
    while t < t1 - .1: C.append(dict(t=t, name='smoke-alarm-beep', db=db, dur=.32, fade=.05)); t += .6
# L01-L02: the pan on fire: crackle + sizzle
bed(0, rw1); bed(0, hit, 'oil-frying', -20, 8.0, .5)
C += [dict(t=cup - .05, name='woosh-quick', db=-12, pan=-.2),                    # the throw
      dict(t=hit - .03, name='oil-sizzle', db=-8, dur=.6, fade=.3),               # water hits the oil
      dict(t=hit + .02, name='explosion-large', db=-5, rate=.8),                 # WHOOMP (slow-mo)
      dict(t=hit + .02, name='fire-whoosh', db=-6, rate=.85),
      dict(t=rw1, name='tape-rewind-short', db=-10, dur=.6, fade=.15)]
beeps(hit + .6, rw1)
# the blueprint: a dive, boiling, the swell, the blast, the ignition
C += [dict(t=bpIn, name='woosh', db=-15, pan=.1),
      dict(t=boils - .1, name='steam-hiss', db=-17, rate=1.3, dur=1.2, fade=.3),
      dict(t=seventeen - .1, name='steam-hiss', db=-13, rate=.75, dur=1.6, fade=.4),
      dict(t=blasts - .05, name='woosh', db=-11, rate=.8),
      dict(t=rips, name='sizzle' if False else 'oil-sizzle', db=-14, dur=1.2, fade=.4),
      dict(t=ctch - .03, name='fire-whoosh', db=-6, rate=.9),
      dict(t=ctch, name='explosion-large', db=-6, rate=.85)]
bed(ctch, rw2, db=-12); beeps(ctch + .6, rw2)
C.append(dict(t=rw2, name='tape-rewind-short', db=-10, dur=.6, fade=.15))
# L06: the fix: crackle until the lid lands; knob click; gas off; lid clank; the fire smothers
bed(rw2 + RW, on6 + .35, db=-14)
C += [dict(t=off, name='ratchet-click', db=-12, dur=.35, fade=.1),
      dict(t=heat - .05, name='steam-hiss', db=-24, rate=1.5, dur=.35, fade=.15),
      dict(t=on6 - .02, name='pan-lid-on', db=-5),
      dict(t=on6 + .05, name='oil-sizzle', db=-18, rate=.8, dur=.9, fade=.5)]
json.dump(sorted(C, key=lambda c: c['t']), open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
