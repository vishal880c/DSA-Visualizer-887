import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import { layoutTrieNodes } from '../../dsa/trieEngine';
import type { PositionedTrieNode, TrieStepState } from '../../dsa/types';

const TrieNodeMesh: React.FC<{ node: PositionedTrieNode; tone: NodeVisualTone }> = ({ node, tone }) => {
  const groupRef = useRef<THREE.Group>(null);
  const tex = useMemo(
    () =>
      createLabelTexture(node.char === 'ROOT' ? 'ROOT' : node.char.toUpperCase(), {
        width: node.char === 'ROOT' ? 160 : 128,
        height: 112,
        bg: node.isEndOfWord ? 'rgba(4, 120, 87, 0.94)' : 'rgba(6, 12, 28, 0.94)',
        border: node.isEndOfWord ? '#34d399' : TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: node.char === 'ROOT' ? 36 : 56,
      }),
    [node.char, node.isEndOfWord, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, node.x, 9, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, node.y, 9, delta);
    const targetScale = tone === 'active' || tone === 'found' || tone === 'insert' ? 1.16 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 10, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const pal = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[node.x, node.y, 0]}>
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.72}
          metalness={0.48}
          roughness={0.22}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.045, 10, 28]} />
        <meshStandardMaterial
          color={node.isEndOfWord ? '#34d399' : pal.rim}
          emissive={node.isEndOfWord ? '#10b981' : pal.emissive}
          emissiveIntensity={node.isEndOfWord ? 1.5 : 0.8}
        />
      </mesh>
      <mesh position={[0, 0, 0.46]}>
        <planeGeometry args={[node.char === 'ROOT' ? 0.76 : 0.56, 0.46]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

const TrieEdgeMesh: React.FC<{ from: PositionedTrieNode; to: PositionedTrieNode; active: boolean }> = ({
  from,
  to,
  active,
}) => {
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
      <cylinderGeometry args={[active ? 0.055 : 0.03, active ? 0.055 : 0.03, length, 8]} />
      <meshStandardMaterial
        color={active ? '#22d3ee' : '#334155'}
        emissive={active ? '#06b6d4' : '#1e293b'}
        emissiveIntensity={active ? 1.1 : 0.3}
      />
    </mesh>
  );
};

export const TrieScene3D: React.FC<{ state: TrieStepState }> = ({ state }) => {
  const { positioned, edges } = useMemo(
    () => layoutTrieNodes(state.nodes, state.rootId),
    [state.nodes, state.rootId],
  );

  return (
    <group position={[0, 0.5, 0]}>
      {edges.map((e) => {
        const active =
          state.highlightedPathIds.includes(e.from.id) && state.highlightedPathIds.includes(e.to.id);
        return <TrieEdgeMesh key={`${e.from.id}-${e.to.id}`} from={e.from} to={e.to} active={active} />;
      })}
      {positioned.map((node) => {
        let tone: NodeVisualTone = 'default';
        if (state.deletingNodeId === node.id) tone = 'delete';
        else if (state.foundNodeIds.includes(node.id)) tone = 'found';
        else if (state.insertedNodeId === node.id) tone = 'insert';
        else if (state.activeNodeId === node.id) tone = 'active';
        else if (state.highlightedPathIds.includes(node.id)) tone = 'compare';
        else if (node.isEndOfWord) tone = 'sorted';
        return <TrieNodeMesh key={node.id} node={node} tone={tone} />;
      })}
    </group>
  );
};
