import React from 'react';
import {Composition} from 'remotion';
import {GreaseShort, GF_FRAMES} from './Grease';
export const Root: React.FC = () => <>
  <Composition id="GreaseShort" component={GreaseShort} durationInFrames={GF_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="GreaseDebug" component={GreaseShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1, p: [0, 1.4, -1.2], l: [-.2, 1, -2.9], fov: 46}}} />
</>;
