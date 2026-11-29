import React from 'react';
import {Composition} from 'remotion';
import {JeansShort, JEANS_FRAMES} from './Jeans';

export const Root: React.FC = () => <>
  <Composition id="JeansShort" component={JeansShort} durationInFrames={JEANS_FRAMES} fps={30} width={1080} height={1920} />
</>;
