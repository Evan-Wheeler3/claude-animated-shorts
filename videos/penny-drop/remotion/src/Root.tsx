import React from 'react';
import {Composition} from 'remotion';
import {PennyShort, PENNY_FRAMES} from './Penny';

export const Root: React.FC = () => <>
  <Composition id="PennyShort" component={PennyShort} durationInFrames={PENNY_FRAMES} fps={30} width={1080} height={1920} />
</>;
