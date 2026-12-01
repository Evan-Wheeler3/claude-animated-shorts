# elevator-jump: solo piano bed (from penny-drop/audio/music.py; owner rule: piano only, no percussion, quiet).
# F major, 92 bpm. Cues follow voice/lines.json + words.json (see the comments on each cue below).
# The bed sits ~20 LU under the voice and ducks a further 4 dB while words are spoken.
# Usage: python music.py <voice_dir> <out_dir>
import json, os, sys
import numpy as np
from scipy.signal import resample_poly
import soundfile as sf

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../templates/audio'))
from dsp import SR, ns, rng, make_ir, convolve_st, integrated, hp, lp, dbg  # noqa: E402

VDIR, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
lines = {l['line']: l for l in json.load(open(f'{VDIR}/lines.json'))}
words = json.load(open(f'{VDIR}/words.json'))
voice, vsr = sf.read(f'{VDIR}/voice.wav', dtype='float64')
if voice.ndim > 1:
    voice = voice.mean(1)
voice = resample_poly(voice, SR, vsr)
DUR = len(voice) / SR + 1.2
N = ns(DUR)
S = lambda k: lines[k]['start']
E = lambda k: lines[k]['end']
w = lambda line, i: [x for x in words if x['line'] == line][i]['start']
m2f = lambda m: 440.0 * 2 ** ((m - 69) / 12)

Q = 60 / 92
BAR = 4 * Q
CH = {'Dm': [38, 45, 50, 53, 57], 'Bb': [34, 41, 46, 50, 53], 'F': [41, 48, 53, 57, 60], 'C': [36, 43, 48, 52, 55],
      'Gm': [43, 50, 55, 58, 62], 'A': [33, 45, 49, 52, 57]}
r = rng(7)
bed = np.zeros((2, N))


def piano(f, vel=0.5, dur=2.5):
    """Soft synth piano note: 8 partials with stretch, per-partial decay, two detuned strings, felt hammer."""
    n = ns(dur)
    t = np.arange(n) / SR
    B = 0.0004                       # inharmonicity
    out = np.zeros(n)
    bright = 0.35 + 0.5 * vel
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 9000:
            break
        amp = (bright ** (k - 1)) / k
        dec = 0.9 + 0.0025 * fk      # higher partials die faster
        for det in (-0.6, 0.6):
            out += amp * np.exp(-dec * t) * np.sin(2 * np.pi * (fk + det) * t + r.uniform(0, 6.28))
    att = np.minimum(1, t / 0.004)
    rel = np.minimum(1, (dur - t) / 0.25).clip(0, 1)
    out *= att * rel * vel / 4
    return out


def note(m, t, vel=0.4, dur=2.5, pan=0.0):
    x = piano(m2f(m), vel, dur)
    i = ns(t)
    if i >= N:
        return
    n = min(len(x), N - i)
    th = (pan + 1) * np.pi / 4
    bed[0, i:i + n] += np.cos(th) * x[:n]
    bed[1, i:i + n] += np.sin(th) * x[:n]


