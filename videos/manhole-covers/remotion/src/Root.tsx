import React from 'react';
import {Composition} from 'remotion';
import {ManholeShort, MH_FRAMES} from './Manhole';
export const Root: React.FC = () => <>
  <Composition id="ManholeShort" component={ManholeShort} durationInFrames={MH_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="ManholeDebug" component={ManholeShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [-6, 1.5, 8], l: [-1.5, .3, 1.5], fov: 40}}} />
</>;
