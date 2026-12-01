# Render requests

Pushing a JSON file here starts `.github/workflows/render.yml` (the GitHub render farm): up to 20 machines render slices of the
Short in parallel, then one joins them, adds `videos/<story>/audio/mix.m4a`, and publishes `render-<story>` on the
repo's Releases page (full-size + 720p). Free on this public repo.

```json
{"story": "orange-freeze", "composition": "OrangeShort", "slices": 20}
```
Optional: "width", "height" (default 1440 x 2560). From the phone: GitHub app -> Actions -> "Render a Short" -> Run workflow.
