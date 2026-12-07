# Render requests

Pushing a JSON file here starts `.github/workflows/render.yml` (the GitHub render farm): up to 20 machines render slices of the
Short in parallel, then one joins them, adds `videos/<story>/audio/mix.m4a`, and publishes `render-<story>` on the
repo's Releases page (full-size + 720p). Free on this public repo.

```json
{"story": "orange-freeze", "composition": "OrangeShort", "slices": 20}
```
Optional: "width", "height" (default 1440 x 2560), "reuse_run" + "parts" (retry only the broken frames: parts in frame order, each {"reuse": "slice-07"} from that earlier run, whose artifacts last 3 days, or {"a": first, "b": last} to render now), "timeout_ms" (per-frame limit, default 900000; was a fixed 300000 until 2026-12-07, which heavy frames such as golf-dents' multi-camera manga panels exceeded on the farm's software GL). From the phone: GitHub app -> Actions -> "Render a Short" -> Run workflow.

## If nothing starts (2026-12-02)
This repo is a **fork**, and GitHub can switch workflows off on forks: then pushes start no run and a dispatch answers
"Actions has been disabled for this repository", even with Settings -> Actions -> "Allow all actions" checked. Fix: the
repo's **Actions tab** -> "I understand my workflows, go ahead and enable them" (or "Enable workflow" on Render a Short).
Then start it by dispatch: `gh api -X POST repos/Evan-Wheeler3/claude-animated-shorts/actions/workflows/render.yml/dispatches -f ref=<branch> -f 'inputs[story]=<id>' -f 'inputs[composition]=<Comp>'`.
Since 2026-12-02 a pushed request file has not started a run (twice); dispatch is the reliable trigger. Keep pushing the
request file anyway as the record of what was rendered.
