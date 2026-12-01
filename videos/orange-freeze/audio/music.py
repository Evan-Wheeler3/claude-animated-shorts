# orange-freeze: solo piano bed (from elevator-jump/audio/music.py; owner rule: piano only, no percussion, quiet).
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
    """a falling run of soft notes from t0 to t1 (a temperature drop)"""
    sc = [0, -1, -3, -5, -7, -8, -10, -12, -13, -15, -17]
    n = len(sc)
    for j, d in enumerate(sc):
        note(top + d, t0 + j * (t1 - t0) / n, vel * (1 - .4 * j / n), .9, pan=.3)

# ---------- cues (voice/words.json) ----------
# L01 frame 0, voice from 0: a warm, curious F major figure under the hose; a cold high shimmer on "freeze"
broken(0.02, S('L02'), ['F', 'C', 'Bb', 'C'], vel=.2, pattern=(0, 2, 3, 2))
for j, m in enumerate((88, 91, 96)):
    note(m, wi('L01', 11) + j * .08, .1, 1.4, pan=.4)
# L02 the stakes: the temperature drops (falling run on "dropping"), a low hit on "solid" and on "one night"
fall(wi('L02', 4), wi('L02', 7) + .3, top=84, vel=.16)
broken(S('L02') + .3, E('L02'), ['Dm', 'A', 'Dm', 'A'], vel=.2, step=Q)
uhoh(wi('L02', 19)); chord('Dm', wi('L02', 26), vel=.2, dur=1.6, up=-12)
# L03 the neighbour laughs: bouncy, cheeky
broken(S('L03'), E('L03'), ['C', 'F', 'C', 'Gm'], vel=.22, step=Q / 2, pattern=(0, 3, 1, 3))
note(84, wi('L03', 15), .18, .6, pan=.35); note(79, wi('L03', 15) + .14, .14, .7, pan=.35)
# L04 midnight, the grove turns to glass: hushed, sparkling high arpeggio
chord('Bb', S('L04'), vel=.16, dur=2.5)
for j in range(10):
    note((84, 88, 91, 96, 91)[j % 5], wi('L04', 6) + j * .12, .09, .9, pan=.4)
note(96, wi('L04', 13), .12, 1.4, pan=.45)
# L05 next door, dry and cold; 3 a.m. panic: a nervous repeated note
chord('Dm', S('L05'), vel=.14, dur=2.2)
for j in range(6):
    note(69, wi('L05', 18) + j * .16, .12, .3, pan=-.1)
# L06 sunrise: warm and broad, the neighbour smug
broken(S('L06'), E('L06'), ['F', 'Bb', 'F', 'C'], vel=.22, pattern=(0, 2, 3, 2))
rise(wi('L06', 3), (65, 69, 72, 77), vel=.18)
# L07 "Big mistake.": the music stops, a low hit; a falling run on "colder"
uhoh(wi('L07', 0))
broken(wi('L07', 2), E('L07'), ['Dm', 'A', 'Dm', 'A'], vel=.18, step=Q)
fall(wi('L07', 14), wi('L07', 21), top=81, vel=.15)
# L08 he keeps spraying, noon, the perfect orange: bright and confident; the split: a low thud
broken(S('L08'), wi('L08', 18), ['F', 'C', 'Bb', 'C'], vel=.25, pattern=(0, 2, 1, 3))
rise(wi('L08', 16), (72, 76, 79, 84), vel=.2)
uhoh(wi('L08', 21))
# L09-L10 the science: curious, light; a warm glow on "hot", a sparkle on "thirty-two", resolved on "freeze"
broken(S('L09'), E('L10'), ['F', 'Dm', 'Bb', 'C'], vel=.2, pattern=(0, 2, 3, 2))
chord('F', wi('L09', 22), vel=.2, dur=1.6)
for j, m in enumerate((84, 88, 91)):
    note(m, wi('L10', 27) + j * .09, .14, 1.0, pan=.35)
# beat, then the punchline: a held chord, one bright note on "soon"
chord('C', E('L10') - .02, vel=.14, dur=S('L11') - E('L10') + .6)
broken(S('L11'), DUR - .2, ['F', 'Bb', 'F'], vel=.18, step=Q / 2)
chord('F', wi('L11', 13), vel=.24, dur=2.4); note(96, wi('L11', 13) + .05, .16, 1.4, pan=.4)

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
