# Story beats inserted after picking (run after gen_voice_owner.py pick, before align): extra silence after these lines.
import json, os, numpy as np, soundfile as sf
V = os.path.dirname(os.path.abspath(__file__)) + '/'
BEAT = {'L01': .2, 'L02': .3, 'L03': .25, 'L04': .35, 'L05': .3, 'L06': .55, 'L07': .5, 'L08': .2, 'L09': .3, 'L10': .3}   # hammer; money; laugh; splash; splashes; the hit-stop; hole in one; -; twice; -
a, sr = sf.read(V + 'voice.wav', dtype='float32'); L = json.load(open(V + 'lines.json')); out, cur = [], 0.0
for l in L:
    seg = a[int(l['start'] * sr):int(l['end'] * sr)]; g = .12 + BEAT.get(l['line'], 0)
    l['start'] = round(cur, 3); cur += len(seg) / sr; l['end'] = round(cur, 3); out += [seg, np.zeros(int(g * sr), np.float32)]; cur += g
sf.write(V + 'voice.wav', np.concatenate(out), sr, subtype='PCM_16'); json.dump(L, open(V + 'lines.json', 'w'), indent=1); print('dur', round(cur, 2))
