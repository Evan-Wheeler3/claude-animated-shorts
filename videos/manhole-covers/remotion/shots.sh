#!/bin/bash
# usage: ./shots.sh <outdir> <scale> t1 t2 ...   (stills of ManholeShort at times in seconds; bundles once)
cd "$(dirname "$0")"; out=$1; sc=$2; shift 2; mkdir -p "$out"; B=${BUNDLE:-/tmp/mh-bundle}
[ -z "$NOBUNDLE" ] && { npx remotion bundle src/index.ts --out-dir "$B" --log=error >/dev/null 2>&1 || { npx remotion bundle src/index.ts --out-dir "$B" 2>&1 | grep -iE "error" | head; exit 1; }; }
for s in "$@"; do f=$(python3 -c "print(round($s*30))"); npx remotion still "$B" ManholeShort "$out/t$s.png" --frame=$f --scale=$sc --timeout=240000 --log=error 2>&1 | grep -iE "error|exception" | head -3; done
