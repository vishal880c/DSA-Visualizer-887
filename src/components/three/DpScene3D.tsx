import React, { useEffect, useMemo } from 'react';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { DpStepState } from '../../dsa/types';

const DpCellMesh: React.FC<{
  value: number | null;
  x: number;
  z: number;
  maxVal: number;
  tone: NodeVisualTone;
}> = ({ value, x, z, maxVal, tone }) => {
  const tex = useMemo(
    () =>
      createLabelTexture(value === null ? '·' : String(value), {
        width: 112,
        height: 80,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: value === null ? '#64748b' : '#f8fafc',
        fontSize: 42,
      }),
    [value, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const height = value !== null && value > 0 ? 0.25 + (value / Math.max(1, maxVal)) * 1.4 : 0.22;
  const pal = TONE_COLORS[tone];

  return (
    <group position={[x, height / 2 - 0.8, z]}>
      <mesh>
        <boxGeometry args={[0.92, height, 0.92]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={tone === 'default' ? 0.2 : 0.72}
          metalness={0.4}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, height / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.78, 0.56]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

const DpAxisLabel: React.FC<{ text: string; x: number; z: number }> = ({ text, x, z }) => {
  const tex = useMemo(
    () =>
      createLabelTexture(text, {
        width: 160,
        height: 64,
        bg: 'rgba(15, 23, 42, 0.92)',
        border: '#334155',
        color: '#94a3b8',
        fontSize: text.length > 6 ? 24 : 30,
      }),
    [text],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={[x, -0.68, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.96, 0.42]} />
      <meshBasicMaterial map={tex} transparent />
    </mesh>
  );
};

export const DpScene3D: React.FC<{ state: DpStepState }> = ({ state }) => {
  const rows = state.table.length;
  const cols = state.table[0]?.length ?? 1;
  const cellSpan = 1.08;
  const offX = ((cols - 1) * cellSpan) / 2;
  const offZ = ((rows - 1) * cellSpan) / 2;

  const maxVal = useMemo(() => {
    let m = 1;
    for (const r of state.table) {
      for (const v of r) if (v !== null && v > m) m = v;
    }
    return m;
  }, [state.table]);

  return (
    <group position={[0, 0.1, 0]}>
      {state.colLabels.map((lbl, c) => (
        <DpAxisLabel key={`col-${c}`} text={lbl} x={c * cellSpan - offX} z={-offZ - 1.0} />
      ))}
      {state.rowLabels.map((lbl, r) => (
        <DpAxisLabel key={`row-${r}`} text={lbl} x={-offX - 1.2} z={r * cellSpan - offZ} />
      ))}

      {state.table.map((row, r) =>
        row.map((val, c) => {
          const isActive = state.activeCell?.[0] === r && state.activeCell?.[1] === c;
          const isDep = state.dependencyCells.some(([dr, dc]) => dr === r && dc === c);
          const isTb = state.tracebackCells.some(([tr, tc]) => tr === r && tc === c);

          let tone: NodeVisualTone = val !== null ? 'sorted' : 'eliminated';
          if (isActive) tone = 'active';
          else if (isTb) tone = 'found';
          else if (isDep) tone = 'compare';

          return (
            <DpCellMesh
              key={`cell-${r}-${c}`}
              value={val}
              x={c * cellSpan - offX}
              z={r * cellSpan - offZ}
              maxVal={maxVal}
              tone={tone}
            />
          );
        }),
      )}
    </group>
  );
};
