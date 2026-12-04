"""Narrator voice (owner-approved 2026-12-04): Qwen3-TTS 1.7B Base clone of the OWNER'S OWN voice.

Reference: 12.24 s of the owner's "Would You Upload Your Brain" take, from 12.42 s ("Problem is, it would still get
old ... unless someone trips over the power cable."). It is the owner's real voice, so it is NOT committed to this
public repo unless the owner says so. Make it from the owner's upload with:
    ffmpeg -ss 12.42 -t 12.24 -i <Would_You_Upload_Your_Brain.mp3> -ac 1 -ar 24000 \
      -af "highpass=f=85,afade=t=in:d=0.03,areverse,afade=t=in:d=0.08,areverse" owner_ref.wav
(-ss BEFORE -i: with -ss after -i the fades use the source clock and silence the clip. A silent reference makes the
model invent a voice, which is how two bad samples happened on 2026-12-04. This script refuses a quiet reference.)

Step 1 (takes): OWNER_REF=owner_ref.wav python3 tools/voice/gen_voice_owner.py takes videos/<id> [n=3]
Step 2 (pick):  OWNER_REF=owner_ref.wav python3 tools/voice/gen_voice_owner.py pick  videos/<id>
  -> videos/<id>/voice/voice.wav + lines.json (same format as gen_voice_b.py, so align.py etc. work unchanged).
Picking, per line: (1) whisper hears the script (<= 1 word off), (2) median pitch within 1.5 semitones of the
reference (takes that drift away from the owner's voice are dropped: never pick for liveliness alone), (3) the most
pitch movement among those. Lines come from voice/SCRIPT-emphasis.md (`Lnn text`, *emphasis* marks are stripped).
"""
import glob, json, os, re, sys, time
import numpy as np, soundfile as sf

REF = os.environ.get("OWNER_REF", os.path.join(os.path.dirname(os.path.abspath(__file__)), "owner_ref.wav"))
REF_TEXT = ("Problem is, it would still get old. So some scientists want to skip the jar. Every memory you have is just "
            "a pattern of connections. Copy that pattern into a computer, and you'd technically be immortal. Well, "
            "unless someone trips over the power cable.")
GAP = 0.12


def lines(story):
    out = []
    for raw in open(os.path.join(story, "voice", "SCRIPT-emphasis.md")):
        m = re.match(r"(L\d\d) (.+)", raw.strip())
        if m:
            words = m.group(2).split()
            out.append({"line": m.group(1), "text": m.group(2).replace("*", ""),
                        "emph": [i for i, w in enumerate(words) if w.strip(".,!?\"'").startswith("*")]})
    return out


def norm(t):
    return re.sub(r"[^a-z0-9 ]", " ", t.lower().replace("-", " ").replace("'", "")).split()


def f0(x, sr):
    x = x / (np.abs(x).max() + 1e-9) * .8
    out, n = [], int(.04 * sr)
    for i in range(0, len(x) - n, n // 2):
        f = x[i:i + n]
        if np.sqrt((f ** 2).mean()) < .02:
            continue
        c = np.correlate(f, f, "full")[n - 1:]
        lo, hi = int(sr / 400), int(sr / 60)
        k = lo + np.argmax(c[lo:hi])
        if c[k] > .4 * c[0]:
            out.append(sr / k)
    return np.array(out)


story = sys.argv[2].rstrip("/")
ref, rsr = sf.read(REF, dtype="float32")
assert np.abs(ref).max() > .05, f"reference {REF} is (nearly) silent: re-cut it (see the docstring)"
tdir = os.path.join(story, "voice", "takes_owner")

if sys.argv[1] == "takes":
    import torch
    from qwen_tts import Qwen3TTSModel
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 3
    os.makedirs(tdir, exist_ok=True)
    torch.set_num_threads(os.cpu_count() or 4)
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.float32)
    prompt = m.create_voice_clone_prompt(ref_audio=REF, ref_text=REF_TEXT)
    only = set(os.environ.get("LINES", "").split(",")) - {""}
    for L in lines(story):
        if only and L["line"] not in only:
            continue
        for k in range(n):
            torch.manual_seed(int(os.environ.get("SEED0", 3000)) + k)
            t0 = time.time()
            w, sr = m.generate_voice_clone(text=L["text"], language="English", voice_clone_prompt=prompt)
            sf.write(os.path.join(tdir, f"{L['line']}_t{k + int(os.environ.get('K0', 0))}.wav"), np.asarray(w[0], dtype=np.float32).reshape(-1), sr)
            print(L["line"], k, round(time.time() - t0, 1), "s", flush=True)

elif sys.argv[1] == "pick":
    from scipy.signal import resample_poly
    from faster_whisper import WhisperModel
    ref_f0 = np.median(f0(ref, rsr))
    wm = WhisperModel("medium.en", device="cpu", compute_type="int8")
    pieces, meta, cur, sr = [], [], 0.0, 24000
    for L in lines(story):
        best = None
        for f in sorted(glob.glob(os.path.join(tdir, f"{L['line']}_t*.wav"))):
            a, sr = sf.read(f, dtype="float32")
            segs, _ = wm.transcribe(resample_poly(a, 16000, sr).astype(np.float32), language="en", word_timestamps=True)
            ws = [w for s in segs for w in s.words]
            # the model sometimes speaks the end of the reference first: drop everything up to "cable"
            k = next((i + 1 for i, w in enumerate(ws) if w.word.strip(" .,!").lower() == "cable"), 0)
            st = (ws[k - 1].end + ws[k].start) / 2 if 0 < k < len(ws) else 0
            b = a[int(st * sr):]
            nz = np.where(np.abs(b) > .01)[0]
            if not len(nz):
                continue
            b = b[max(0, nz[0] - int(.02 * sr)): nz[-1] + int(.06 * sr)]
            want, got = norm(L["text"]), norm(" ".join(w.word for w in ws[k:]))
            miss = sum(x != y for x, y in zip(want, got)) + abs(len(want) - len(got))
            p = f0(b, sr)
            off = abs(12 * np.log2(np.median(p) / ref_f0)) if len(p) > 10 else 99
            live = float(np.std(12 * np.log2(p / np.median(p)))) if len(p) > 10 else 0
            print(L["line"], os.path.basename(f), "miss", miss, "off-voice st", round(off, 2), "range", round(live, 2))
            score = (miss > 1, off > 1.5, off if off > 1.5 else 0, -live)   # all off-voice: the closest to the owner, not the liveliest
            if best is None or score < best[0]:
                best = (score, b, f, miss, off)
        (_, b, f, miss, off) = best
        print("PICK", L["line"], os.path.basename(f), "miss", miss, "off", round(off, 2), flush=True)
        meta.append({**L, "start": round(cur, 3), "end": round(cur + len(b) / sr, 3), "take": os.path.basename(f), "heard_miss": miss})
        pieces += [b, np.zeros(int(GAP * sr), np.float32)]
        cur += len(b) / sr + GAP
    v = np.concatenate(pieces)
    v = v / np.abs(v).max() * .89
    sf.write(os.path.join(story, "voice", "voice.wav"), v, sr, subtype="PCM_16")
    json.dump(meta, open(os.path.join(story, "voice", "lines.json"), "w"), indent=1)
    print("voice.wav", round(len(v) / sr, 2), "s")
