#!/usr/bin/env bash
# LOCKED STYLE check (STYLE-LOCK.md, owner 2026-12-03: "written in stone"). Run before Gate B:
#   bash tools/check-style.sh <story-id>      -> STYLE LOCK: PASS / FAIL with reasons
# Fails when the story's kit has drifted from the shared template kit (push improvements back with tools/kit-sync.sh
# first), or when story code switches a locked feature off.
set -uo pipefail
cd "$(dirname "$0")/.."
s=${1:?story id}; R=videos/$s/remotion/src; K=$R/kit; T=templates/holdup/remotion/src/kit; fail=0
bad() { echo "FAIL: $*"; fail=1; }
[ -d "$K" ] || { echo "FAIL: no kit at $K (start every story from the shared kit)"; exit 1; }
for f in "$T"/*.ts; do b=$(basename "$f")
  if [ ! -f "$K/$b" ]; then case $b in cards.ts|costume.ts|world.ts|look.ts) bad "core look file missing: kit/$b";; esac; continue; fi   # other kit files (fx, ice, water ...) are optional
  sed 's#\.\./\.\./\.\./\.\./\.\./templates/bridge/#../../../../bridge/#g' "$K/$b" | diff -q "$f" - >/dev/null || bad "kit/$b differs from the template (run tools/kit-sync.sh $s if the change is an improvement, else restore it)"
done
code=$(ls "$R"/*.tsx "$R"/*.ts 2>/dev/null)
grep -n "hand: *false" $code && bad "hand-drawn ink switched off (hand: false)"
grep -n "v3: *false" $code && bad "post look v3 switched off (v3: false)"
grep -nE "LOOK3 *= *false" $code && bad "LOOK3 = false"
grep -nE "HAND\.on *= *false" $code && bad "HAND.on forced off"
grep -nE "shadedFill|gradFill" $code | grep -v "^\s*//" && bad "painted shading in story code (shading must come from the scene: card.light())"
grep -nE "new Card\(" $code >/dev/null && ! grep -qE "\.light\(" $code && bad "character cards are not lit (call card.light())"
grep -qE "refStyle\(" $code || bad "characters not built with refStyle()"
grep -qE "makePost\(" $code || bad "no makePost() (post chain missing)"
[ $fail = 0 ] && echo "STYLE LOCK: PASS ($s)" || { echo "STYLE LOCK: FAIL ($s): see STYLE-LOCK.md"; exit 1; }
