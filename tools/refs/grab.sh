#!/usr/bin/env bash
# Grab reference Shorts on the Mac (YouTube blocks the cloud) and push a small study pack for Claude to analyse.
# Usage (from anywhere):  bash tools/refs/grab.sh URL [URL ...]
# Motion study (12 fps frames too):  MOTION=1 bash tools/refs/grab.sh URL [URL ...]
# Detail study (1 sharp 720 px still per second too):  DETAIL=1 (combine: MOTION=1 DETAIL=1)
# Per video it pushes refs/<id>/: info.json (title, channel, views, likes, length, date), frames/ (2 per second, 360 px
# wide), audio.m4a (for transcription), cuts.txt (scene-change times). The full video is NOT pushed (it stays in
# ~/Downloads/holdup-refs). Needs: brew install yt-dlp ffmpeg deno (deno solves YouTube's download check; without it: HTTP 403).
# If a video still gets 403, it retries with your browser's YouTube login (BROWSER=chrome by default; safari/firefox work too).
set -euo pipefail
cd "$(dirname "$0")/../.."
[ $# -gt 0 ] || { echo "Give one or more Short URLs."; exit 1; }
command -v yt-dlp >/dev/null && brew upgrade -q yt-dlp 2>/dev/null || brew install yt-dlp
command -v deno >/dev/null || brew install deno
BROWSER=${BROWSER:-chrome}; FAILED=""
command -v ffmpeg >/dev/null || brew install ffmpeg
BR=claude/keen-brown-kfp2nk
git fetch -q origin $BR && git checkout -q $BR && git pull -q --ff-only
VID=~/Downloads/holdup-refs; mkdir -p "$VID"
for url in "$@"; do
  id=$(yt-dlp --print id "$url" 2>/dev/null | head -1) || { echo "SKIP (could not read): $url"; continue; }
  out=refs/$id; rm -rf "$out"; mkdir -p "$out/frames"
  echo "== $id"
  get() { yt-dlp -q --no-warnings "$@" -f "bv*[height<=1280]+ba/b" --merge-output-format mp4 -o "$VID/$id.mp4" "$url"; }
  get || { echo "   retrying with $BROWSER login cookies..."; get --cookies-from-browser "$BROWSER"; } || { echo "   FAILED: $url"; FAILED="$FAILED $url"; rm -rf "$out"; continue; }
  yt-dlp -q --no-warnings --skip-download --print-to-file \
    '{"id":"%(id)s","title":%(title)j,"channel":%(channel)j,"views":%(view_count)s,"likes":%(like_count|null)s,"comments":%(comment_count|null)s,"duration":%(duration)s,"upload_date":"%(upload_date)s","url":"%(webpage_url)s"}' \
    "$out/info.json" "$url"
  ffmpeg -v error -y -i "$VID/$id.mp4" -vf "fps=2,scale=360:-2" -q:v 4 "$out/frames/f%04d.jpg"
  # MOTION=1: also 12 frames per second (270 px wide) so Claude can measure timing, easing and character movement
  if [ "${MOTION:-0}" = 1 ]; then mkdir -p "$out/motion"; ffmpeg -v error -y -i "$VID/$id.mp4" -vf "fps=12,scale=270:-2" -q:v 6 "$out/motion/m%04d.jpg"; fi
  # DETAIL=1: one sharp 720 px still per second, to judge set size, asset detail and character size in frame
  if [ "${DETAIL:-0}" = 1 ]; then mkdir -p "$out/detail"; ffmpeg -v error -y -i "$VID/$id.mp4" -vf "fps=1,scale=720:-2" -q:v 3 "$out/detail/d%03d.jpg"; fi
  ffmpeg -v error -y -i "$VID/$id.mp4" -vn -c:a aac -b:a 64k -ac 1 "$out/audio.m4a"
  ffmpeg -v info -i "$VID/$id.mp4" -vf "select='gt(scene,0.3)',showinfo" -f null - 2>&1 \
    | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 > "$out/cuts.txt" || true
  echo "   $(ls "$out/frames" | wc -l | tr -d ' ') frames, $(wc -l < "$out/cuts.txt" | tr -d ' ') cuts"
done
if [ -n "$FAILED" ]; then echo "Could not download:$FAILED"; fi
[ -d refs ] || exit 1
git add -f refs
git commit -q -m "Reference shorts for style study: $(ls refs | tr '\n' ' ')" || { echo "Nothing new to push."; exit 0; }
for try in 1 2 3; do git push -q && { echo "Pushed. Tell Claude: refs sent."; exit 0; }; echo "push failed (try $try), retrying..."; sleep 5; done
echo "Could not push; run 'git status' in $(pwd) and send Claude a screenshot."; exit 1
