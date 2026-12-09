# The cloned takes for this script came out fast (~4.3 words/s vs ~3.2 on bat-cup). Run after beats.py: each line is
# slowed toward 3.6 words/s (pitch kept, ffmpeg rubberband, never below 0.7x), then the beat gaps are rebuilt.
import json, os, subprocess, tempfile, numpy as np, soundfile as sf
V = os.path.dirname(os.path.abspath(__file__)) + '/'
exec(open(V + 'beats.py').read().split('\n')[3])   # BEAT
a, sr = sf.read(V + 'voice.wav', dtype='float32'); L = json.load(open(V + 'lines.json'))
nw = {l.split(' ', 1)[0]: len(l.split(' ', 1)[1].split()) for l in open(V + 'SCRIPT-emphasis.md') if l.strip()}
out, cur = [], 0.0
for l in L:
    seg = a[int(l['start'] * sr):int(l['end'] * sr)]; d = len(seg) / sr
    tempo = max(.7, min(1.0, 3.6 / (nw[l['line']] / d)))
    with tempfile.TemporaryDirectory() as td:
        sf.write(td + '/i.wav', seg, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', td + '/i.wav', '-af', f'rubberband=tempo={tempo:.3f}:formant=preserved:pitchq=quality', td + '/o.wav'], check=True)
        seg, _ = sf.read(td + '/o.wav', dtype='float32')
    if seg.ndim > 1: seg = seg.mean(1)
    print(l['line'], 'tempo', round(tempo, 2), round(d, 2), '->', round(len(seg) / sr, 2))
    g = .12 + BEAT.get(l['line'], 0); l['start'] = round(cur, 3); cur += len(seg) / sr; l['end'] = round(cur, 3); out += [seg, np.zeros(int(g * sr), np.float32)]; cur += g
sf.write(V + 'voice.wav', np.concatenate(out), sr, subtype='PCM_16'); json.dump(L, open(V + 'lines.json', 'w'), indent=1); print('dur', round(cur, 2))
# then (2026-12-09): 0.4 s of silence inserted before "shot" in L01 (the silent freeze before the bang), see STORY notes
