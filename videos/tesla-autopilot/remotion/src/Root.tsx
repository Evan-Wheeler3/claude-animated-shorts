import React from 'react';
import {Composition} from 'remotion';
import {TeslaShort, TESLA_FRAMES} from './Tesla';

export const Root: React.FC = () => <>
  <Composition id="TeslaShort" component={TeslaShort} durationInFrames={TESLA_FRAMES} fps={30} width={1080} height={1920} />
</>;
