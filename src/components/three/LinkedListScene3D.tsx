import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { LinkedListStepState } from '../../dsa/types';

interface LLNodeMeshProps {
  value: number;
  targetX: number;
  tone: NodeVisualTone;
  pointerTag: string | null;
  hasNext: boolean;
  hasPrev: boolean;
  isCircularTail: boolean;
}

const LLNodeMesh: React.FC<LLNodeMeshProps> = ({
  value,
  targetX,
  tone,
  pointerTag,
  hasNext,
  hasPrev,
  isCircularTail,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(value), {
        width: 220,
        height: 160,
        bg: 'rgba(6, 12, 28, 0.95)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 60,
      }),
    [value, tone],
  );

  const nextLabelTexture = useMemo(
    () =>
      createLabelTexture(hasNext || isCircularTail ? (isCircularTail ? 'HEAD' : 'NEXT') : 'NULL', {
        width: 140,
        height: 140,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: isCircularTail ? '#c084fc' : hasNext ? '#38bdf8' : '#64748b',
        color: isCircularTail ? '#e9d5ff' : hasNext ? '#67e8f9' : '#94a3b8',
        fontSize: 32,
      }),
    [hasNext, isCircularTail],
  );

  const pointerTexture = useMemo(() => {
    if (!pointerTag) return null;
    return createLabelTexture(pointerTag, {
      width: 240,
      height: 76,
      bg: 'rgba(8, 47, 73, 0.95)',
      border: TONE_COLORS[tone].rim,
      color: '#e0f2fe',
      fontSize: 30,
    });
  }, [pointerTag, tone]);

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => nextLabelTexture.dispose(), [nextLabelTexture]);
  useEffect(() => () => pointerTexture?.dispose(), [pointerTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, targetX, 9, delta);
    const targetY = tone === 'active' || tone === 'found' || tone === 'insert' ? 0.28 : 0;
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, targetY, 9, delta);
  });

  const palette = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[targetX, 0, 0]}>
      {/* Data Chamber */}
      <RoundedBox args={[0.92, 0.92, 0.92]} radius={0.09} smoothness={4} position={[-0.25, 0, 0]}>
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.52}
          metalness={0.55}
          roughness={0.22}
        />
      </RoundedBox>

      {/* Next Pointer Chamber */}
      <RoundedBox args={[0.52, 0.92, 0.92]} radius={0.07} smoothness={4} position={[0.48, 0, 0]}>
        <meshStandardMaterial
          color="#0f172a"
          emissive={isCircularTail ? '#9333ea' : hasNext ? '#0284c7' : '#334155'}
          emissiveIntensity={0.35}
          metalness={0.7}
          roughness={0.25}
        />
      </RoundedBox>

      {/* Base Trim */}
      <mesh position={[0.1, -0.52, 0]}>
        <boxGeometry args={[1.48, 0.07, 1.0]} />
        <meshStandardMaterial color={palette.rim} emissive={palette.emissive} emissiveIntensity={1.1} />
      </mesh>

      {/* Value Plate */}
      <mesh position={[-0.25, 0, 0.48]}>
        <planeGeometry args={[0.74, 0.56]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      {/* Next Plate */}
      <mesh position={[0.48, 0, 0.48]}>
        <planeGeometry args={[0.42, 0.42]} />
        <meshBasicMaterial map={nextLabelTexture} transparent />
      </mesh>

      {/* Forward Pointer Arrow */}
      {hasNext && (
        <group position={[1.18, hasPrev ? 0.14 : 0, 0]}>
          <mesh rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 12]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0.38, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.13, 0.24, 16]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}

      {/* Backward PREV Pointer Arrow (Doubly Linked List) */}
      {hasPrev && (
        <group position={[-1.08, -0.18, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.66, 12]} />
            <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={1.0} />
          </mesh>
          <mesh position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.11, 0.22, 16]} />
            <meshStandardMaterial color="#e879f9" emissive="#a855f7" emissiveIntensity={1.25} />
          </mesh>
        </group>
      )}

      {/* Pointer Tag */}
      {pointerTexture && (
        <mesh position={[0.1, 0.92, 0]}>
          <planeGeometry args={[1.2, 0.36]} />
          <meshBasicMaterial map={pointerTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

export const LinkedListScene3D: React.FC<{ state: LinkedListStepState }> = ({ state }) => {
  const {
    mode = 'singly',
    nodes,
    headId,
    tailId,
    activeNodeId,
    foundNodeId,
    newNodeId,
    deletingNodeId,
    visitedIds,
  } = state;

  const spacing = 2.28;
  const offset = ((nodes.length - 1) * spacing) / 2;
  const loopWidth = Math.max(spacing, (nodes.length - 1) * spacing);

  return (
    <group position={[0, 0.25, 0]}>
      {nodes.map((node, idx) => {
        let tone: NodeVisualTone = 'default';
        if (deletingNodeId === node.id) tone = 'delete';
        else if (foundNodeId === node.id) tone = 'found';
        else if (newNodeId === node.id) tone = 'insert';
        else if (activeNodeId === node.id) tone = 'active';
        else if (visitedIds.includes(node.id)) tone = 'compare';

        const tags: string[] = [];
        if (node.id === headId) tags.push('HEAD');
        if (node.id === tailId) tags.push('TAIL');
        if (node.id === activeNodeId && node.id !== headId && node.id !== tailId) tags.push('CURR');
        const pointerTag = tags.length > 0 ? tags.join(' / ') : null;

        return (
          <LLNodeMesh
            key={node.id}
            value={node.value}
            targetX={idx * spacing - offset}
            tone={tone}
            pointerTag={pointerTag}
            hasNext={Boolean(node.nextId) && idx < nodes.length - 1}
            hasPrev={mode === 'doubly' && idx > 0}
            isCircularTail={mode === 'circular' && idx === nodes.length - 1}
          />
        );
      })}

      {/* Circular Linked List Return Link (TAIL -> HEAD) */}
      {mode === 'circular' && nodes.length > 0 && (
        <group position={[0, -0.98, 0]}>
          {/* Horizontal return bar under all nodes */}
          <mesh>
            <boxGeometry args={[loopWidth + 0.8, 0.06, 0.06]} />
            <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={1.1} />
          </mesh>
          {/* Right riser from TAIL */}
          <mesh position={[(loopWidth + 0.8) / 2, 0.48, 0]}>
            <boxGeometry args={[0.06, 0.96, 0.06]} />
            <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={1.1} />
          </mesh>
          {/* Left riser up into HEAD */}
          <mesh position={[-(loopWidth + 0.8) / 2, 0.42, 0]}>
            <boxGeometry args={[0.06, 0.84, 0.06]} />
            <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[-(loopWidth + 0.8) / 2, 0.9, 0]}>
            <coneGeometry args={[0.13, 0.24, 16]} />
            <meshStandardMaterial color="#e879f9" emissive="#a855f7" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}
    </group>
  );
};
