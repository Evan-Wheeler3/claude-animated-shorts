import React from 'react';
import {Composition} from 'remotion';
import {IceTest} from './IceTest';

export const Root: React.FC = () => <>
  <Composition id="IceTest" component={IceTest} durationInFrames={2} fps={30} width={1080} height={1920} />
</>;
