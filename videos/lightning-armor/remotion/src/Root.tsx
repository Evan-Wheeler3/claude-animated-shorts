import React from 'react';
import {Composition} from 'remotion';
import {ArmorShort, LA_FRAMES} from './Armor';
export const Root: React.FC = () => <>
  <Composition id="ArmorShort" component={ArmorShort} durationInFrames={LA_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="ArmorDebug" component={ArmorShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [6, 4, 8], l: [0, 0, 0], fov: 40}}} />
</>;
