import json, sys, numpy as np
FPS = 12
for id in sys.argv[2:]:
    M = json.load(open(f"{sys.argv[1]}/{id}.motion.json")); fr = M['frames']
    sp = []
    for x in fr:
        if 'dx' in x: sp.append((np.hypot(x['dx'], x['dy']) + abs(x['zoom']) * .5 + abs(x['rot']) * .3) * FPS)
        else: sp.append(np.nan)
    sp = np.array(sp); sp = np.where(np.isnan(sp), 60, sp)
    sm = np.convolve(sp, np.ones(3) / 3, 'same'); mov = sm > 12          # >12 %/s = camera clearly moving
    segs = []; s0 = 0
    for i in range(1, len(mov) + 1):
        if i == len(mov) or mov[i] != mov[s0]: segs.append((bool(mov[s0]), s0 / FPS, i / FPS)); s0 = i
    # merge blips < 0.25 s
    out = []
    for m, a, b in segs:
        if out and (b - a < .25 or out[-1][0] == m): out[-1] = (out[-1][0], out[-1][1], b)
        else: out.append((m, a, b))
    moves = [b - a for m, a, b in out if m]; holds = [b - a for m, a, b in out if not m]
    dur = len(fr) / FPS
    print(f"{id}: {dur:.0f}s  cuts {len(M['cuts'])}  moves {len(moves)} (median {np.median(moves):.2f}s, {sum(moves)/dur*100:.0f}% of time)  holds {len(holds)} (median {np.median(holds):.2f}s, p80 {np.percentile(holds,80):.2f}s, max {max(holds):.1f}s)  -> a new framing every {dur/len(moves):.1f}s")
