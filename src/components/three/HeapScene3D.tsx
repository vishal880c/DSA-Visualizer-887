import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { HeapStepState } from '../../dsa/types';

interface PositionedHeapNode {
  id: string;
  value: number;
  index: number;
  x: number;
  y: number;
}

function layoutHeap(items: { id: string; value: number }[]): PositionedHeapNode[] {
  return items.map((item, idx) => {
    const level = Math.floor(Math.log2(idx + 1));
    const levelStart = Math.pow(2, level) - 1;
    const posInLevel = idx - levelStart;
    const slotsInLevel = Math.pow(2, level);
    const totalSpan = 9.2;
    const slotWidth = totalSpan / slotsInLevel;
    const x = -totalSpan / 2 + slotWidth * (posInLevel + 0.5);
    const y = 2.6 - level * 1.45;
    return { id: item.id, value: item.value, index: idx, x, y };
  });
}

const HeapNodeMesh: React.FC<{ node: PositionedHeapNode; tone: NodeVisualTone }> = ({ node, tone }) => {
  const groupRef = useRef<THREE.Group>(null);
  const valTex = useMemo(
    () =>
      createLabelTexture(String(node.value), {
        width: 160,
        height: 112,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 54,
      }),
    [node.value, tone],
  );
  const idxTex = useMemo(
    () =>
      createLabelTexture(`[${node.index}]`, {
        width: 96,
        height: 48,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: '#475569',
        color: '#94a3b8',
        fontSize: 26,
      }),
    [node.index],
  );

  useEffect(() => () => valTex.dispose(), [valTex]);
  useEffect(() => () => idxTex.dispose(), [idxTex]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, node.x, 10, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, node.y, 10, delta);
    const targetScale = tone === 'active' || tone === 'swap' || tone === 'found' ? 1.15 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 10, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const palette = TONE_COLORS[tone];
  return (
    <group ref={groupRef} position={[node.x, node.y, 0]}>
      <mesh>
        <sphereGeometry args={[0.44, 24, 24]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.7}
          metalness={0.5}
          roughness={0.22}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.04, 10, 26]} />
        <meshStandardMaterial color={palette.rim} emissive={palette.emissive} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0, 0.48]}>
        <planeGeometry args={[0.64, 0.44]} />
        <meshBasicMaterial map={valTex} transparent />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <planeGeometry args={[0.48, 0.24]} />
        <meshBasicMaterial map={idxTex} transparent />
      </mesh>
    </group>
  );
};

const HeapEdge: React.FC<{ from: PositionedHeapNode; to: PositionedHeapNode }> = ({ from, to }) => {
  const { mid, length, quaternion } = useMemo(() => {
    const s = new THREE.Vector3(from.x, from.y, -0.05);
    const e = new THREE.Vector3(to.x, to.y, -0.05);
    const d = new THREE.Vector3().subVectors(e, s);
    return {
      mid: new THREE.Vector3().addVectors(s, e).multiplyScalar(0.5),
      length: d.length(),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
    };
  }, [from.x, from.y, to.x, to.y]);

  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[0.032, 0.032, length, 8]} />
      <meshStandardMaterial color="#334155" emissive="#1e293b" emissiveIntensity={0.35} />
    </mesh>
  );
};

const HeapArrayTile: React.FC<{ value: number; index: number; total: number; tone: NodeVisualTone }> = ({
  value,
  index,
  total,
  tone,
}) => {
  const tex = useMemo(
    () =>
      createLabelTexture(`${value}`, {
        width: 112,
        height: 80,
        bg: 'rgba(8, 15, 34, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 40,
      }),
    [value, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const spacing = Math.min(0.85, 10.5 / Math.max(1, total));
  const x = (index - (total - 1) / 2) * spacing;
  const palette = TONE_COLORS[tone];

  return (
    <group position={[x, -2.35, 0.8]}>
      <mesh>
        <boxGeometry args={[spacing * 0.84, 0.55, 0.35]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.65}
        />
      </mesh>
      <mesh position={[0, 0, 0.2]}>
        <planeGeometry args={[spacing * 0.72, 0.42]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

export const HeapScene3D: React.FC<{ state: HeapStepState }> = ({ state }) => {
  const positioned = useMemo(() => layoutHeap(state.items), [state.items]);

  const getTone = (idx: number): NodeVisualTone => {
    if (state.swappingIndices.includes(idx)) return 'swap';
    if (state.activeIndex === idx) return 'active';
    if (state.compareIndex === idx) return 'compare';
    if (idx === 0) return 'found';
    return 'default';
  };

  return (
    <group position={[0, 0.5, 0]}>
      {positioned.map((node) => {
        if (node.index === 0) return null;
        const parentIdx = Math.floor((node.index - 1) / 2);
        const parent = positioned[parentIdx];
        if (!parent) return null;
        return <HeapEdge key={`e-${parent.id}-${node.id}`} from={parent} to={node} />;
      })}

      {positioned.map((node) => (
        <HeapNodeMesh key={node.id} node={node} tone={getTone(node.index)} />
      ))}

      {state.items.map((item, idx) => (
        <HeapArrayTile
          key={`arr-${item.id}`}
          value={item.value}
          index={idx}
          total={state.items.length}
          tone={getTone(idx)}
        />
      ))}
    </group>
  );
};
