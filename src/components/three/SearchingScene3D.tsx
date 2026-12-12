import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { SearchingStepState } from '../../dsa/types';

interface SearchNodeProps {
  value: number;
  index: number;
  targetX: number;
  tone: NodeVisualTone;
  pointerTag: string | null;
  isEliminated: boolean;
}

const SearchNode: React.FC<SearchNodeProps> = ({
  value,
  index,
  targetX,
  tone,
  pointerTag,
  isEliminated,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 240,
        height: 150,
        bg: isEliminated ? 'rgba(15, 23, 42, 0.7)' : 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: isEliminated ? '#64748b' : '#f8fafc',
        fontSize: 58,
      }),
    [value, tone, isEliminated],
  );

  const indexTexture = useMemo(
    () =>
      createLabelTexture(`[${index}]`, {
        width: 150,
        height: 70,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(148, 163, 184, 0.3)',
        color: '#94a3b8',
        fontSize: 32,
      }),
    [index],
  );

  const pointerTexture = useMemo(() => {
    if (!pointerTag) return null;
    return createLabelTexture(pointerTag, {
      width: 240,
      height: 74,
      bg: 'rgba(8, 47, 73, 0.96)',
      border: TONE_COLORS[tone].rim,
      color: '#e0f2fe',
      fontSize: 30,
    });
  }, [pointerTag, tone]);

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => indexTexture.dispose(), [indexTexture]);
  useEffect(() => () => pointerTexture?.dispose(), [pointerTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const destY = isEliminated ? -0.35 : tone === 'found' ? 0.55 : tone === 'active' ? 0.35 : 0;
    const destZ = isEliminated ? -0.55 : tone === 'active' || tone === 'found' ? 0.25 : 0;
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, destY, 9, delta);
    groupRef.current.position.z = THREE.MathUtils.damp(groupRef.current.position.z, destZ, 9, delta);
  });

  const palette = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[targetX, 0, 0]}>
      <RoundedBox args={[1.0, 1.0, 1.0]} radius={0.1} smoothness={4}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={isEliminated ? 0.05 : tone === 'default' ? 0.2 : 0.6}
          metalness={0.5}
          roughness={0.25}
          transparent={isEliminated}
          opacity={isEliminated ? 0.48 : 1}
        />
      </RoundedBox>

      <mesh position={[0, 0, 0.52]}>
        <planeGeometry args={[0.84, 0.52]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      <mesh position={[0, -0.82, 0.25]} rotation={[-0.3, 0, 0]}>
        <planeGeometry args={[0.7, 0.32]} />
        <meshBasicMaterial map={indexTexture} transparent />
      </mesh>

      {pointerTexture && (
        <mesh position={[0, 0.94, 0]}>
          <planeGeometry args={[1.15, 0.36]} />
          <meshBasicMaterial map={pointerTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

export const SearchingScene3D: React.FC<{ state: SearchingStepState }> = ({ state }) => {
  const { items, activeIndex, low, mid, high, eliminated, foundIndex, checkedIndices } = state;
  const spacing = 1.38;
  const offset = ((items.length - 1) * spacing) / 2;

  return (
    <group position={[0, 0.3, 0]}>
      {items.map((item, idx) => {
        const isElim = eliminated.includes(idx);
        let tone: NodeVisualTone = 'default';
        if (foundIndex === idx) tone = 'found';
        else if (isElim) tone = 'eliminated';
        else if (activeIndex === idx || mid === idx) tone = 'compare';
        else if (checkedIndices.includes(idx)) tone = 'active';

        const tags: string[] = [];
        if (foundIndex === idx) tags.push('FOUND');
        if (mid === idx && foundIndex !== idx) tags.push('MID');
        if (low === idx) tags.push('LOW');
        if (high === idx) tags.push('HIGH');
        if (tags.length === 0 && activeIndex === idx) tags.push('SCAN');
        const pointerTag = tags.length > 0 ? tags.join('/') : null;

        return (
          <SearchNode
            key={item.id}
            value={item.value}
            index={idx}
            targetX={idx * spacing - offset}
            tone={tone}
            pointerTag={pointerTag}
            isEliminated={isElim}
          />
        );
      })}
    </group>
  );
};
