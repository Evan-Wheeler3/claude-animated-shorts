import React from 'react';
import {Composition} from 'remotion';
import {PenShort, PC_FRAMES} from './Pen';
export const Root: React.FC = () => <>
  <Composition id="PenShort" component={PenShort} durationInFrames={PC_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="PenDebug" component={PenShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [0, 1.2, 1], l: [0, 1, -.7], fov: 44}}} />
</>;
