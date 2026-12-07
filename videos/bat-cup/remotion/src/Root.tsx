import React from 'react';
import {Composition} from 'remotion';
import {BatShort, BC_FRAMES} from './Bat';
export const Root: React.FC = () => <>
  <Composition id="BatShort" component={BatShort} durationInFrames={BC_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="BatDebug" component={BatShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1}}} />
</>;
