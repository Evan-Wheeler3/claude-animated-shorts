import React from 'react';
import {Composition} from 'remotion';
import {LookTest} from './LookTest';
import {Verify} from './Verify';
import {SandShort, SAND_FRAMES} from './Sand';

export const Root: React.FC = () => <>
  <Composition id="LookTest" component={LookTest} durationInFrames={30} fps={30} width={1080} height={1920} />
  <Composition id="Verify" component={Verify} durationInFrames={6} fps={30} width={1080} height={1920} />
  <Composition id="SandShort" component={SandShort} durationInFrames={SAND_FRAMES} fps={30} width={1080} height={1920} />
</>;
