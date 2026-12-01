#!/usr/bin/env python3
"""Lay CC0 sound effects (assets/sfx/<name>.mp3) on a timeline -> one stereo sfx.wav for music.py to mix.

  python3 tools/sfx/place.py <cues.json> <out.wav> <duration_s>
cues.json: [{"t": 0.45, "name": "whip-crack", "db": -8, "pan": 0.2, "start": 0.0, "dur": null, "fade": 0.05, "rate": 1.0}, ...]
Each sound is peak-normalised to -1 dBFS before its `db` gain, so `db` is "how loud relative to full scale".
`start`/`dur` trim the source, `fade` ramps its tail, `rate` re-pitches (1.2 = higher and shorter).
Leading silence (below -30 dB of the peak) is trimmed, so the sound starts at `t`; `"align": "peak"` puts its loudest
moment at `t` instead (for sounds that swell, e.g. a plop).
"""
import json, os, subprocess, sys
import numpy as np

SR = 48000
LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/sfx')


def load(name, rate=1.0):
    p = os.path.join(LIB, f'{name}.mp3')
    af = f'asetrate={int(SR * rate)},aresample={SR}' if rate != 1.0 else 'anull'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def main(cues_path, out, dur):
    cues = json.load(open(cues_path)); n = int(float(dur) * SR); bus = np.zeros((2, n))
    for c in cues:
        x = load(c['name'], c.get('rate', 1.0))
        s0 = int(c.get('start', 0) * SR); x = x[s0:]
        a = np.abs(x) / max(1e-9, np.abs(x).max())
        if c.get('align') == 'peak': shift = int(np.argmax(a))
        else: shift = max(0, int(np.argmax(a > 10 ** (-30 / 20))) - int(.005 * SR)); x = x[shift:]; shift = 0
        if c.get('dur'): x = x[:int(c['dur'] * SR)]
        f = int(c.get('fade', .04) * SR)
        if f and len(x) > f: x[-f:] *= np.linspace(1, 0, f)
        x[:64] *= np.linspace(0, 1, min(64, len(x)))
        x = x / max(1e-9, np.abs(x).max()) * 10 ** (-1 / 20) * 10 ** (c.get('db', -10) / 20)
        i = int(c['t'] * SR) - shift
        if i < 0: x = x[-i:]; i = 0
        if i >= n: continue
        m = min(len(x), n - i); th = (c.get('pan', 0) + 1) * np.pi / 4
        bus[0, i:i + m] += np.cos(th) * x[:m] * np.sqrt(2); bus[1, i:i + m] += np.sin(th) * x[:m] * np.sqrt(2)
    import soundfile as sf
    sf.write(out, bus.T.astype(np.float32), SR)
    print(f'{len(cues)} cues -> {out} ({dur} s), peak {20 * np.log10(max(1e-9, np.abs(bus).max())):.1f} dBFS')


if __name__ == '__main__':
    main(*sys.argv[1:4])