def broken(t0, t1, prog, vel=.30, step=Q / 2, pattern=(0, 2, 3, 2), up=0):
    """Left-hand broken chords (bass note held), one chord per bar."""
    t, i = t0, 0
    while t < t1 - .05:
        ch = CH[prog[int((t - t0) // BAR) % len(prog)]]
        if i % 8 == 0:
            note(ch[0] - 12 + 12, t, vel * 1.1, BAR * 1.1, pan=-.3)
        n = ch[pattern[i % len(pattern)]] + up
        note(n, t, vel * r.uniform(.85, 1.0), 1.6, pan=-.15)
        t += step; i += 1


def motif(t0, t1, notes, vel=.28, step=Q, pan=.25):
    t, j = t0, 0
    while t < t1 - .1:
        b, n = notes[j % len(notes)]
        note(n, t + b * step, vel * r.uniform(.9, 1.0), 2.2, pan=pan)
        j += 1
        if j % len(notes) == 0:
            t += 2 * BAR


def chord(name, t, vel=.3, dur=3.0, up=0):
    for k, m in enumerate(CH[name][1:]):
        note(m + up, t + k * .018, vel, dur, pan=-.1 + .1 * k)


CURIOUS = [(0, 72), (.5, 76), (1, 74), (1.5, 72), (2, 69), (3, 72)]
WARM = [(0, 72), (.5, 76), (1, 79), (2, 77), (2.5, 76), (3, 72)]

W_ = lambda line, word: next(x['start'] for x in words if x['line'] == line and x['word'].lower().strip('.,!?:') == word)
wi = lambda line, i: [x for x in words if x['line'] == line][i]['start']
def uhoh(t): note(38, t, .26, 1.6, pan=-.2); note(45, t + .02, .2, 1.4, pan=-.2)
def rise(t, notes=(72, 76, 79, 84), vel=.22): [note(m, t - .25 + j * .09, vel, 2.0, pan=.3) for j, m in enumerate(notes)]

def fall(t0, t1, top=84, vel=.16):
    """a falling run of soft notes from t0 to t1 (the car dropping)"""
    sc = [0, -1, -3, -5, -7, -8, -10, -12, -13, -15, -17]
    n = len(sc)
    for j, d in enumerate(sc):
        note(top + d, t0 + j * (t1 - t0) / n, vel * (1 - .4 * j / n), .9, pan=.3)

# ---------- the silent opening (0-1.5 s, no voice): the piano is the only sound ----------
# frame 0: calm elevator-music sips (a light F major figure), the SNAP at 0.45 s (a sharp high cluster + a low
# thump), then the drop: a fast falling run under the weightless coffee, landing on the first word
for j, m in enumerate((72, 76, 79, 77)):
    note(m, .02 + j * .11, .15, .9, pan=.3)
for m in (96, 97, 101):
    note(m, .45, .3, .35, pan=.45)
note(29, .46, .45, 1.6, pan=-.3); note(36, .47, .35, 1.4, pan=-.3)
fall(.6, 1.45, top=91, vel=.2)
# L01: panic but playful: broken Dm/A under the snap, a rise on "Jump"
broken(S('L01'), S('L02'), ['Dm', 'A', 'Dm', 'A'], vel=.22, step=Q / 2)
uhoh(wi('L01', 5))
rise(wi('L01', 13), (69, 72, 76, 81))
# L02 "But": weightless: high floating notes, no bass
broken(S('L02'), S('L03'), ['F', 'C', 'Bb', 'C'], vel=.2, pattern=(0, 2, 3, 2))
for j, m in enumerate((84, 88, 86, 84)):
    note(m, wi('L02', 13) + j * .14, .12, .9, pan=.4)
# L03: the numbers: a low tag on 54, a small one on 7, a thud on 47
note(84, wi('L03', 10), .2, 1.0, pan=.35); note(79, wi('L03', 21), .14, .8, pan=.35)
uhoh(wi('L03', 27))
# L04 YOU'D THINK lie flat: low ominous, crash on "bad day"
broken(S('L04'), E('L04'), ['Dm', 'A', 'Dm', 'A'], vel=.2, step=Q)
chord('A', wi('L04', 27), vel=.24, dur=1.4, up=-12); uhoh(wi('L04', 27) + .02)
# L05 "But wait": the bed stops; one held question chord
chord('Gm', wi('L05', 0), vel=.16, dur=1.8)
note(81, wi('L05', 6), .16, 1.2, pan=.35)
# L06-L07 the safety systems: confident, building
broken(S('L06'), S('L08'), ['F', 'C', 'Bb', 'C'], vel=.25, pattern=(0, 2, 1, 3))
for j, m in enumerate((72, 74, 76, 77, 79)):
    note(m, wi('L06', 3) + j * (wi('L06', 7) - wi('L06', 3)) / 4, .13, .7, pan=.35)
note(84, wi('L06', 10), .2, 1.0, pan=.35)
for j in range(6):                     # the governor wheel spinning up
    note((79, 84) [j % 2] + (j // 2) * 2, wi('L07', 10) + j * .1, .12, .4, pan=.4)
chord('F', wi('L07', 15), vel=.28, dur=1.6); note(41, wi('L07', 15), .3, 1.2, pan=-.3)   # CLAMP
# L08 1854: an old-timey high figure
broken(S('L08'), E('L08'), ['Bb', 'F', 'C', 'F'], vel=.2, step=Q / 2, up=12)
rise(wi('L08', 19), (72, 76, 79, 84))
# beat, then L09: warm and smug; the coffee lands back in the cup on "coffee"
chord('C', E('L08') - .02, vel=.14, dur=S('L09') - E('L08') + .5)
broken(S('L09'), DUR - .2, ['F', 'Bb', 'F'], vel=.18, step=Q / 2)
chord('F', wi('L09', 6), vel=.24, dur=2.4); note(84, wi('L09', 6) + .05, .16, 1.2, pan=.35)
# loop: the opening sip figure again so the end runs into frame 0
for j, m in enumerate((72, 76, 79)):
    note(m, DUR - .55 + j * .11, .12, .8, pan=.3)

# ---------- mix ----------
hall = make_ir(1.8, 5, pre=.02, hf=1.4)
bed = bed + .30 * convolve_st(bed.mean(0), hall)[:, :N]
bed = hp(lp(bed, 8000, 2), 50, 2)

# duck 4 dB under spoken words (20 ms attack / 250 ms release)
env = np.zeros(N)
for x in words:
    env[ns(x['start'] - .05):ns(x['end'] + .1)] = 1
k_att, k_rel = 1 - np.exp(-1 / (SR * .02)), 1 - np.exp(-1 / (SR * .25))
g = np.empty(N); y = 0.0
for i in range(N):
    y += (k_att if env[i] > y else k_rel) * (env[i] - y); g[i] = y
bed *= dbg(-4.0 * g)

v = np.zeros((2, N)); v[:, :len(voice)] = voice
v *= dbg(-16.0 - integrated(v))                    # voice -16 LUFS
bed *= dbg(-16.0 - 20.0 - integrated(bed))         # bed ~20 LU under the voice (quieter than v1's 16)
# the opening has no voice: lift the piano ~11 dB there so it isn't dead air, back to normal by the first word
lead = np.ones(N); t = np.arange(N) / SR
lead = np.where(t < S('L01') - .1, dbg(11.0), np.interp(t, [S('L01') - .1, S('L01') + .25], [dbg(11.0), 1.0]))
bed *= lead[None, :]
# sound effects (CC0, tools/sfx/place.py -> audio/sfx.wav): kept as placed, ducked 3 dB under spoken words
sfx = np.zeros((2, N))
if os.path.exists(f'{OUT}/sfx.wav'):
    fx, fsr = sf.read(f'{OUT}/sfx.wav', dtype='float64')
    fx = resample_poly(fx, SR, fsr, axis=0).T if fsr != SR else fx.T
    m = min(N, fx.shape[1]); sfx[:, :m] = fx[:, :m] * dbg(-6.0)
    sfx *= dbg(-3.0 * g)[None, :]
mix = v + bed + sfx
from scipy.ndimage import minimum_filter1d, uniform_filter1d  # noqa: E402
for _ in range(3):
    mix *= dbg(-14.0 - integrated(mix))
    need = np.minimum(1.0, .9 / np.maximum(np.abs(mix).max(0), 1e-9))
    wl = ns(.005)
    gl = uniform_filter1d(minimum_filter1d(need, 2 * wl + 1), 2 * wl + 1)
    mix *= gl[None, :]
mix *= min(1.0, .93 / np.abs(mix).max())
sf.write(f'{OUT}/music.wav', bed.T.astype(np.float32), SR)
sf.write(f'{OUT}/mix.wav', mix.T.astype(np.float32), SR)
print(f'dur {N / SR:.2f}s  voice {integrated(v):.1f}  bed {integrated(bed):.1f}  mix {integrated(mix):.1f} LUFS  peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS')
