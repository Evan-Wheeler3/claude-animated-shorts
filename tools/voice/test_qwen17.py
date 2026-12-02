import json, os, sys, time, numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
from huggingface_hub import snapshot_download
S = sys.argv[1]; out = f'{S}/voicetest/qwen1.7b'; os.makedirs(out, exist_ok=True)
lines = json.load(open(f'{S}/voicetest/lines.json'))
REF_TEXT = "Your neighbor Phil keeps breaking into your house to use your bathroom. And worst of all, he never flushes."
y, sr = sf.read(f'{S}/phil_voice.wav', dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
ref = f'{S}/voicetest/ref.wav'; sf.write(ref, y[:int(6.6 * sr)], sr)
torch.set_num_threads(os.cpu_count() or 4)
path = snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-Base')
m = Qwen3TTSModel.from_pretrained(path, device_map='cpu', dtype=torch.float32)
prompt = m.create_voice_clone_prompt(ref_audio=ref, ref_text=REF_TEXT)
for k, txt in lines.items():
    for t in range(2):
        torch.manual_seed(1000 + t); t0 = time.time()
        w, sr2 = m.generate_voice_clone(text=txt, language='English', voice_clone_prompt=prompt)
        sf.write(f'{out}/{k}_t{t}.wav', np.asarray(w[0], dtype=np.float32).reshape(-1), sr2); print(k, t, f'{time.time()-t0:.0f}s', flush=True)
