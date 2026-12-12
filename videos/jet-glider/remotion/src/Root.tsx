import React from 'react';
import {Composition} from 'remotion';
import {JetShort, JET_FRAMES} from './Jet';
export const Root: React.FC = () => <>
  <Composition id="JetShort" component={JetShort} durationInFrames={JET_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="JetDebug" component={JetShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1}}} />
</>;
