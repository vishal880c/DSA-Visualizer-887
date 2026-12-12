import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { GraphEdgeData, GraphNodeData, GraphStepState } from '../../dsa/types';

const GraphNodeMesh: React.FC<{
  node: GraphNodeData;
  tone: NodeVisualTone;
  distLabel?: string;
}> = ({ node, tone, distLabel }) => {
  const groupRef = useRef<THREE.Group>(null);

  const labelTex = useMemo(
    () =>
      createLabelTexture(node.label, {
        width: 144,
        height: 120,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 60,
      }),
    [node.label, tone],
  );

  const distTex = useMemo(() => {
    if (!distLabel) return null;
    return createLabelTexture(`d=${distLabel}`, {
      width: 144,
      height: 56,
      bg: 'rgba(15, 23, 42, 0.94)',
      border: '#a855f7',
      color: '#e9d5ff',
      fontSize: 28,
    });
  }, [distLabel]);

  useEffect(() => () => labelTex.dispose(), [labelTex]);
  useEffect(() => () => distTex?.dispose(), [distTex]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetScale = tone === 'active' || tone === 'found' ? 1.18 : 1;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 10, delta);
    groupRef.current.scale.set(s, s, s);
  });

  const palette = TONE_COLORS[tone];

  return (
    <group ref={groupRef} position={[node.x, node.y, node.z]}>
      <mesh>
        <sphereGeometry args={[0.46, 26, 26]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.7}
          metalness={0.5}
          roughness={0.22}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.54, 0.04, 10, 28]} />
        <meshStandardMaterial
          color={palette.rim}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.65 : 1.4}
        />
      </mesh>
      <mesh position={[0, 0, 0.52]}>
        <planeGeometry args={[0.62, 0.5]} />
        <meshBasicMaterial map={labelTex} transparent />
      </mesh>
      {distTex && (
        <mesh position={[0, 0.78, 0]}>
          <planeGeometry args={[0.78, 0.3]} />
          <meshBasicMaterial map={distTex} transparent />
        </mesh>
      )}
    </group>
  );
};

const GraphEdgeMesh: React.FC<{
  edge: GraphEdgeData;
  from: GraphNodeData;
  to: GraphNodeData;
  directed: boolean;
  status: 'default' | 'active' | 'mst' | 'rejected';
}> = ({ edge, from, to, directed, status }) => {
  const { mid, length, quaternion, arrowPos } = useMemo(() => {
    const start = new THREE.Vector3(from.x, from.y, from.z);
    const end = new THREE.Vector3(to.x, to.y, to.z);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.01, dir.length());
    const unit = dir.clone().normalize();
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
    const arrow = new THREE.Vector3().copy(end).addScaledVector(unit, -0.68);
    return { mid: midpoint, length: len, quaternion: quat, arrowPos: arrow };
  }, [from.x, from.y, from.z, to.x, to.y, to.z]);

  const weightTex = useMemo(
    () =>
      createLabelTexture(String(edge.weight), {
        width: 96,
        height: 64,
        bg:
          status === 'mst'
            ? 'rgba(4, 120, 87, 0.95)'
            : status === 'active'
              ? 'rgba(14, 116, 144, 0.95)'
              : 'rgba(15, 23, 42, 0.92)',
        border: status === 'mst' ? '#34d399' : status === 'active' ? '#22d3ee' : '#475569',
        color: '#f8fafc',
        fontSize: 34,
      }),
    [edge.weight, status],
  );

  useEffect(() => () => weightTex.dispose(), [weightTex]);

  const color =
    status === 'mst'
      ? '#10b981'
      : status === 'active'
        ? '#06b6d4'
        : status === 'rejected'
          ? '#f43f5e'
          : '#334155';

  const radius = status === 'mst' || status === 'active' ? 0.055 : 0.032;

  return (
    <group>
      <mesh position={mid} quaternion={quaternion}>
        <cylinderGeometry args={[radius, radius, length, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={status === 'default' ? 0.25 : 1.1}
        />
      </mesh>
      {directed && (
        <mesh position={arrowPos} quaternion={quaternion}>
          <coneGeometry args={[0.13, 0.34, 12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
        </mesh>
      )}
      <mesh position={[mid.x, mid.y + 0.16, mid.z + 0.15]}>
        <planeGeometry args={[0.45, 0.3]} />
        <meshBasicMaterial map={weightTex} transparent />
      </mesh>
    </group>
  );
};

export const GraphScene3D: React.FC<{ state: GraphStepState }> = ({ state }) => {
  const nodeMap = useMemo(() => {
    const map: Record<string, GraphNodeData> = {};
    for (const n of state.nodes) map[n.id] = n;
    return map;
  }, [state.nodes]);

  return (
    <group position={[0, -0.7, 0]}>
      {state.edges.map((edge) => {
        const from = nodeMap[edge.from];
        const to = nodeMap[edge.to];
        if (!from || !to) return null;
        let status: 'default' | 'active' | 'mst' | 'rejected' = 'default';
        if (state.activeEdgeId === edge.id) status = 'active';
        else if (state.mstOrPathEdgeIds.includes(edge.id)) status = 'mst';
        else if (state.rejectedEdgeIds.includes(edge.id)) status = 'rejected';

        return (
          <GraphEdgeMesh
            key={edge.id}
            edge={edge}
            from={from}
            to={to}
            directed={state.directed}
            status={status}
          />
        );
      })}

      {state.nodes.map((node) => {
        let tone: NodeVisualTone = 'default';
        if (state.activeNodeId === node.id) tone = 'active';
        else if (state.order.includes(node.id) && state.mstOrPathEdgeIds.length > 0 && state.algorithm === 'dijkstra')
          tone = 'found';
        else if (state.visitedNodeIds.includes(node.id)) tone = 'sorted';
        else if (state.frontierIds.includes(node.id)) tone = 'compare';

        const distVal = state.distances[node.id];
        return (
          <GraphNodeMesh
            key={node.id}
            node={node}
            tone={tone}
            distLabel={distVal !== undefined ? String(distVal) : undefined}
          />
        );
      })}
    </group>
  );
};
