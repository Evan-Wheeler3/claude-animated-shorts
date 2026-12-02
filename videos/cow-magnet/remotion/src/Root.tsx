import React from 'react';
import {Composition} from 'remotion';
import {CowShort, COW_FRAMES} from './Cow';

export const Root: React.FC = () => <>
  <Composition id="CowShort" component={CowShort} durationInFrames={COW_FRAMES} fps={30} width={1080} height={1920} />
</>;
