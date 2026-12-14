import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { SegmentTreeNodeView, SegmentTreeStepState } from '../../dsa/types';

interface SegPos extends SegmentTreeNodeView {
  x: number;
  y: number;
}

const SegNodeMesh: React.FC<{ node: SegPos }> = ({ node }) => {
  const tone: NodeVisualTone =
    node.status === 'active'
      ? 'active'
      : node.status === 'covered'
        ? 'found'
        : node.status === 'updated'
          ? 'insert'
          : node.status === 'partial'
            ? 'compare'
            : 'default';

  const palette = TONE_COLORS[tone];
  const valTex = useMemo(
    () =>
      createLabelTexture(String(node.value), {
        width: 170,
        height: 110,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: palette.rim,
        color: '#f8fafc',
        fontSize: 52,
      }),
    [node.value, palette.rim],
  );
  const rangeTex = useMemo(
    () =>
      createLabelTexture(`[${node.rangeStart}..${node.rangeEnd}]`, {
        width: 150,
        height: 54,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: 'rgba(148,163,184,0.35)',
        color: '#94a3b8',
        fontSize: 25,
      }),
    [node.rangeStart, node.rangeEnd],
  );

  useEffect(() => () => valTex.dispose(), [valTex]);
  useEffect(() => () => rangeTex.dispose(), [rangeTex]);

  return (
    <group position={[node.x, node.y, 0]}>
      <mesh>
        <sphereGeometry args={[0.45, 24, 24]} />
        <meshStandardMaterial
          color={palette.base}
          emissive={palette.emissive}
          emissiveIntensity={tone === 'default' ? 0.22 : 0.65}
          metalness={0.5}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0, 0, 0.48]}>
        <planeGeometry args={[0.68, 0.44]} />
        <meshBasicMaterial map={valTex} transparent />
      </mesh>
      <mesh position={[0, -0.66, 0.2]}>
        <planeGeometry args={[0.8, 0.28]} />
        <meshBasicMaterial map={rangeTex} transparent />
      </mesh>
    </group>
  );
};

const SegEdge: React.FC<{ from: SegPos; to: SegPos; highlighted: boolean }> = ({
  from,
  to,
  highlighted,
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
      <cylinderGeometry args={[highlighted ? 0.045 : 0.03, highlighted ? 0.045 : 0.03, length, 8]} />
      <meshStandardMaterial
        color={highlighted ? '#22d3ee' : '#334155'}
        emissive={highlighted ? '#06b6d4' : '#1e293b'}
        emissiveIntensity={highlighted ? 1.0 : 0.3}
      />
    </mesh>
  );
};

export const SegmentTreeScene3D: React.FC<{ state: SegmentTreeStepState }> = ({ state }) => {
  const { nodes, baseArray } = state;

  const { positioned, edges } = useMemo(() => {
    const n = Math.max(1, baseArray.length);
    const map = new Map<number, SegPos>();
    const pos: SegPos[] = nodes.map((nd) => {
      const depth = Math.floor(Math.log2(nd.treeIdx));
      const midRange = (nd.rangeStart + nd.rangeEnd) / 2;
      const x = (midRange - (n - 1) / 2) * 1.45;
      const y = 2.4 - depth * 1.65;
      const item: SegPos = { ...nd, x, y };
      map.set(nd.treeIdx, item);
      return item;
    });
    const edgeList: { from: SegPos; to: SegPos; highlighted: boolean }[] = [];
    for (const nd of pos) {
      const parentIdx = Math.floor(nd.treeIdx / 2);
      const parent = map.get(parentIdx);
      if (parent) {
        edgeList.push({
          from: parent,
          to: nd,
          highlighted: nd.status !== 'idle' && parent.status !== 'idle',
        });
      }
    }
    return { positioned: pos, edges: edgeList };
  }, [nodes, baseArray.length]);

  return (
    <group position={[0, 0.1, 0]}>
      {edges.map((e) => (
        <SegEdge key={`se-${e.from.treeIdx}-${e.to.treeIdx}`} from={e.from} to={e.to} highlighted={e.highlighted} />
      ))}
      {positioned.map((nd) => (
        <SegNodeMesh key={`sn-${nd.treeIdx}`} node={nd} />
      ))}
    </group>
  );
};
