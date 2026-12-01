import React from 'react';
import {Composition} from 'remotion';
import {ElevatorShort, ELEVATOR_FRAMES} from './Elevator';

export const Root: React.FC = () => <>
  <Composition id="ElevatorShort" component={ElevatorShort} durationInFrames={ELEVATOR_FRAMES} fps={30} width={1080} height={1920} />
</>;
