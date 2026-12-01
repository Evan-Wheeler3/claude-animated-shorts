#!/usr/bin/env bash
# Register a story + its FINAL render with Hold Up Studio (the platform running on the owner's Mac).
#   bash templates/holdup/holdup_register.sh <videos/story-id> <final.mp4>
# Called automatically at the end of run_mac.sh (final renders only). It never fails the render:
# if the platform isn't installed or isn't running, it prints a notice and exits 0.
# It only registers the story and uploads the render (the platform extracts frames/thumbnail/clips).
# It does NOT ask for approval and never publishes: Claude calls `request_video_approval` after GATE D,
# and publishing happens only after the owner replies APPROVE to the review email.
# Settings (optional): HOLDUP_REPO (default ~/HoldUp/Holdup), HOLDUP_ENV (default $HOLDUP_REPO/secrets/holdup-mcp.env,
# a file with HOLDUP_API_URL and HOLDUP_API_TOKEN; it is created when the platform is connected, never committed).
set -uo pipefail
STORY_DIR=${1:?usage: holdup_register.sh <videos/story-id> <final.mp4>}
RENDER=${2:?usage: holdup_register.sh <videos/story-id> <final.mp4>}
HOLDUP_REPO=${HOLDUP_REPO:-$HOME/HoldUp/Holdup}
HOLDUP_ENV=${HOLDUP_ENV:-$HOLDUP_REPO/secrets/holdup-mcp.env}
TSX=$HOLDUP_REPO/packages/mcp/node_modules/.bin/tsx
skip() { echo "Hold Up Studio: skipped ($*). The render is fine; register later with: bash templates/holdup/holdup_register.sh $STORY_DIR $RENDER"; exit 0; }

[ -f "$RENDER" ] || skip "render not found: $RENDER"
[ -x "$TSX" ] || skip "platform not installed at $HOLDUP_REPO"
[ -f "$HOLDUP_ENV" ] || skip "no platform token file at $HOLDUP_ENV"
set -a; source "$HOLDUP_ENV"; set +a
curl -fsS -m 5 "${HOLDUP_API_URL:-http://localhost:8787}/api/health" >/dev/null 2>&1 || skip "platform not running at ${HOLDUP_API_URL:-http://localhost:8787}"

STORY_ABS=$(cd "$STORY_DIR" && pwd)
RENDER_ABS=$(cd "$(dirname "$RENDER")" && pwd)/$(basename "$RENDER")
if "$TSX" "$HOLDUP_REPO/packages/mcp/src/register-cli.ts" "$STORY_ABS" --render "$RENDER_ABS"; then
  echo "Hold Up Studio: registered. Next (Claude, after GATE D): request_video_approval with title/description/hashtags."
else
  skip "registration failed (see the message above)"
fi
