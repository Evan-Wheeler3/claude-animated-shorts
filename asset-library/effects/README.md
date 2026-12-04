# Hold Up effects

The [effect manifest](effects.json) describes 14 animated RGBA PNG atlases. Each cell is 192 × 192 px, read left to right, top to bottom, at 30 fps. Each entry specifies its frame count, loop behavior and anchor in cell pixels. The anchor is the point to line up with a chimney, a footfall, a contact point or another source in the scene.

## Use in Remotion

Copy the selected PNGs into your configured public directory under `effects/`. Copy the manifest and `EffectSprite.tsx` into the story's source. Set the sequence or composition frame at which the effect should begin. The component resamples playback for the composition's frame rate.

```tsx
import {EffectSprite} from './EffectSprite';
import manifest from './effects.json';

const impact = manifest.assets.find((asset) => asset.id === 'metal-strike-sparks')!;

<EffectSprite
  atlas={{...impact, frame_size: [192, 192], anchor: [96, 153]}}
  x={512}
  y={1050}
  width={384}
  startFrame={18}
/>
```

For the mushroom cloud, use the combined atlas for a single overlay. To control the ground dust, stem and cap individually, draw three sprites with the same placement and timing and pass each corresponding filename through the `file` prop. Draw the layers in base, stem, cap order. Count the layers as part of one effect.

From the repository root, rebuild with `python3 asset-library/build-effects.py` using Pillow.
