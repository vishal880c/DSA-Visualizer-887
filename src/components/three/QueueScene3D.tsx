import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { QueueStepState } from '../../dsa/types';

interface QueueBlockProps {
  value: number;
  index: number;
  targetX: number;
  isEntering: boolean;
  isLeaving: boolean;
  pointerLabel: string | null;
  tone: NodeVisualTone;
}

const QueueBlock: React.FC<QueueBlockProps> = ({
  value,
  index,
  targetX,
  isEntering,
  isLeaving,
  pointerLabel,
  tone,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 240,
        height: 150,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 60,
      }),
    [value, tone],
  );

  const indexTexture = useMemo(
    () =>
      createLabelTexture(`[${index}]`, {
        width: 150,
        height: 70,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(148, 163, 184, 0.35)',
        color: '#94a3b8',
        fontSize: 32,
      }),
    [index],
  );

  const pointerTexture = useMemo(() => {
    if (!pointerLabel) return null;
    return createLabelTexture(pointerLabel, {
      width: 240,
      height: 76,
      bg: 'rgba(15, 23, 42, 0.95)',
      border: pointerLabel.includes('FRONT') ? '#22d3ee' : '#c084fc',
      color: pointerLabel.includes('FRONT') ? '#67e8f9' : '#e9d5ff',
      fontSize: 30,
    });
  }, [pointerLabel]);

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => indexTexture.dispose(), [indexTexture]);
  useEffect(() => () => pointerTexture?.dispose(), [pointerTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const destX = isLeaving ? targetX - 1.8 : targetX;
    const destY = isLeaving ? 0.55 : 0;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, destX, 9, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, destY, 9, delta);
  });

  const palette = TONE_COLORS[tone];
  const initX = isEntering ? targetX + 2.4 : targetX;

  return (
    <group ref={groupRef} position={[initX, 0, 0]}>
      <RoundedBox args={[1.05, 1.05, 1.05]} radius={0.1} smoothness={4}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.52}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>

      <mesh position={[0, -0.56, 0]}>
        <boxGeometry args={[1.12, 0.07, 1.12]} />
        <meshStandardMaterial color={palette.rim} emissive={palette.emissive} emissiveIntensity={1.1} />
      </mesh>

      <mesh position={[0, 0, 0.54]}>
        <planeGeometry args={[0.85, 0.54]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      <mesh position={[0, -0.92, 0.25]} rotation={[-0.3, 0, 0]}>
        <planeGeometry args={[0.72, 0.32]} />
        <meshBasicMaterial map={indexTexture} transparent />
      </mesh>

      {pointerTexture && (
        <mesh position={[0, 0.96, 0]}>
          <planeGeometry args={[1.15, 0.36]} />
          <meshBasicMaterial map={pointerTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

export const QueueScene3D: React.FC<{ state: QueueStepState }> = ({ state }) => {
  const { items, frontIndex, rearIndex, enteringId, leavingItem } = state;
  const spacing = 1.45;
  const offset = ((items.length - 1) * spacing) / 2;
  const railLength = Math.max(8, items.length * spacing + 2.5);

  return (
    <group position={[0, 0.2, 0]}>
      {/* Queue Conveyor Rails */}
      <mesh position={[0, -0.68, -0.65]}>
        <boxGeometry args={[railLength, 0.1, 0.1]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.75} metalness={0.7} />
      </mesh>
      <mesh position={[0, -0.68, 0.65]}>
        <boxGeometry args={[railLength, 0.1, 0.1]} />
        <meshStandardMaterial color="#a855f7" emissive="#7e22ce" emissiveIntensity={0.75} metalness={0.7} />
      </mesh>

      {items.map((item, idx) => {
        const isFront = idx === frontIndex;
        const isRear = idx === rearIndex;
        const isLeaving = leavingItem?.id === item.id;
        const isEntering = enteringId === item.id;

        let pointerLabel: string | null = null;
        if (isFront && isRear) pointerLabel = 'FRONT / REAR';
        else if (isFront) pointerLabel = 'FRONT';
        else if (isRear) pointerLabel = 'REAR';

        let tone: NodeVisualTone = 'default';
        if (isLeaving) tone = 'delete';
        else if (isEntering) tone = 'insert';
        else if (isFront) tone = 'active';
        else if (isRear) tone = 'compare';

        return (
          <QueueBlock
            key={item.id}
            value={item.value}
            index={idx}
            targetX={idx * spacing - offset}
            isEntering={isEntering}
            isLeaving={isLeaving}
            pointerLabel={pointerLabel}
            tone={tone}
          />
        );
      })}
    </group>
  );
};
