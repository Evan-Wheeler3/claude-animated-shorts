#!/bin/bash
# usage: ./facecheck.sh <outdir> t0 t1 step   -> renders BatDebug with the face-overlap check, lists frames where a bat crosses a face
cd "$(dirname "$0")"; out=$1; mkdir -p "$out"; B=${BUNDLE:-/tmp/bc-bundle}
for s in $(python3 -c "import numpy as np; print(' '.join(f'{x:.2f}' for x in np.arange($2,$3,$4)))"); do
  npx remotion still "$B" BatDebug "$out/c$s.png" --props="{\"cam\":{\"t\":$s,\"check\":true}}" --scale=.25 --timeout=240000 --log=error >/dev/null 2>&1
  python3 -c "from PIL import Image; im=Image.open('$out/c$s.png').convert('RGB').crop((5,10,200,35)); px=list(im.getdata()); ok=sum(1 for p in px if p[1]>200 and p[0]<90 and p[2]<120); print('$s', 'ok' if ok>20 else 'HIT')"; done
