# Hold Up asset library

The library contains 104 assets across six kits, including 77 original GLBs, 14 animated effects, and 13 additional sky and space assets.

| Kit | Assets | Contents |
| --- | ---: | --- |
| [Harbor and workshop](harbor-workshop/assets.json) | 12 | Pier access, mooring, bench and forge props, and everyday set dressing |
| [Street market](street-market/assets.json) | 30 | Market structures and furniture, food and serving props, and workshop tools |
| [Effects](effects/README.md) | 14 | Smoke, dust, sparks, steam, fog, explosions, splash and impact sprites |
| [Sky and space](sky-space/README.md) | 24 | Portrait skies and starfields, eight planet GLBs, Sun, Moon, asteroid and celestial overlays |
| [Transport](transport/README.md) | 10 | Road vehicles, biplane, twin-prop airliner, passenger jet, fishing boat, tug and ferry |
| [Terrain](terrain/README.md) | 14 | Modular riverbanks, gravel roads, retaining wall, bluff, rocks and vegetation |

The [Vasa manifest](../videos/vasa-warship/assets/assets.json) lists existing crates, barrels, benches, tables, rope coils and a rowboat, along with their source and license details.

Copy a model and its manifest entry into the story's asset directory. The models use metres, +Y up and −Z forward, with bottom-center origins. Repeat the straight pier every 3 m along X. Keep material names when recoloring. Apply lighting, ink and grading in the shot.

## Build and review

From the repository root:

```sh
blender -b --python-exit-code 1 --python asset-library/build-harbor-workshop.py
node tools/check-assets.mjs asset-library/harbor-workshop/assets.json
blender -b --python-exit-code 1 --python asset-library/build-street-market.py
node tools/check-assets.mjs asset-library/street-market/assets.json
ASSETS_DIR=../../../asset-library/harbor-workshop templates/holdup/remotion/preview.sh /tmp/holdup-library-views
```

Set `ASSETS_DIR=../../../asset-library/street-market` to preview the market kit. The market paving tiles repeat every 2 m in X and Z. The market fence repeats every 2 m in X.

Review the silhouette, ground contact, and separation of adjacent surfaces at phone size. Use the [rendering guide](../SKILL.md) for the Hold Up lighting and ink pass.

## Backlog

The working estimate is about 390 candidates. Group colorways, poses and animation states under their parent asset.

| Kit | Candidates |
| --- | --- |
| Harbor and riverfront | Pier modules, quay corners, ramps, steps, pilings, cargo slings and dock fittings |
| Workshop and trade | Coins, scales, weights, dies, anvils, presses, forges, workbenches, vises and hand tools |
| Interiors and everyday props | Walls, doors, windows, stairs, tables, shelving, chests, barrels, crates, baskets and cookware |
| Streets and markets | Modular façades, storefronts, stalls, awnings, cobbles, signs, gates and wells |
| Food and drink | Produce, fish, bread, pastries, meals, bottles, serving dishes and whole, cut or bitten states |
| Terrain | Cliffs, riverbanks, boulders, tree silhouettes, undergrowth and ground tiles |
| Machines and infrastructure | Cutaway housings, gears, levers, valves, pumps, roads, bridges, tunnels, mines and factories |
| Cars and road vehicles | Wagons, carriages, early cars, sedans, taxis, vans, buses, trucks and road modules |
| Planes and airfields | Biplanes, prop planes, jets, cargo aircraft, gliders, balloons, hangars and runways |
| Ships and boats | Rafts, fishing boats, sailing ships, steamships, liners, cargo ships, tugs, submarines and deck modules |
| Period combat props | Stylized guns, swords, scabbards, shields, helmets and display racks |
| 2D hats and clothing | Bonnets, caps, tricorns, top hats, work hats, coats, aprons, uniforms, dresses and boots |
| Sky variations and weather | Dawn, noon, golden hour, dusk, overcast, storms, night, cloud layers, fog, rain and snow |
| Outer space | Earth, all eight planets, Sun, Moon phases, stars, starfields, nebulae, eclipses, comets, asteroids, lunar terrain and spacecraft |
| Effects and particles | Explosions, stylized mushroom clouds, smoke, sparks, dust clouds, embers, debris, steam, vapor, splash, foam, bubbles, thruster puffs and cartoon impact accents |
| Civic, science and industry | Archives, courtrooms, schools, labs, hospitals, industrial streets and later-period appliances |
