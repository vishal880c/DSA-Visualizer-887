import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { GreedyStepState, HuffmanNodeItem } from '../../dsa/types';

const ActivityBar: React.FC<{
  name: string;
  start: number;
  end: number;
  rowIndex: number;
  totalRows: number;
  tone: NodeVisualTone;
}> = ({ name, start, end, rowIndex, totalRows, tone }) => {
  const width = Math.max(0.6, (end - start) * 0.72);
  const x = ((start + end) / 2 - 5.5) * 0.72;
  const y = ((totalRows - 1) / 2 - rowIndex) * 0.62 + 0.5;
  const tex = useMemo(
    () =>
      createLabelTexture(`${name} [${start},${end}]`, {
        width: 192,
        height: 64,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 28,
      }),
    [name, start, end, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const pal = TONE_COLORS[tone];
  return (
    <group position={[x, y, 0]}>
      <mesh>
        <boxGeometry args={[width, 0.4, 0.45]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.75}
        />
      </mesh>
      <mesh position={[0, 0, 0.25]}>
        <planeGeometry args={[Math.min(width * 0.92, 1.45), 0.34]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

const KnapsackBlock: React.FC<{
  name: string;
  weight: number;
  value: number;
  takenFraction: number;
  index: number;
  tone: NodeVisualTone;
}> = ({ name, weight, value, takenFraction, index, tone }) => {
  const x = (index - 1) * 2.8;
  const h = Math.max(0.8, value / 38);
  const tex = useMemo(
    () =>
      createLabelTexture(`${name} ${(takenFraction * 100).toFixed(0)}%`, {
        width: 200,
        height: 80,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 30,
      }),
    [name, takenFraction, tone],
  );
  const metaTex = useMemo(
    () =>
      createLabelTexture(`w=${weight} v=${value}`, {
        width: 180,
        height: 56,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: '#475569',
        color: '#cbd5e1',
        fontSize: 26,
      }),
    [weight, value],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => () => metaTex.dispose(), [metaTex]);

  const pal = TONE_COLORS[tone];
  return (
    <group position={[x, h / 2 - 1.0, 0]}>
      <mesh>
        <boxGeometry args={[1.5, h, 1.1]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={tone === 'default' ? 0.22 : 0.75}
        />
      </mesh>
      <mesh position={[0, 0, 0.58]}>
        <planeGeometry args={[1.38, 0.52]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      <mesh position={[0, h / 2 + 0.35, 0]}>
        <planeGeometry args={[1.35, 0.36]} />
        <meshBasicMaterial map={metaTex} transparent />
      </mesh>
    </group>
  );
};

interface PositionedHuff {
  node: HuffmanNodeItem;
  x: number;
  y: number;
}

const HuffNodeMesh: React.FC<{ pos: PositionedHuff; active: boolean }> = ({ pos, active }) => {
  const tone: NodeVisualTone = active ? 'active' : pos.node.leftId ? 'compare' : 'found';
  const tex = useMemo(
    () =>
      createLabelTexture(`${pos.node.label}:${pos.node.freq}`, {
        width: 150,
        height: 84,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 34,
      }),
    [pos.node.label, pos.node.freq, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const pal = TONE_COLORS[tone];

  return (
    <group position={[pos.x, pos.y, 0]}>
      <mesh>
        <sphereGeometry args={[0.4, 20, 20]} />
        <meshStandardMaterial color={pal.base} emissive={pal.emissive} emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[0, 0, 0.44]}>
        <planeGeometry args={[0.8, 0.42]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

export const GreedyScene3D: React.FC<{ state: GreedyStepState }> = ({ state }) => {
  const huffmanLayout = useMemo(() => {
    if (state.algorithm !== 'huffman') return { nodes: [] as PositionedHuff[], edges: [] as [PositionedHuff, PositionedHuff][] };
    const nodes: PositionedHuff[] = [];
    const edges: [PositionedHuff, PositionedHuff][] = [];
    const posMap: Record<string, PositionedHuff> = {};
    let cursor = 0;

    const walk = (id: string, depth: number): number => {
      const n = state.huffmanNodes[id];
      if (!n) return 0;
      if (!n.leftId && !n.rightId) {
        const x = cursor * 1.45;
        cursor++;
        const p = { node: n, x, y: 2.3 - depth * 1.25 };
        posMap[id] = p;
        nodes.push(p);
        return x;
      }
      const lx = n.leftId ? walk(n.leftId, depth + 1) : 0;
      const rx = n.rightId ? walk(n.rightId, depth + 1) : lx;
      const avg = (lx + rx) / 2;
      const p = { node: n, x: avg, y: 2.3 - depth * 1.25 };
      posMap[id] = p;
      nodes.push(p);
      if (n.leftId && posMap[n.leftId]) edges.push([p, posMap[n.leftId]]);
      if (n.rightId && posMap[n.rightId]) edges.push([p, posMap[n.rightId]]);
      return avg;
    };

    for (const rid of state.huffmanRootIds) {
      walk(rid, 0);
      cursor += 0.5;
    }

    if (nodes.length > 0) {
      const minX = Math.min(...nodes.map((n) => n.x));
      const maxX = Math.max(...nodes.map((n) => n.x));
      const c = (minX + maxX) / 2;
      for (const n of nodes) n.x -= c;
    }
    return { nodes, edges };
  }, [state.algorithm, state.huffmanNodes, state.huffmanRootIds]);

  if (state.algorithm === 'activity') {
    return (
      <group>
        {state.activities.map((act, idx) => {
          const tone: NodeVisualTone =
            act.status === 'selected'
              ? 'found'
              : act.status === 'checking'
                ? 'active'
                : act.status === 'rejected'
                  ? 'delete'
                  : 'default';
          return (
            <ActivityBar
              key={act.id}
              name={act.name}
              start={act.start}
              end={act.end}
              rowIndex={idx}
              totalRows={state.activities.length}
              tone={tone}
            />
          );
        })}
      </group>
    );
  }

  if (state.algorithm === 'fractional-knapsack') {
    const fillRatio = Math.min(1, state.knapsackUsed / Math.max(1, state.knapsackCapacity));
    return (
      <group>
        {state.knapsackItems.map((item, idx) => {
          const tone: NodeVisualTone =
            item.status === 'taken'
              ? 'found'
              : item.status === 'partial'
                ? 'swap'
                : item.status === 'checking'
                  ? 'active'
                  : item.status === 'skipped'
                    ? 'delete'
                    : 'default';
          return (
            <KnapsackBlock
              key={item.id}
              name={item.name}
              weight={item.weight}
              value={item.value}
              takenFraction={item.takenFraction}
              index={idx}
              tone={tone}
            />
          );
        })}
        {/* Capacity Gauge Bar at bottom */}
        <group position={[0, -1.35, 1.8]}>
          <mesh>
            <boxGeometry args={[7.2, 0.36, 0.4]} />
            <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.5} />
          </mesh>
          {fillRatio > 0 && (
            <mesh position={[-3.6 + (7.2 * fillRatio) / 2, 0, 0.04]}>
              <boxGeometry args={[7.2 * fillRatio, 0.3, 0.42]} />
              <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.8} />
            </mesh>
          )}
        </group>
      </group>
    );
  }

  return (
    <group>
      {huffmanLayout.edges.map(([from, to], idx) => {
        const s = new THREE.Vector3(from.x, from.y, -0.05);
        const e = new THREE.Vector3(to.x, to.y, -0.05);
        const d = new THREE.Vector3().subVectors(e, s);
        const mid = new THREE.Vector3().addVectors(s, e).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={`he-${idx}`} position={mid} quaternion={quat}>
            <cylinderGeometry args={[0.03, 0.03, d.length(), 8]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.45} />
          </mesh>
        );
      })}
      {huffmanLayout.nodes.map((p) => (
        <HuffNodeMesh key={p.node.id} pos={p} active={state.activeHuffmanIds.includes(p.node.id)} />
      ))}
    </group>
  );
};
