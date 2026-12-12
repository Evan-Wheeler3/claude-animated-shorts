import React from 'react';
import {Composition} from 'remotion';
import {SidewalkShort, SW_FRAMES} from './Sidewalk';
export const Root: React.FC = () => <>
  <Composition id="SidewalkShort" component={SidewalkShort} durationInFrames={SW_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="SidewalkDebug" component={SidewalkShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1}}} />
</>;
