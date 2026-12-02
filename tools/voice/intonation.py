#!/usr/bin/env python3
"""Reject voice takes whose statements end with rising pitch (sounds like a question). Owner feedback 2026-12-01.

  python3 tools/voice/intonation.py videos/<story-id> <takes_dir> [--move <reject_dir>]
For every take Lnn_tK.wav: pitch (autocorrelation F0) of the last ~0.35 s of voiced speech vs the median of the rest.
A line whose script text ends in "?" may rise; any other line is rejected if its end is > 15 % above its body.
Never rejects every take of a line: if all rise, the flattest one is kept.
"""
import glob, os, re, shutil, sys
import numpy as np, soundfile as sf

def f0(x, sr):
    out, n = [], int(.04 * sr)
    for i in range(0, len(x) - n, n // 2):
        f = x[i:i + n]
        if np.sqrt((f ** 2).mean()) < .02: continue
        f = f - f.mean(); c = np.correlate(f, f, 'full')[n - 1:]; lo, hi = int(sr / 320), int(sr / 75); k = lo + np.argmax(c[lo:hi])
        if c[k] > .3 * c[0]: out.append(sr / k)
    return np.array(out)

story, takes = sys.argv[1].rstrip('/'), sys.argv[2]
move = sys.argv[sys.argv.index('--move') + 1] if '--move' in sys.argv else None
text = {}
for raw in open(f'{story}/voice/SCRIPT-emphasis.md'):
    m = re.match(r'(L\d\d) (.+)', raw.strip())
    if m: text[m.group(1)] = m.group(2).replace('*', '').strip()
for L in sorted(text):
    files = sorted(glob.glob(f'{takes}/{L}_t*.wav')); res = []
    for p in files:
        a, sr = sf.read(p); a = a if a.ndim == 1 else a.mean(1); v = f0(a, sr)
        if len(v) < 12: res.append((p, 0.0)); continue
        res.append((p, float(np.median(v[-7:]) / np.median(v[:-7]) - 1)))
    may_rise = text[L].rstrip('"\'').endswith('?')
    bad = [] if may_rise else [p for p, r in res if r > .15]
    if len(bad) == len(res) and res: bad.remove(min(res, key=lambda x: x[1])[0])
    print(L, ' '.join(f"{os.path.basename(p)[4:6]}:{r:+.0%}{'*' if p in bad else ''}" for p, r in res), '(question: may rise)' if may_rise else '')
    if move:
        os.makedirs(move, exist_ok=True)
        for p in bad: shutil.move(p, f'{move}/{os.path.basename(p)}')
