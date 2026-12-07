import React from 'react';
import {Composition} from 'remotion';
import {GolfShort, GD_FRAMES} from './Golf';
export const Root: React.FC = () => <>
  <Composition id="GolfShort" component={GolfShort} durationInFrames={GD_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="GolfDebug" component={GolfShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1}}} />
</>;
