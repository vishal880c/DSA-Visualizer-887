import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { DsuStepState } from '../../dsa/types';

interface DsuPos {
  id: number;
  x: number;
  y: number;
  rank: number;
  isRoot: boolean;
}

const DsuNodeMesh: React.FC<{ node: DsuPos; tone: NodeVisualTone }> = ({ node, tone }) => {
  const palette = TONE_COLORS[tone];
  const valTex = useMemo(
    () =>
      createLabelTexture(String(node.id), {
        width: 160,
        height: 120,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: palette.rim,
        color: '#f8fafc',
        fontSize: 58,
      }),
    [node.id, palette.rim],
  );
  const rankTex = useMemo(
    () =>
      createLabelTexture(node.isRoot ? `ROOT · r=${node.rank}` : `r=${node.rank}`, {
        width: 170,
        height: 54,
        bg: 'rgba(15, 23, 42, 0.9)',
        border: node.isRoot ? '#22d3ee' : 'rgba(148,163,184,0.35)',
        color: node.isRoot ? '#67e8f9' : '#94a3b8',
        fontSize: 24,
      }),
    [node.isRoot, node.rank],
  );

  useEffect(() => () => valTex.dispose(), [valTex]);
  useEffect(() => () => rankTex.dispose(), [rankTex]);

  return (
    <group position={[node.x, node.y, 0]}>
      <mesh>
        <sphereGeometry args={[0.46, 26, 26]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.65}
          metalness={0.5}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0, 0, 0.49]}>
        <planeGeometry args={[0.64, 0.44]} />
        <meshBasicMaterial map={valTex} transparent />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <planeGeometry args={[0.92, 0.3]} />
        <meshBasicMaterial map={rankTex} transparent />
      </mesh>
    </group>
  );
};

const DsuEdge: React.FC<{ from: DsuPos; to: DsuPos; compressed: boolean }> = ({
  from,
  to,
  compressed,
}) => {
  const { mid, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(from.x, from.y, -0.05);
    const end = new THREE.Vector3(to.x, to.y, -0.05);
    const dir = new THREE.Vector3().subVectors(end, start);
    return {
      mid: new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5),
      length: dir.length(),
      quaternion: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize(),
      ),
    };
  }, [from.x, from.y, to.x, to.y]);

  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[compressed ? 0.05 : 0.032, compressed ? 0.05 : 0.032, length, 8]} />
      <meshStandardMaterial
        color={compressed ? '#34d399' : '#38bdf8'}
        emissive={compressed ? '#10b981' : '#0284c7'}
        emissiveIntensity={compressed ? 1.2 : 0.5}
      />
    </mesh>
  );
};

export const DsuScene3D: React.FC<{ state: DsuStepState }> = ({ state }) => {
  const { size, parent, rank, activeNodes, highlightedRoot, compressedNodes } = state;

  const { positioned, edges } = useMemo(() => {
    const depthOf = (x: number): number => {
      let d = 0;
      let curr = x;
      while (parent[curr] !== curr && d < size) {
        curr = parent[curr];
        d += 1;
      }
      return d;
    };

    const children: number[][] = Array.from({ length: size }, () => []);
    const roots: number[] = [];
    for (let i = 0; i < size; i++) {
      if (parent[i] === i) roots.push(i);
      else children[parent[i]].push(i);
    }

    const order: number[] = [];
    const dfsOrder = (u: number) => {
      order.push(u);
      for (const ch of children[u]) dfsOrder(ch);
    };
    for (const r of roots) dfsOrder(r);

    const spacing = 1.38;
    const offset = ((order.length - 1) * spacing) / 2;
    const map = new Map<number, DsuPos>();
    order.forEach((id, idx) => {
      const d = depthOf(id);
      map.set(id, {
        id,
        x: idx * spacing - offset,
        y: 1.8 - d * 1.55,
        rank: rank[id] ?? 0,
        isRoot: parent[id] === id,
      });
    });

    const list = Array.from(map.values());
    const edgeList: { from: DsuPos; to: DsuPos; compressed: boolean }[] = [];
    for (let i = 0; i < size; i++) {
      if (parent[i] !== i) {
        const childPos = map.get(i);
        const parentPos = map.get(parent[i]);
        if (childPos && parentPos) {
          edgeList.push({
            from: parentPos,
            to: childPos,
            compressed: compressedNodes.includes(i),
          });
        }
      }
    }
    return { positioned: list, edges: edgeList };
  }, [size, parent, rank, compressedNodes]);

  return (
    <group position={[0, 0, 0]}>
      {edges.map((e) => (
        <DsuEdge key={`de-${e.from.id}-${e.to.id}`} from={e.from} to={e.to} compressed={e.compressed} />
      ))}
      {positioned.map((node) => {
        let tone: NodeVisualTone = 'default';
        if (highlightedRoot === node.id) tone = 'found';
        else if (compressedNodes.includes(node.id)) tone = 'insert';
        else if (activeNodes.includes(node.id)) tone = 'active';

        return <DsuNodeMesh key={`dn-${node.id}`} node={node} tone={tone} />;
      })}
    </group>
  );
};
