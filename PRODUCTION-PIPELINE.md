# Hold Up — Production pipeline (source of truth)

This file wins when another doc disagrees. `SKILL.md` stays the authority on *how* to render the look
(code, look values, gotchas). This file decides *who* does what, *in what order*, and *what must be approved*.
Lessons behind every rule here: `videos/vasa-warship/RETRO.md`.

## Roles
| Who | Owns | Never does |
|---|---|---|
| **Owner** | Ideas, every approval gate, merges, publishing, final say on claims and hooks | — |
| **Claude** | Planning, research, script, voice, shot list, asset brief + Codex prompts, asset acceptance, look, characters, water/effects, camera, animation, editing, music, QA | Approve its own work on the owner's behalf |
| **Codex** | Every 3D prop, set piece and background kit in the asset brief, as GLBs that pass `tools/check-assets.mjs` **and** its own `tools/asset-preview` stills | Characters, water/effects, scene code, edits outside `videos/<story-id>/assets/` |

Codex starts the moment the script is approved and works **in parallel** with Claude's voice, look and blocking
work. The more of the world Codex builds (props, ships, buildings, terrain pieces, interiors), the less Claude has
to fake with boxes.

## Rendering rules
- **Cloud (no GPU):** stills and short proofs (≤5 s) only. A still takes seconds; a full low-res render takes ~45 min.
- **Full renders** (animatic proof and final) run on the owner's Mac: `bash videos/<story-id>/run_mac.sh [--proof]`.
  If the owner asks for a cloud render, run it in the background with progress logging on.
- Never render while assets or narration are still changing.

## Stages and gates
Four owner **GATES**. Each is a stop: nothing after it starts until the owner says so in their own words.

### 0. Preflight (Claude, before any work)
- The environment can fetch a source page (e.g. the museum or Wikipedia). If not, ask for network access first.
- The story's Remotion project is copied from `templates/holdup/` (look kit, cards, effects, music, voice tools).
- **Read `videos/LEARNING-LOG.md` → "Guidance for the next video"** (updated every morning from the channel's own
  YouTube data). Apply it when pitching, writing and pacing; when the story tests one of its points, record that as
  `test_variable` in `STORY.md`. Guidance never overrides this file or an owner decision; if they conflict, say so.
