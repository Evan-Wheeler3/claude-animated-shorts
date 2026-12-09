# Run after tools/voice/align.py: the aligner folds the inserted pre-"shot" silence (slow.py) into the word "shot".
# Snap its start to the real onset (first 10 ms window over -32 dBFS after the silence) so the BANG lands on it.
import json, os, numpy as np, soundfile as sf
V = os.path.dirname(os.path.abspath(__file__)) + '/'
W = json.load(open(V + 'words.json')); a, sr = sf.read(V + 'voice.wav'); n = int(.01 * sr)
w = next(x for x in W if x['line'] == 'L01' and x['word'].startswith('shot'))
i = int(w['start'] * sr)
rms = lambda i: np.sqrt((a[i:i + n] ** 2).mean())
while i < int(w['end'] * sr) and rms(i) >= .005: i += n      # the tail of 'and'
while i < int(w['end'] * sr) and rms(i) < .025: i += n       # the silence
w['start'] = round(i / sr, 3); json.dump(W, open(V + 'words.json', 'w'), indent=1); print('shot starts', w['start'])
