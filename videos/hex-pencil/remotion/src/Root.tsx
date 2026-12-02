import React from 'react';
import {Composition} from 'remotion';
import {HexShort, HEX_FRAMES} from './Hex';

export const Root: React.FC = () => <>
  <Composition id="HexShort" component={HexShort} durationInFrames={HEX_FRAMES} fps={30} width={1080} height={1920} />
</>;
