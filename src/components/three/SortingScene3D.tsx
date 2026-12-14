import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { SortingStepState } from '../../dsa/types';

interface SortBarProps {
  value: number;
  index: number;
  targetX: number;
  height: number;
  tone: NodeVisualTone;
}

const SortBar: React.FC<SortBarProps> = ({ value, index, targetX, height, tone }) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 180,
        height: 96,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 48,
      }),
    [value, tone],
  );

  const indexTexture = useMemo(
    () =>
      createLabelTexture(`[${index}]`, {
        width: 128,
        height: 64,
        bg: 'rgba(15, 23, 42, 0.88)',
        border: 'rgba(148, 163, 184, 0.3)',
        color: '#94a3b8',
        fontSize: 28,
      }),
    [index],
  );

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => indexTexture.dispose(), [indexTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, targetX, 10, delta);
    const targetZ = tone === 'swap' ? 0.35 : tone === 'compare' ? 0.2 : 0;
    groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, targetZ, 10, delta);
  });

  const palette = TONE_COLORS[tone];
  const baseY = -1.45;

  return (
    <group ref={groupRef} position={[targetX, baseY, 0]}>
      {/* Metallic Pedestal */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[0.96, 0.12, 0.96]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Main Proportional Column */}
      <RoundedBox
        args={[0.78, height, 0.78]}
        radius={0.07}
        smoothness={4}
        position={[0, 0.12 + height / 2, 0]}
      >
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.58}
          metalness={0.5}
          roughness={0.22}
        />
      </RoundedBox>

      {/* Top Glowing Cap */}
      <mesh position={[0, 0.14 + height, 0]}>
        <boxGeometry args={[0.84, 0.07, 0.84]} />
        <meshStandardMaterial
          color={palette.rim}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.7 : 1.5}
        />
      </mesh>

      {/* Floating Value Tag above Column */}
      <mesh position={[0, 0.48 + height, 0]}>
        <planeGeometry args={[0.82, 0.42]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      {/* Index Label */}
      <mesh position={[0, -0.18, 0.58]} rotation={[-0.4, 0, 0]}>
        <planeGeometry args={[0.58, 0.28]} />
        <meshBasicMaterial map={indexTexture} transparent />
      </mesh>
    </group>
  );
};

export const SortingScene3D: React.FC<{ state: SortingStepState }> = ({ state }) => {
  const { items, comparing, swapping, sorted, writingIndex, pivotIndex } = state;
  const spacing = 1.18;
  const offset = ((items.length - 1) * spacing) / 2;

  const minVal = useMemo(() => (items.length ? Math.min(...items.map((i) => i.value)) : 0), [items]);
  const maxVal = useMemo(() => (items.length ? Math.max(...items.map((i) => i.value)) : 1), [items]);

  return (
    <group position={[0, 0, 0]}>
      {items.map((item, idx) => {
        const span = Math.max(1, maxVal - minVal);
        const norm = (item.value - minVal) / span;
        const height = 0.65 + norm * 3.1;

        let tone: NodeVisualTone = 'default';
        if (swapping.includes(idx)) tone = 'swap';
        else if (writingIndex === idx) tone = 'insert';
        else if (pivotIndex === idx) tone = 'active';
        else if (comparing.includes(idx)) tone = 'compare';
        else if (sorted.includes(idx)) tone = 'sorted';

        return (
          <SortBar
            key={item.id}
            value={item.value}
            index={idx}
            targetX={idx * spacing - offset}
            height={height}
            tone={tone}
          />
        );
      })}
    </group>
  );
};
