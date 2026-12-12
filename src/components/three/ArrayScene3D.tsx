import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { ArrayStepState } from '../../dsa/types';

interface ArrayBlockProps {
  value: number;
  index: number;
  targetX: number;
  targetY: number;
  tone: NodeVisualTone;
  pointerTag?: string;
}

const ArrayBlock: React.FC<ArrayBlockProps> = ({
  value,
  index,
  targetX,
  targetY,
  tone,
  pointerTag,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 256,
        height: 160,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 64,
      }),
    [value, tone],
  );

  const indexTexture = useMemo(
    () =>
      createLabelTexture(`[${index}]`, {
        width: 160,
        height: 80,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: 'rgba(148, 163, 184, 0.35)',
        color: '#94a3b8',
        fontSize: 34,
        fontWeight: '600',
      }),
    [index],
  );

  const pointerTexture = useMemo(() => {
    if (!pointerTag) return null;
    return createLabelTexture(pointerTag, {
      width: 220,
      height: 76,
      bg: 'rgba(8, 51, 68, 0.96)',
      border: TONE_COLORS[tone].rim,
      color: '#67e8f9',
      fontSize: 30,
      fontWeight: '700',
    });
  }, [pointerTag, tone]);

  useEffect(() => {
    return () => {
      valueTexture.dispose();
    };
  }, [valueTexture]);

  useEffect(() => {
    return () => {
      indexTexture.dispose();
    };
  }, [indexTexture]);

  useEffect(() => {
    return () => {
      pointerTexture?.dispose();
    };
  }, [pointerTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, targetX, 9, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 9, delta);

    const targetScale = tone === 'active' || tone === 'found' || tone === 'insert' ? 1.07 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 10, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const palette = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[targetX, targetY, 0]}>
      {/* Part 1: Metallic Pedestal Base */}
      <mesh position={[0, -0.68, 0]}>
        <boxGeometry args={[1.18, 0.14, 1.18]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Part 2: Glowing Neon Trim Collar */}
      <mesh position={[0, -0.57, 0]}>
        <boxGeometry args={[1.1, 0.06, 1.1]} />
        <meshStandardMaterial
          color={palette.rim}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.65 : 1.5}
          roughness={0.2}
          metalness={0.4}
        />
      </mesh>

      {/* Part 3: Primary Beveled Core Cube */}
      <RoundedBox args={[1.0, 1.0, 1.0]} radius={0.1} smoothness={4} position={[0, 0, 0]}>
        <meshStandardMaterial
          ref={coreMatRef}
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.18 : 0.45}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>

      {/* Value Face Plate */}
      <mesh position={[0, 0.02, 0.52]}>
        <planeGeometry args={[0.84, 0.52]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      {/* Index Pedestal Plate */}
      <mesh position={[0, -1.02, 0.25]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.75, 0.34]} />
        <meshBasicMaterial map={indexTexture} transparent />
      </mesh>

      {/* Optional Active Pointer Tag */}
      {pointerTexture && (
        <mesh position={[0, 0.92, 0]}>
          <planeGeometry args={[1.05, 0.36]} />
          <meshBasicMaterial map={pointerTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

interface ArrayScene3DProps {
  state: ArrayStepState;
}

export const ArrayScene3D: React.FC<ArrayScene3DProps> = ({ state }) => {
  const { items, activeIndex, secondaryIndex, foundIndex, shiftingIndices, insertedIndex, deletedIndex } =
    state;
  const spacing = 1.42;
  const offset = ((items.length - 1) * spacing) / 2;

  return (
    <group position={[0, 0.25, 0]}>
      {items.map((item, idx) => {
        const x = idx * spacing - offset;
        let tone: NodeVisualTone = 'default';
        let pointerTag: string | undefined;
        let y = 0;

        if (deletedIndex === idx) {
          tone = 'delete';
          pointerTag = 'DELETE';
          y = 0.45;
        } else if (foundIndex === idx) {
          tone = 'found';
          pointerTag = 'FOUND';
          y = 0.42;
        } else if (insertedIndex === idx) {
          tone = 'insert';
          pointerTag = 'INSERTED';
          y = 0.35;
        } else if (shiftingIndices.includes(idx)) {
          tone = 'swap';
          pointerTag = idx === activeIndex ? 'SHIFT' : 'TARGET';
          y = 0.28;
        } else if (activeIndex === idx) {
          tone = 'active';
          pointerTag = 'ACTIVE';
          y = 0.32;
        } else if (secondaryIndex === idx) {
          tone = 'compare';
          pointerTag = 'NEXT';
          y = 0.18;
        }

        return (
          <ArrayBlock
            key={item.id}
            value={item.value}
            index={idx}
            targetX={x}
            targetY={y}
            tone={tone}
            pointerTag={pointerTag}
          />
        );
      })}
    </group>
  );
};
