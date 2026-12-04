import React from 'react';
import {Composition} from 'remotion';
import {LookTest} from './LookTest';
import {SkyShort, SKY_FRAMES} from './Sky';

export const Root: React.FC = () => <>
  <Composition id="LookTest" component={LookTest} durationInFrames={10} fps={30} width={1080} height={1920} />
  <Composition id="SkyShort" component={SkyShort} durationInFrames={SKY_FRAMES} fps={30} width={1080} height={1920} />
</>;
