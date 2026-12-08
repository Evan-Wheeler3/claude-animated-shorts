import React from 'react';
import {Composition} from 'remotion';
import {SpeechShort, SB_FRAMES} from './Speech';
export const Root: React.FC = () => <>
  <Composition id="SpeechShort" component={SpeechShort} durationInFrames={SB_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="SpeechDebug" component={SpeechShort} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{cam: {t: 1}}} />
</>;
