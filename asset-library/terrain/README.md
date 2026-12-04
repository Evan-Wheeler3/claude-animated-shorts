# Hold Up terrain

The [terrain manifest](assets.json) covers 14 original, metre-scale GLBs. It includes three matching riverbank modules, two gravel-road modules, a retaining wall, a bluff, and seven rock and vegetation props.

## Assemble a set

The straight bank, road and bluff repeat every 6 m on X. The retaining wall repeats every 4 m. Keep identical Y positions for adjacent modules. The bank's water edge faces −Z, and its bottom is Y = 0. Place the water surface to suit the shot.

The bend connections are listed in model-local X/Z coordinates in metres. Use the waterline edge as the bank reference and the lane center as the road reference.

| Bend | Start | End | Straight orientation at start and end |
| --- | --- | --- | --- |
| Riverbank inner bend | (−3, −3) | (3, 3) | 0°, −90° around Y |
| Riverbank outer bend | (−5, 1) | (1, −5) | 0°, +90° around Y |
| Gravel-road quarter turn | (−4.025, −1.975) | (1.975, 4.025) | 0°, −90° around Y |

The straight bank's two matching reference points are (−3, −2) and (3, −2). The road's are (−3, 0) and (3, 0). Match positions after applying the stated orientation. All models have bottom-center pivots, +Y up, and named materials for shot recoloring.

From the repository root:

```sh
blender -b --python-exit-code 1 --python asset-library/build-terrain.py
node tools/check-assets.mjs asset-library/terrain/assets.json
```
