import React, { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { StringStepState } from '../../dsa/types';

const CharTile: React.FC<{
  char: string;
  subLabel: string;
  x: number;
  y: number;
  tone: NodeVisualTone;
}> = ({ char, subLabel, x, y, tone }) => {
  const palette = TONE_COLORS[tone];
  const charTex = useMemo(
    () =>
      createLabelTexture(char, {
        width: 128,
        height: 128,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: palette.rim,
        color: '#f8fafc',
        fontSize: 64,
      }),
    [char, palette.rim],
  );
  const idxTex = useMemo(
    () =>
      createLabelTexture(subLabel, {
        width: 110,
        height: 52,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(148, 163, 184, 0.3)',
        color: '#94a3b8',
        fontSize: 24,
      }),
    [subLabel],
  );

  useEffect(() => () => charTex.dispose(), [charTex]);
  useEffect(() => () => idxTex.dispose(), [idxTex]);

  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[0.72, 0.72, 0.5]} radius={0.08} smoothness={4}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.6}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0.27]}>
        <planeGeometry args={[0.56, 0.56]} />
        <meshBasicMaterial map={charTex} transparent />
      </mesh>
      <mesh position={[0, -0.58, 0.15]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.48, 0.22]} />
        <meshBasicMaterial map={idxTex} transparent />
      </mesh>
    </group>
  );
};

export const StringScene3D: React.FC<{ state: StringStepState }> = ({ state }) => {
  const {
    algorithm,
    text,
    pattern,
    textIndex,
    patternIndex,
    windowStart,
    windowEnd,
    matchedRanges,
    spuriousHit,
  } = state;

  const spacing = 0.85;
  const textOffset = ((text.length - 1) * spacing) / 2;

  return (
    <group position={[0, 0.35, 0]}>
      {/* Main Text Row */}
      {text.split('').map((ch, idx) => {
        const inMatched = matchedRanges.some(([s, e]) => idx >= s && idx <= e);
        const inWindow = windowStart !== null && windowEnd !== null && idx >= windowStart && idx <= windowEnd;
        let tone: NodeVisualTone = 'default';
        if (spuriousHit && inWindow) tone = 'delete';
        else if (idx === textIndex || (algorithm === 'palindrome' && idx === patternIndex)) tone = 'active';
        else if (inMatched) tone = 'found';
        else if (inWindow) tone = 'compare';

        return (
          <CharTile
            key={`txt-${idx}`}
            char={ch}
            subLabel={`[${idx}]`}
            x={idx * spacing - textOffset}
            y={0.95}
            tone={tone}
          />
        );
      })}

      {/* Pattern Sliding Row */}
      {algorithm !== 'palindrome' && pattern.length > 0 && (
        <group>
          {pattern.split('').map((ch, j) => {
            const anchorStart = windowStart ?? 0;
            const worldX = (anchorStart + j) * spacing - textOffset;
            let tone: NodeVisualTone = 'default';
            if (spuriousHit) tone = 'delete';
            else if (j === patternIndex) tone = 'insert';
            else if (windowStart !== null) tone = 'compare';

            return (
              <CharTile
                key={`pat-${j}`}
                char={ch}
                subLabel={`p[${j}]`}
                x={worldX}
                y={-0.65}
                tone={tone}
              />
            );
          })}
        </group>
      )}
    </group>
  );
};
