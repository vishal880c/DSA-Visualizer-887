import React, { useEffect, useMemo } from 'react';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { HashEntry, HashStepState } from '../../dsa/types';

const BucketPedestal: React.FC<{
  index: number;
  x: number;
  isActive: boolean;
  isProbed: boolean;
}> = ({ index, x, isActive, isProbed }) => {
  const tex = useMemo(
    () =>
      createLabelTexture(`[${index}]`, {
        width: 120,
        height: 72,
        bg: isActive ? 'rgba(14, 116, 144, 0.95)' : 'rgba(15, 23, 42, 0.94)',
        border: isActive ? '#22d3ee' : isProbed ? '#a855f7' : '#334155',
        color: '#f8fafc',
        fontSize: 34,
      }),
    [index, isActive, isProbed],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const tone: NodeVisualTone = isActive ? 'active' : isProbed ? 'compare' : 'default';
  const pal = TONE_COLORS[tone];

  return (
    <group position={[x, -1.0, 0]}>
      <mesh>
        <boxGeometry args={[1.18, 0.55, 0.9]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={isActive ? 0.7 : isProbed ? 0.45 : 0.18}
          metalness={0.4}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0, 0.47]}>
        <planeGeometry args={[0.92, 0.44]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

const EntryBlock: React.FC<{
  entry: HashEntry | 'TOMBSTONE';
  x: number;
  y: number;
  tone: NodeVisualTone;
  isMap: boolean;
}> = ({ entry, x, y, tone, isMap }) => {
  const label =
    entry === 'TOMBSTONE'
      ? 'DEL'
      : isMap
        ? `${entry.key}:${entry.value ?? ''}`
        : entry.key;

  const tex = useMemo(
    () =>
      createLabelTexture(label, {
        width: 192,
        height: 96,
        bg: entry === 'TOMBSTONE' ? 'rgba(127, 29, 29, 0.92)' : 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: label.length > 6 ? 34 : 42,
      }),
    [label, entry, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const pal = TONE_COLORS[tone];

  return (
    <group position={[x, y, 0]}>
      <mesh>
        <boxGeometry args={[1.15, 0.72, 0.72]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={tone === 'default' ? 0.25 : 0.75}
          metalness={0.45}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 0, 0.38]}>
        <planeGeometry args={[1.02, 0.56]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

export const HashingScene3D: React.FC<{ state: HashStepState }> = ({ state }) => {
  const spacing = 1.48;
  const half = (state.capacity - 1) / 2;
  const isMap = state.structureMode === 'hashmap';

  return (
    <group position={[0, 0.2, 0]}>
      {Array.from({ length: state.capacity }, (_, i) => {
        const x = (i - half) * spacing;
        const isActive = state.activeBucket === i;
        const isProbed = state.probedIndices.includes(i);

        return (
          <React.Fragment key={`bucket-${i}`}>
            <BucketPedestal index={i} x={x} isActive={isActive} isProbed={isProbed} />

            {state.collisionMode === 'chaining'
              ? state.buckets[i].map((entry, depth) => {
                  let tone: NodeVisualTone = 'default';
                  if (state.foundEntryId === entry.id) tone = 'found';
                  else if (state.activeEntryId === entry.id) tone = 'active';
                  const y = 0.05 + depth * 0.96;
                  return (
                    <React.Fragment key={entry.id}>
                      <mesh position={[x, y - 0.5, 0]}>
                        <cylinderGeometry args={[0.04, 0.04, 0.48, 8]} />
                        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.6} />
                      </mesh>
                      <EntryBlock entry={entry} x={x} y={y} tone={tone} isMap={isMap} />
                    </React.Fragment>
                  );
                })
              : (() => {
                  const slot = state.probingSlots[i];
                  if (!slot) return null;
                  let tone: NodeVisualTone = 'default';
                  if (slot === 'TOMBSTONE') tone = 'delete';
                  else if (state.foundEntryId === slot.id) tone = 'found';
                  else if (state.activeEntryId === slot.id) tone = 'insert';
                  else if (isActive) tone = 'active';
                  return <EntryBlock entry={slot} x={x} y={0.05} tone={tone} isMap={isMap} />;
                })()}
          </React.Fragment>
        );
      })}
    </group>
  );
};
