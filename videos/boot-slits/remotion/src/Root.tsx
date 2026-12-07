import React from 'react';
import {Composition} from 'remotion';
import {BootShort, BS_FRAMES} from './Boot';
export const Root: React.FC = () => <>
  <Composition id="BootShort" component={BootShort} durationInFrames={BS_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BootDebug" component={BootShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [0, 3, 4], l: [0, .8, -3], fov: 50}}} />
</>;
