# Hold Up transport

The [transport manifest](assets.json) contains ten original GLBs. Road vehicles have four individually named wheel assemblies. The biplane and twin-prop airliner also have pivoted propellers. The aircraft land on their modeled wheels; the kit does not include a retraction animation.

Copy the model and its manifest entry into the story's asset directory. Models use metres, +Y up, −Z forward, and bottom-center pivots. Aircraft and boat models also use this orientation. Position the marine models relative to the waterline in the scene. All paint, glass and trim have named materials for shot recoloring. The van side panel and bus destination board are blank.

The manifest's `animation_nodes` lists the names to look up in the loaded model. Rotate a wheel around local X and a propeller around local Z. The geometry ships in its resting pose.

```sh
blender -b --python-exit-code 1 --python asset-library/build-transport.py
node tools/check-assets.mjs asset-library/transport/assets.json
```
