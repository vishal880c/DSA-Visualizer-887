import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { StackStepState } from '../../dsa/types';

interface StackBlockProps {
  value: number;
  targetY: number;
  isEntering: boolean;
  isLeaving: boolean;
  isTop: boolean;
  tone: NodeVisualTone;
}

const StackBlock: React.FC<StackBlockProps> = ({
  value,
  targetY,
  isEntering,
  isLeaving,
  isTop,
  tone,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 256,
        height: 112,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 52,
      }),
    [value, tone],
  );

  const topTagTexture = useMemo(() => {
    if (!isTop) return null;
    return createLabelTexture('◀ TOP', {
      width: 200,
      height: 76,
      bg: 'rgba(15, 23, 42, 0.95)',
      border: '#22d3ee',
      color: '#22d3ee',
      fontSize: 32,
    });
  }, [isTop]);

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => topTagTexture?.dispose(), [topTagTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const destY = isLeaving ? targetY + 1.6 : targetY;
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, destY, 8, delta);
    const scaleTarget = isLeaving ? 0.92 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, scaleTarget, 8, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const palette = TONE_COLORS[tone];
  const initialY = isEntering ? targetY + 2.4 : targetY;

  return (
    <group ref={groupRef} position={[0, initialY, 0]}>
      <RoundedBox args={[2.1, 0.56, 1.3]} radius={0.08} smoothness={4}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.55}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>

      {/* Side glowing collar */}
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[2.16, 0.05, 1.36]} />
        <meshStandardMaterial
          color={palette.rim}
          emissive={palette.emissive}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Value decal */}
      <mesh position={[0, 0, 0.67]}>
        <planeGeometry args={[1.35, 0.44]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      {/* TOP pointer badge */}
      {topTagTexture && (
        <mesh position={[1.85, 0, 0]}>
          <planeGeometry args={[1.15, 0.44]} />
          <meshBasicMaterial map={topTagTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

export const StackScene3D: React.FC<{ state: StackStepState }> = ({ state }) => {
  const { items, topIndex, activeIndex, enteringId, leavingItem } = state;
  const baseY = -1.25;
  const stepHeight = 0.68;

  const emptyTopTexture = useMemo(
    () =>
      createLabelTexture('TOP = -1', {
        width: 220,
        height: 76,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: '#64748b',
        color: '#94a3b8',
        fontSize: 30,
      }),
    [],
  );

  useEffect(() => () => emptyTopTexture.dispose(), [emptyTopTexture]);

  return (
    <group position={[0, 0, 0]}>
      {/* Metallic Stack Chamber Base */}
      <mesh position={[0, baseY - 0.36, 0]}>
        <boxGeometry args={[2.7, 0.16, 1.8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* 4 Translucent Neon Corner Guide Rails */}
      {[
        [-1.22, -0.78],
        [1.22, -0.78],
        [-1.22, 0.78],
        [1.22, 0.78],
      ].map(([rx, rz], idx) => (
        <mesh key={idx} position={[rx, 1.15, rz]}>
          <cylinderGeometry args={[0.035, 0.035, 4.9, 12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.8}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      ))}

      {items.length === 0 && (
        <mesh position={[1.85, baseY + 0.1, 0]}>
          <planeGeometry args={[1.25, 0.44]} />
          <meshBasicMaterial map={emptyTopTexture} transparent />
        </mesh>
      )}

      {items.map((item, idx) => {
        const isTop = idx === topIndex;
        const isLeaving = leavingItem?.id === item.id;
        const isEntering = enteringId === item.id;

        let tone: NodeVisualTone = 'default';
        if (isLeaving) tone = 'delete';
        else if (isEntering) tone = 'insert';
        else if (activeIndex === idx) tone = 'found';
        else if (isTop) tone = 'active';

        return (
          <StackBlock
            key={item.id}
            value={item.value}
            targetY={baseY + idx * stepHeight}
            isEntering={isEntering}
            isLeaving={isLeaving}
            isTop={isTop}
            tone={tone}
          />
        );
      })}
    </group>
  );
};
