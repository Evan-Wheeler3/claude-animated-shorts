import React from 'react';
import {Composition} from 'remotion';
import {PringlesShort, PRINGLES_FRAMES} from './Pringles';

export const Root: React.FC = () => <>
  <Composition id="PringlesShort" component={PringlesShort} durationInFrames={PRINGLES_FRAMES} fps={30} width={1080} height={1920} />
</>;
