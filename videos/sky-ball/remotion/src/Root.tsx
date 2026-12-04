import React from 'react';
import {Composition} from 'remotion';
import {LookTest} from './LookTest';

export const Root: React.FC = () => <>
  <Composition id="LookTest" component={LookTest} durationInFrames={10} fps={30} width={1080} height={1920} />
</>;
