# Global camera motion between consecutive 12 fps frames (captions masked). Prints per-0.5s summary.
# usage: motion.py refs/<id>  -> writes <S>/<id>.motion.json
import sys, glob, json, os, cv2, numpy as np
d = sys.argv[1]; fs = sorted(glob.glob(d + '/motion/*.jpg')); FPS = 12
orb = cv2.ORB_create(800); bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
def feat(f):
    g = cv2.imread(f, 0); h, w = g.shape; m = np.full_like(g, 255); m[int(.62*h):int(.80*h), :] = 0
    return orb.detectAndCompute(g, m), g
cuts = [float(x) for x in open(d + '/cuts.txt').read().split()]
out = []; (k0, d0), g0 = feat(fs[0]); h, w = g0.shape
for i in range(1, len(fs)):
    (k1, d1), g1 = feat(fs[i]); r = {'t': round(i / FPS, 3)}
    diff = float(np.abs(g1.astype(int) - g0.astype(int)).mean()); r['diff'] = round(diff, 1)
    if d0 is not None and d1 is not None and len(k0) > 20 and len(k1) > 20:
        ms = bf.match(d0, d1)
        if len(ms) >= 15:
            p0 = np.float32([k0[m.queryIdx].pt for m in ms]); p1 = np.float32([k1[m.trainIdx].pt for m in ms])
            A, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=3)
            if A is not None and inl.sum() >= 12:
                s = float(np.hypot(A[0, 0], A[1, 0])); r.update(dx=round(float(A[0, 2] + (A[0, 0] - 1) * w / 2 + A[0, 1] * h / 2) / w * 100, 2),
                    dy=round(float(A[1, 2] + A[1, 0] * w / 2 + (A[1, 1] - 1) * h / 2) / h * 100, 2), zoom=round((s - 1) * 100, 2),
                    rot=round(float(np.degrees(np.arctan2(A[1, 0], A[0, 0]))), 2), inl=int(inl.sum()))
    out.append(r); (k0, d0), g0 = (k1, d1), g1
json.dump({'cuts': cuts, 'frames': out}, open(os.environ['S'] + '/' + os.path.basename(d.rstrip('/')) + '.motion.json', 'w'))
# summary per 0.5 s: mean |motion| as % of frame per second
print(os.path.basename(d), 'cuts', cuts)
for b in range(0, len(out), 6):
    seg = out[b:b + 6]; ok = [x for x in seg if 'dx' in x]
    if not ok: print(f"{seg[0]['t']:5.1f}s  ?? diff {np.mean([x['diff'] for x in seg]):.0f}"); continue
    sp = np.mean([np.hypot(x['dx'], x['dy']) for x in ok]) * FPS; zm = np.mean([x['zoom'] for x in ok]) * FPS; rt = np.mean([x['rot'] for x in ok]) * FPS
    big = max(x['diff'] for x in seg)
    print(f"{seg[0]['t']:5.1f}s  pan {sp:5.1f}%/s  zoom {zm:+5.1f}%/s  rot {rt:+4.1f}deg/s  maxdiff {big:3.0f}")
