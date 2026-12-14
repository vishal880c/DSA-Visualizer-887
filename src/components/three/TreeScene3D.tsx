import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import { layoutTreeNodes } from '../../dsa/treeEngine';
import type { PositionedTreeNode, TreeStepState } from '../../dsa/types';

interface TreeNodeMeshProps {
  node: PositionedTreeNode;
  tone: NodeVisualTone;
  isRoot: boolean;
  showBalance: boolean;
}

const TreeNodeMesh: React.FC<TreeNodeMeshProps> = ({ node, tone, isRoot, showBalance }) => {
  const groupRef = useRef<THREE.Group>(null);

  const valueTexture = useMemo(
    () =>
      createLabelTexture(String(node.value), {
        width: 192,
        height: 128,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 58,
      }),
    [node.value, tone],
  );

  const rootTexture = useMemo(() => {
    if (!isRoot) return null;
    return createLabelTexture('ROOT', {
      width: 160,
      height: 64,
      bg: 'rgba(8, 47, 73, 0.95)',
      border: '#38bdf8',
      color: '#67e8f9',
      fontSize: 28,
    });
  }, [isRoot]);

  const bfTexture = useMemo(() => {
    if (!showBalance || node.balanceFactor === undefined) return null;
    const bf = node.balanceFactor;
    const imbalanced = Math.abs(bf) > 1;
    return createLabelTexture(`bf=${bf > 0 ? `+${bf}` : bf}`, {
      width: 150,
      height: 58,
      bg: imbalanced ? 'rgba(127, 29, 29, 0.92)' : 'rgba(15, 23, 42, 0.9)',
      border: imbalanced ? '#f43f5e' : '#38bdf8',
      color: imbalanced ? '#fda4af' : '#7dd3fc',
      fontSize: 26,
    });
  }, [showBalance, node.balanceFactor]);

  useEffect(() => () => valueTexture.dispose(), [valueTexture]);
  useEffect(() => () => rootTexture?.dispose(), [rootTexture]);
  useEffect(() => () => bfTexture?.dispose(), [bfTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, node.x, 9, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, node.y, 9, delta);
    const targetScale = tone === 'active' || tone === 'found' || tone === 'insert' ? 1.14 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 10, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const palette = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[node.x, node.y, 0]}>
      {/* Core Sphere */}
      <mesh>
        <sphereGeometry args={[0.52, 28, 28]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.65}
          metalness={0.5}
          roughness={0.22}
        />
      </mesh>

      {/* Equatorial Neon Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.58, 0.045, 12, 32]} />
        <meshStandardMaterial
          color={palette.rim}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.7 : 1.5}
        />
      </mesh>

      {/* Front Value Plate */}
      <mesh position={[0, 0, 0.56]}>
        <planeGeometry args={[0.76, 0.5]} />
        <meshBasicMaterial map={valueTexture} transparent />
      </mesh>

      {rootTexture && (
        <mesh position={[0, 0.86, 0]}>
          <planeGeometry args={[0.85, 0.34]} />
          <meshBasicMaterial map={rootTexture} transparent />
        </mesh>
      )}

      {bfTexture && (
        <mesh position={[0, -0.78, 0.35]}>
          <planeGeometry args={[0.82, 0.3]} />
          <meshBasicMaterial map={bfTexture} transparent />
        </mesh>
      )}
    </group>
  );
};

interface TreeEdgeProps {
  from: PositionedTreeNode;
  to: PositionedTreeNode;
  highlighted: boolean;
}

const TreeEdge: React.FC<TreeEdgeProps> = ({ from, to, highlighted }) => {
  const { mid, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(from.x, from.y, -0.05);
    const end = new THREE.Vector3(to.x, to.y, -0.05);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid: midpoint, length: len, quaternion: quat };
  }, [from.x, from.y, to.x, to.y]);

  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[highlighted ? 0.055 : 0.035, highlighted ? 0.055 : 0.035, length, 10]} />
      <meshStandardMaterial
        color={highlighted ? '#22d3ee' : '#334155'}
        emissive={highlighted ? '#06b6d4' : '#1e293b'}
        emissiveIntensity={highlighted ? 1.1 : 0.3}
      />
    </mesh>
  );
};

export const TreeScene3D: React.FC<{ state: TreeStepState }> = ({ state }) => {
  const { nodes, rootId, activeNodeId, visitedIds, foundNodeId, insertedNodeId, deletingNodeId } = state;
  const { positioned, edges } = useMemo(() => layoutTreeNodes(nodes, rootId), [nodes, rootId]);

  return (
    <group position={[0, 0.75, 0]}>
      {edges.map((edge) => {
        const highlighted =
          visitedIds.includes(edge.from.id) && visitedIds.includes(edge.to.id);
        return (
          <TreeEdge
            key={`${edge.from.id}-${edge.to.id}`}
            from={edge.from}
            to={edge.to}
            highlighted={highlighted}
          />
        );
      })}

      {positioned.map((node) => {
        let tone: NodeVisualTone = 'default';
        if (deletingNodeId === node.id) tone = 'delete';
        else if (foundNodeId === node.id) tone = 'found';
        else if (insertedNodeId === node.id) tone = 'insert';
        else if (activeNodeId === node.id) tone = 'active';
        else if (visitedIds.includes(node.id)) tone = 'compare';

        return (
          <TreeNodeMesh
            key={node.id}
            node={node}
            tone={tone}
            isRoot={node.id === rootId}
            showBalance={state.mode === 'avl'}
          />
        );
      })}
    </group>
  );
};
