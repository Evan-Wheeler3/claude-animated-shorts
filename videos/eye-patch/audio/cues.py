# eye-patch SFX cues (CC0, assets/sfx) keyed to the same words as src/Patch.tsx -> audio/sfx-cues.json
import json, sys
W = json.load(open(sys.argv[1] + '/words.json'))
L = lambda line: [x for x in W if x['line'] == line]
ev = lambda line, i, end=False: L(line)[i]['end' if end else 'start']
JUMP = .75
jump1, fumble, jump2 = ev('L03', 1), ev('L05', 5), ev('L08', 0)
C = [
  dict(t=ev('L01', 8), name='metal-click-quick', db=-18, rate=1.2),                        # patch flipped up
  dict(t=jump1, name='woosh-quick', db=-17),
  dict(t=jump1 + JUMP, name='wood-crack-burst', db=-16, dur=.35, fade=.15, rate=.8),        # lands in the hold
  dict(t=ev('L03', 8), name='downlifter', db=-20, dur=1.2, fade=.4),                       # lights out
  dict(t=fumble + .1, name='body-fall-cartoon', db=-12),                                    # trips over the barrel
  dict(t=ev('L06', 0) - .15, name='woosh', db=-15),                                         # whip back to deck
  dict(t=ev('L06', 5), name='metal-click-quick', db=-18),                                   # patch on
  dict(t=jump2, name='woosh-quick', db=-17),
  dict(t=jump2 + JUMP, name='wood-crack-burst', db=-17, dur=.35, fade=.15, rate=.8),
  dict(t=ev('L08', 4), name='shoe-squeak', db=-22, rate=1.4),                               # patch slides across
  dict(t=ev('L08', 14), name='sparkle-burst', db=-16),                                      # he can see
  dict(t=ev('L08', 14) + .35, name='metallic-clink', db=-17),                               # cutlass out
  dict(t=ev('L09', 4) - .2, name='sparkle-wink', db=-20, pan=-.2),
  dict(t=ev('L09', 9) - .2, name='sparkle-wink', db=-20, pan=.2, rate=.85),
  dict(t=ev('L10', 0) - .2, name='woosh', db=-15),                                          # whip to the log book
  dict(t=ev('L10', -1), name='impact-stone-heavy', db=-11),                                 # PLAUSIBLE stamp
  dict(t=ev('L11', 0) - .15, name='woosh-quick', db=-17),
  dict(t=ev('L12', -1), name='sparkle-wink', db=-17),                                       # "spare"
]
json.dump(C, open(sys.argv[2], 'w'), indent=1); print(len(C), 'cues')