- **Hold Up Studio** (the owner's platform, MCP server `holdup`): call `start_production` and follow the rules,
  experiments and findings it returns (if they conflict with this file, flag it to the owner; don't pick silently).
  Then `register_video` with `story_dir: videos/<story-id>` (re-run it after the script changes).
  The platform runs on the owner's Mac, so these tools exist only in Claude Code there. In a cloud session they
  are absent: say so once in the handoff and carry on; nothing in the pipeline depends on them.

### 1. Plan + research (Claude + owner)
Pitch, then sourced research. Propose the **boldest hook that can be defended**. Flag any risky claim once, plainly;
the owner decides. Owner decisions on unverified claims are recorded in the fact table as `UNVERIFIED: owner decision`.

### 2. Script, heard aloud → **GATE A: script approved**
Claude writes and commits to `videos/<story-id>/`:
- `STORY.md` (sourced fact table), `SCRIPT.md`, `voice/SCRIPT-emphasis.md` (same lines, `*stressed*` words)
- narration in the chosen voice + a first music bed: `voice/voice-and-music-preview.mp3`
  (`tools/voice/gen_voice.py`, `align.py`, `emph_gain.py`, `check_lines.py` must pass, `templates/holdup/music.py`)
- `SHOTLIST.md`: every line attached to its pictures, ~2 per sentence
- `ASSET-BRIEF.md` + `CODEX-PROMPT.md` (moving parts, sizes, rest poses: see the template)

The owner approves by **listening**, not just reading. Narration rules: `SHORTS-STORYTELLING.md`.
Right after approval: merge the package to `main`, then the owner sends `CODEX-PROMPT.md`.

### 3. Look stills → **GATE B: look approved** (Codex works in parallel)
Claude builds the world with the look kit and renders **six key stills in the final look** (hook frame, hero wide,
character medium, interior/secondary set, the big effect beat, payoff). Codex assets still in flight may appear as
labelled stand-ins. Before building any camera, run `templates/holdup/probe-ship.mjs` (or equivalent) on hero
models: deck heights, mast positions, hull width, part positions. The owner approves colour, water, backgrounds,
characters and mood here, from stills.

### 4. Assets (Codex → Claude): no owner gate
1. Codex delivers on `codex/<story-id>`: GLBs, `assets.json`, checker PASS, `asset-preview` stills it has looked at,
   and the reply template in `AGENTS.md` (branch, SHA, checker output, per-asset notes).
2. Claude merges, re-runs the checker, renders each asset in the scene, and accepts or sends back specific notes.

### 5. Animatic → **GATE C: pacing approved**
Block every shot at final timing in the approved look (word anchors in `remotion/src/anchors.json`). Before the owner
sees anything, Claude:
- renders **one still per shot** as a contact sheet and reviews every frame (blocked subjects, off-frame characters,
  effects under water, empty frames);
- runs `python3 tools/check-pacing.py voice/words.json shots.json --voice voice/voice.wav`.
The owner watches the proof (`run_mac.sh --proof` on the Mac).

### 6. Final → **GATE D: final approved**
Character acting, effects polish, music + mix, `run_mac.sh` final render on the Mac, `short_qa.py`.
Never upload anywhere without the owner's explicit go-ahead.

**Publishing (Hold Up Studio).** The final `run_mac.sh` render registers itself with the platform
(`templates/holdup/holdup_register.sh`; it skips with a notice if the platform isn't running). After GATE D, Claude
calls `request_video_approval` with YouTube `title` (≤100 chars), `description`, `hashtags`, and `publish_at` only
if the owner named a time. The owner gets a review email and replies **APPROVE / HOLD / REJECT / REVISE** with the
code; only an APPROVE reply publishes. Claude never uploads to YouTube directly and never calls
`schedule_approved_video` without the owner asking. A new render after approval supersedes it (new email needed).

### 7. Retrospective (Claude)
`videos/<story-id>/RETRO.md`. Every lesson becomes a rule, template field or check in this repo, not just prose.
Fill the story's row in `videos/LEARNING-LOG.md` → "Per-video production notes" (hook line, voice, captions, what was
tested). The data table and findings in that file update themselves daily; don't edit the generated table.
Once the video has been live ~48 h, read its numbers from Hold Up Studio (`get_analytics`, `get_retention`) and note
in the RETRO where viewers left relative to the shot list. Record findings with `record_observation`; rule changes
go through `propose_rule_change` (the owner approves them).

## Pacing (defaults, not quotas)
Numbers from `references/reports/editing.md`:
- **Runtime 45-60 s.** A soft target: the story decides. Never pad, never cut a beat the story needs, never squeeze clarity.
- Voice starts within 0.2 s and runs at 3.5-4.0 words/s. No pause over ~0.45 s unless it's a planned beat. The video ends on the last word.
- A new picture every ~1.5-2.5 s: every sentence gets one, most get two.
- No single picture held over ~4.5 s unless it's a continuous reveal or a named comic/suspense hold.
- Every visual payoff lands 0-3 frames before its word.

## Settled rules
- **Length:** 45-60 s (the reference channel runs 55-78 s, median 60.5 s; see `research/vasa/`). ~165-220 words.
- **Holds:** the camera never fully freezes for 4+ frames; a hold is a slow creeping push. Freeze frames only as named comic beats.
- **Characters** are our 2D toon cards (`toon.ts`), with contact shadows. Codex never builds characters.
- **No captions or labels,** English, one steady narrator (currently `am_puck`, Kokoro), subtle original music under the voice, -14 LUFS.

## Branches
- Claude: one story branch. Codex: `codex/<story-id>`, touching only `videos/<story-id>/assets/`.
- The story package is on `main` before Codex starts. Every handoff names a branch and a commit SHA.
- The owner merges to main.

## Honesty rules (all agents)
- Never say a render, test or commit happened unless it did. Show the file or the output.
- "Checker passes" means mechanics are OK, not that the asset looks good.
- If blocked, say exactly what is missing and stop.
