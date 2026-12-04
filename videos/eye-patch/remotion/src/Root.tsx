import React from 'react';
import {Composition} from 'remotion';
import {PatchShort, EP_FRAMES} from './Patch';
export const Root: React.FC = () => <>
  <Composition id="PatchShort" component={PatchShort} durationInFrames={EP_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="PatchDebug" component={PatchShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [6, 4, 8], l: [0, 0, 0], fov: 40}}} />
</>;
