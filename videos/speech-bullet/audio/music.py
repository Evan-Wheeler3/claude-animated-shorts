# speech-bullet: solo piano bed (owner rule: piano only, no percussion, quiet). D minor -> F major, 100 bpm.
# Cues hang off the same words as the picture (src/Speech.tsx ev(...)). Silent under the freeze, the bullet time, the
# silent page; a swell into the quote; a huge chord on the moose.
# The bed sits ~20 LU under the voice and ducks a further 4 dB while words are spoken.
# Usage: python music.py <voice_dir> <out_dir>
import json, os, sys
import numpy as np
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d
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
DUR = words[-1]['end'] + 1.8   # = the video length (anchors.json tail 1.8 s)
N = ns(DUR)
S = lambda k: lines[k]['start']
E = lambda k: lines[k]['end']
w = lambda line, i: [x for x in words if x['line'] == line][i]['start']
m2f = lambda m: 440.0 * 2 ** ((m - 69) / 12)

Q = 60 / 100
BAR = 4 * Q
CH = {'Am': [33, 40, 45, 48, 52], 'G': [31, 38, 43, 47, 50], 'Dm': [38, 45, 50, 53, 57], 'Bb': [34, 41, 46, 50, 53], 'F': [41, 48, 53, 57, 60], 'C': [36, 43, 48, 52, 55],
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
    """a falling run of soft notes from t0 to t1 (a temperature drop)"""
    sc = [0, -1, -3, -5, -7, -8, -10, -12, -13, -15, -17]
    n = len(sc)
    for j, d in enumerate(sc):
        note(top + d, t0 + j * (t1 - t0) / n, vel * (1 - .4 * j / n), .9, pan=.3)

# ---------- cues (voice/words.json), keyed like src/Speech.tsx ----------
def stacc(t0, t1, notes, vel=.13, step=Q / 2, pan=.3):
    t, j = t0, 0
    while t < t1 - .05:
        note(notes[j % len(notes)], t, vel * r.uniform(.85, 1.0), .35, pan=pan); t += step; j += 1
wE = lambda line, i: [x for x in words if x['line'] == line][i]['end']
crowd, shot, l2, wasnt, so2, l3, speech = wE('L01', 6), wi('L01', 8), wi('L02', 0), wi('L02', 3), wi('L02', 7), wi('L03', 0), wi('L03', 9)
l4, folded, bullet4, punched, caseW, l5, he5, l5e = wi('L04', 0), wi('L04', 2), wi('L04', 5), wi('L04', 8), wi('L04', 17), wi('L05', 0), wi('L05', 8), wE('L05', -1)
l6, that6, but6, moose, l7, and7 = wi('L06', 0), wi('L06', 7), wi('L06', 13), wi('L06', 23), wi('L07', 0), wi('L07', 5)
BANG = shot; FZ0 = min(crowd + .06, BANG - .25); BT0 = BANG + 14 / 30; BT1 = max(BT0 + 1.3, l2 - .45); HIT = BT1
TP0 = punched - .1; TC = max(caseW, TP0 + 1.3); PAN0 = l5e + .1
# L01: a night crowd: a low uneasy pulse under bright staccato (the cheering), cut dead at the freeze
for j in range(int((FZ0 - .1) / Q)):
    note(26 if j % 4 else 38, .05 + j * Q, .16, .9, pan=-.2)
stacc(.05, FZ0, [62, 65, 69, 70, 69, 65], vel=.09, step=.25)
# after the hit: a dark low chord, a slow broken Dm (shock, then he steadies)
chord('Dm', HIT + .25, vel=.22, dur=3.5, up=-12); note(26, HIT + .25, .26, 3.5, pan=-.2)
broken(l2 + .6, l3 - .1, ['Dm', 'Bb', 'Gm', 'A'], vel=.1, step=Q, pattern=(0, 2, 1, 2), up=-12)
# L03: the reach: a rising line; the reveal: a bright held chord (wonder)
rise(speech, (74, 77, 81, 86), vel=.16); chord('F', speech + .05, vel=.22, dur=3.2, up=12); note(29, speech + .05, .24, 3.2, pan=-.2)
# L04: the X-ray: a ticking staccato that slows with the bullet; a low chord on the stop
stacc(bullet4, TC, [69, 72, 69, 74], vel=.1, step=.18)
chord('A', TC + .02, vel=.22, dur=2.6, up=-12); note(21 + 12, TC + .02, .24, 2.6, pan=-.2)
# L05: determined: a walking bass toward the stage door; silence for the page
broken(l5, PAN0 - .05, ['Dm', 'Bb', 'C', 'F'], vel=.12, step=Q / 2, pattern=(0, 2, 3, 2), up=-12)
# L06: the quote: a swell that climbs to the moose
broken(l6 + .1, moose - .05, ['Dm', 'Bb', 'F', 'C'], vel=.12, step=Q / 2, pattern=(0, 2, 3, 2))
for j, t in enumerate([but6, but6 + Q, but6 + 2 * Q]):
    note(41 + 2 * j, t, .16 + .03 * j, 1.0, pan=-.2)
chord('F', moose + .47, vel=.36, dur=3.4); note(29, moose + .47, .38, 3.6, pan=-.2); rise(moose + .5, (72, 77, 81, 84, 89), vel=.22)
# L07: warm, slow resolution to the end
broken(l7 + .2, DUR - .3, ['F', 'C', 'Dm', 'Bb'], vel=.12, step=Q, pattern=(0, 2, 3, 2))
motif(and7, DUR - .5, WARM, vel=.12)
chord('F', DUR - 2.6, vel=.18, dur=2.6)

tt = np.arange(N) / SR
# ---------- ambience: a soft air bed ----------
amb = lp(r.standard_normal((2, N)) * .5, 500, 2)
tt = np.arange(N) / SR
amb *= (.6 + .4 * np.sin(2 * np.pi * .1 * tt))[None, :]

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
# sound effects (CC0, tools/sfx/place.py -> audio/sfx.wav): kept as placed, ducked 3 dB under spoken words
sfx = np.zeros((2, N))
if os.path.exists(f'{OUT}/sfx.wav'):
    fx, fsr = sf.read(f'{OUT}/sfx.wav', dtype='float64')
    fx = resample_poly(fx, SR, fsr, axis=0).T if fsr != SR else fx.T
    m = min(N, fx.shape[1]); sfx[:, :m] = fx[:, :m] * dbg(-6.0)
    sfx *= dbg(-3.0 * g)[None, :]
    # the shot is the loudest moment of the video: +9 dB on the bang and its ring; the moose roar +5 dB
    hit = np.zeros(N); hit[ns(BANG - .06):ns(BANG + .7)] = 1.0; hit[ns(moose + .4):ns(moose + 1.2)] = .6; hit = uniform_filter1d(hit, ns(.04))
    sfx *= dbg(9.0 * hit + 3.0 * g * hit)[None, :]
amb *= dbg(-16.0 - 30.0 - integrated(amb))
hush = np.ones(N); tt2 = np.arange(N) / SR
hush[(tt2 >= FZ0) & (tt2 < HIT + .2)] = 0.0; hush[(tt2 >= PAN0) & (tt2 < l6 - .05)] = 0.0
from scipy.ndimage import uniform_filter1d as _uf  # noqa: E402
hush = _uf(hush, ns(.15))
bed *= hush[None, :]; amb *= hush[None, :]
mix = v + bed + sfx + amb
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

