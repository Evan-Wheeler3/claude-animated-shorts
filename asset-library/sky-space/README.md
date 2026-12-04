# Hold Up sky and space

The [kit manifest](assets.json) lists 24 original assets, including 11 textured GLBs. Use the GLBs for the eight planets, Sun, Moon and rocky asteroid in 3D shots. The matching PNGs are available for graphics and distant backgrounds. The [GLB manifest](models/assets.json) records the model scale, pivot and material names.

## Use in a shot

- The GLBs have embedded painted surface textures, center pivots, +Y up and no baked shadows. Saturn and Uranus have separately named ring nodes. Light the models in the scene so they respond to changes in camera and lighting.
- Each spherical body is authored at a common 2 m diameter for blocking. Scale each model and its orbital distance to suit the shot. The celestial artwork uses stylized geography and proportions.
- The seven sky backdrops and three space backdrops are 1080 × 1920 JPEGs. Place them behind the scene and align the scene lighting with the direction of the visible Sun or Moon.
- The optional Earth sprite includes atmosphere, surface, cloud and night-light layers. Stack them in that order. For a 3D Moon phase or eclipse, position the Moon and lights in the scene. The separately exported PNGs are available for 2D composites.

From the repository root:

```sh
python3 asset-library/build-sky-space.py
blender -b --python-exit-code 1 --python asset-library/build-celestial-models.py
node tools/check-assets.mjs asset-library/sky-space/models/assets.json
```

The generators use NumPy and Pillow. Blender needs those packages in its Python environment for the model build.
