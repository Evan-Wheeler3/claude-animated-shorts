import json, os, sys, time, torch, torchaudio
from chatterbox.tts import ChatterboxTTS
S = sys.argv[1]; out = f'{S}/voicetest/chatterbox'; os.makedirs(out, exist_ok=True)
lines = json.load(open(f'{S}/voicetest/lines.json')); ref = f'{S}/voicetest/ref.wav'
torch.set_num_threads(os.cpu_count() or 4)
m = ChatterboxTTS.from_pretrained(device='cpu')
for k, txt in lines.items():
    for tag, ex, cfg in [('calm', .5, .5), ('lively', .8, .35)]:
        torch.manual_seed(1000); t0 = time.time()
        w = m.generate(txt, audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg)
        torchaudio.save(f'{out}/{k}_{tag}.wav', w, m.sr); print(k, tag, f'{time.time()-t0:.0f}s', flush=True)
