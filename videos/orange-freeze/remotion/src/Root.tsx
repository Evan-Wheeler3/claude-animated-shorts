import React from 'react';
import {Composition} from 'remotion';
import {OrangeShort, ORANGE_FRAMES} from './Orange';
import {IceTest} from './IceTest';

export const Root: React.FC = () => <>
  <Composition id="OrangeShort" component={OrangeShort} durationInFrames={ORANGE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="IceTest" component={IceTest} durationInFrames={2} fps={30} width={1080} height={1920} />
</>;
