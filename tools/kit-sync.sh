#!/usr/bin/env bash
# Push improvements made to a story's look kit back into the shared template, so the NEXT video starts with them
# (owner 2026-12-03: "make sure all changes are skills that roll over to the next video, not edits to old stills").
# Usage: bash tools/kit-sync.sh <story-id> [file.ts ...]   (default: every kit file the story has)
# Only the import paths differ between a story kit and the template kit; this rewrites them and shows the diff first.
set -euo pipefail
cd "$(dirname "$0")/.."
s=${1:?story id}; shift || true
K=videos/$s/remotion/src/kit; T=templates/holdup/remotion/src/kit
files=${*:-$(cd $K && ls *.ts)}
for f in $files; do
  tmp=$(mktemp); sed 's#\.\./\.\./\.\./\.\./\.\./templates/bridge/#../../../../bridge/#g' "$K/$f" > "$tmp"
  if ! diff -q "$T/$f" "$tmp" >/dev/null 2>&1; then echo "== $f"; diff "$T/$f" "$tmp" | grep '^[<>]' | head -20 || true; cp "$tmp" "$T/$f"; fi
  rm -f "$tmp"
done
echo "Template kit updated. Re-run type checks in templates/holdup/remotion before committing."
