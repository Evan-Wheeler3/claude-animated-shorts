import React from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export type EffectAtlas = {
  file: string;
  frames: number;
  fps: number;
  columns: number;
  frame_size: [number, number];
  anchor: [number, number];
  loop: boolean;
};

type EffectSpriteProps = {
  atlas: EffectAtlas;
  x: number;
  y: number;
  width: number;
  startFrame?: number;
  publicDir?: string;
  file?: string;
  opacity?: number;
};

/** Draw a transparent effect on the current composition at the asset's anchor. */
export const EffectSprite: React.FC<EffectSpriteProps> = ({
  atlas, x, y, width, startFrame = 0, publicDir = 'effects', file = atlas.file, opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const elapsed = Math.floor((frame - startFrame) * atlas.fps / fps);
  if (elapsed < 0 || (!atlas.loop && elapsed >= atlas.frames)) return null;

  const index = elapsed % atlas.frames;
  const column = index % atlas.columns;
  const row = Math.floor(index / atlas.columns);
  const [frameWidth, frameHeight] = atlas.frame_size;
  const scale = width / frameWidth;
  const height = frameHeight * scale;

  return (
    <div style={{
      position: 'absolute',
      left: x - atlas.anchor[0] * scale,
      top: y - atlas.anchor[1] * scale,
      width,
      height,
      overflow: 'hidden',
      pointerEvents: 'none',
      opacity,
    }}>
      <Img
        src={staticFile(publicDir ? `${publicDir}/${file}` : file)}
        style={{
          position: 'absolute',
          maxWidth: 'none',
          width: width * atlas.columns,
          height: height * Math.ceil(atlas.frames / atlas.columns),
          left: -column * width,
          top: -row * height,
        }}
      />
    </div>
  );
};
