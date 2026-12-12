#!/bin/bash
# usage: ./shots.sh <outdir> <scale> t1 t2 ...   (stills of SidewalkShort at times in seconds; bundles once)
cd "$(dirname "$0")"; out=$1; sc=$2; shift 2; mkdir -p "$out"; B=${BUNDLE:-/tmp/sw-bundle}
[ -z "$NOBUNDLE" ] && { npx remotion bundle src/index.ts --out-dir "$B" --log=error >/dev/null 2>&1 || { npx remotion bundle src/index.ts --out-dir "$B" 2>&1 | grep -iE "error" | head; exit 1; }; }
for s in "$@"; do f=$(python3 -c "print(round($s*30))"); for try in 1 2 3 4; do npx remotion still "$B" SidewalkShort "$out/t$s.png" --frame=$f --scale=$sc --timeout=240000 --log=error 2>&1 | grep -iE "error|exception" | head -3
  python3 -c "from PIL import Image,ImageStat; import sys; im=Image.open('$out/t$s.png').convert('L'); w,h=im.size; sys.exit(0 if ImageStat.Stat(im.crop((0,0,w,h//2))).mean[0]>4 else 1)" && break; echo "t$s black, retry $try"; done; done
