import React, { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { FenwickStepState } from '../../dsa/types';

const BitCell: React.FC<{
  index: number;
  bitVal: number;
  baseVal: number;
  x: number;
  tone: NodeVisualTone;
}> = ({ index, bitVal, baseVal, x, tone }) => {
  const palette = TONE_COLORS[tone];
  const height = Math.max(0.75, Math.min(3.5, 0.75 + Math.abs(bitVal) * 0.045));

  const bitTex = useMemo(
    () =>
      createLabelTexture(String(bitVal), {
        width: 170,
        height: 100,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: palette.rim,
        color: '#f8fafc',
        fontSize: 48,
      }),
    [bitVal, palette.rim],
  );
  const idxTex = useMemo(
    () =>
      createLabelTexture(`BIT[${index}]`, {
        width: 150,
        height: 60,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(148,163,184,0.35)',
        color: '#94a3b8',
        fontSize: 26,
      }),
    [index],
  );
  const baseTex = useMemo(
    () =>
      createLabelTexture(`a[${index}]=${baseVal}`, {
        width: 150,
        height: 54,
        bg: 'rgba(8, 47, 73, 0.85)',
        border: '#0ea5e9',
        color: '#bae6fd',
        fontSize: 24,
      }),
    [index, baseVal],
  );

  useEffect(() => () => bitTex.dispose(), [bitTex]);
  useEffect(() => () => idxTex.dispose(), [idxTex]);
  useEffect(() => () => baseTex.dispose(), [baseTex]);

  return (
    <group position={[x, -1.2, 0]}>
      <RoundedBox args={[0.92, height, 0.92]} radius={0.08} smoothness={4} position={[0, height / 2, 0]}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.22 : 0.6}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>
      <mesh position={[0, height + 0.38, 0]}>
        <planeGeometry args={[0.84, 0.44]} />
        <meshBasicMaterial map={bitTex} transparent />
      </mesh>
      <mesh position={[0, -0.35, 0.52]} rotation={[-0.3, 0, 0]}>
        <planeGeometry args={[0.85, 0.32]} />
        <meshBasicMaterial map={idxTex} transparent />
      </mesh>
      <mesh position={[0, -0.75, 0.52]} rotation={[-0.3, 0, 0]}>
        <planeGeometry args={[0.85, 0.28]} />
        <meshBasicMaterial map={baseTex} transparent />
      </mesh>
    </group>
  );
};

export const FenwickScene3D: React.FC<{ state: FenwickStepState }> = ({ state }) => {
  const { baseArray, bitArray, activeIndex, coveredIndices } = state;
  const n = baseArray.length;
  const spacing = 1.32;
  const offset = ((n - 1) * spacing) / 2;

  return (
    <group position={[0, 0.1, 0]}>
      {baseArray.map((val, idx) => {
        const bitIdx = idx + 1;
        let tone: NodeVisualTone = 'default';
        if (activeIndex === bitIdx) tone = 'active';
        else if (coveredIndices.includes(bitIdx)) tone = 'found';

        return (
          <BitCell
            key={`bit-${bitIdx}`}
            index={bitIdx}
            bitVal={bitArray[bitIdx] ?? 0}
            baseVal={val}
            x={idx * spacing - offset}
            tone={tone}
          />
        );
      })}
    </group>
  );
};
