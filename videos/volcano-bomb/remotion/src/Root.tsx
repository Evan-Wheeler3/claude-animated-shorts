import React from 'react';
import {Composition} from 'remotion';
import {LookTest} from './LookTest';
import {VolcanoShort, VB_FRAMES} from './Volcano';
export const Root: React.FC = () => <>
  <Composition id="LookTest" component={LookTest} durationInFrames={10} fps={30} width={1080} height={1920} />
  <Composition id="VolcanoShort" component={VolcanoShort} durationInFrames={VB_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="VolcanoDebug" component={VolcanoShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 15, p: [0, 900, -1500], l: [0, 0, 0], fov: 50}}} />
</>;
