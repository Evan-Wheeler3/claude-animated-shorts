# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 45-60 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a march score and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `PRODUCTION-PIPELINE.md` | Hold Up workflow: roles (owner / Claude / Codex), approval gates, pacing targets. Wins over other docs |
| `AGENTS.md`, `ASSET-BRIEF-TEMPLATE.md` | Codex's asset-only instructions and the brief Claude writes for it |
| `tools/check-assets.mjs` | Checks delivered GLBs: size in metres, pivot, axes, triangle budget, material names, licence, moving parts (count, hinge edge, rest pose, opening direction), tiling length |
| `asset-library/` | Shared Hold Up models, manifests, build source, and kit backlog |
| `tools/check-pacing.py` | Checks an animatic's timing: voice start, words/s, pauses, how often the picture changes |
| `tools/voice/` | Narration: Kokoro TTS with emphasis (`gen_voice.py`), word timing (`align.py`), emphasis lift (`emph_gain.py`), per-line mishearing check (`check_lines.py`) |
| `templates/holdup/` | Starter kit for every new story: Remotion project with the look kit, asset preview for Codex, model probe, music template, Mac render script |
| `templates/bridge/` | The full source of the bridge short: world, characters, ink, lens blur, grade, story/camera |
| `templates/audio/` | The synthesized sound: SFX, march music, the mix with ducking and loudness |
| `templates/scripts/` | Stills, side-by-side sheets, shot merge and frame-by-frame QA helpers |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Eight measured reports: motion, editing, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. You need [Remotion](https://www.remotion.dev/) with `@remotion/three`, plus Node, Python 3 and ffmpeg.
3. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then voice, then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 2K render and sound mix.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` (~1.3 GB) into the temp folder.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
