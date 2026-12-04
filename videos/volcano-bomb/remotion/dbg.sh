#!/bin/bash
# usage: ./dbg.sh out.png '{"t":15,"f":"T","p":[..],"l":[..],"fov":50}' [scale]   (debug camera at any time; bundle once per edit via BUNDLE)
cd "$(dirname "$0")"; B=${BUNDLE:-/tmp/vb-bundle}
[ -n "$REBUNDLE" ] && { npx remotion bundle src/index.ts --out-dir "$B" --log=error 2>&1 | grep -iE "error" && echo "BUNDLE FAILED: stills would show old code" && exit 1; }
npx remotion still "$B" VolcanoDebug "$1" --props="{\"cam\":$2}" --scale=${3:-.4} --timeout=180000 --log=error 2>&1 | grep -iE "error|exception" | head -3
