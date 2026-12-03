import React from 'react';
import {Composition} from 'remotion';
import {LookTest} from './LookTest';
import {Verify} from './Verify';

export const Root: React.FC = () => <>
  <Composition id="LookTest" component={LookTest} durationInFrames={30} fps={30} width={1080} height={1920} />
  <Composition id="Verify" component={Verify} durationInFrames={6} fps={30} width={1080} height={1920} />
</>;
