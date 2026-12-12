import React, { useEffect, useMemo } from 'react';
import { createLabelTexture, TONE_COLORS, type NodeVisualTone } from './NeonTextures';
import type { RecursionStepState, RecursionTreeNode } from '../../dsa/types';

const QueenPiece: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, 0.45, z]}>
    <mesh position={[0, -0.18, 0]}>
      <cylinderGeometry args={[0.24, 0.34, 0.3, 18]} />
      <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.6} metalness={0.7} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.12, 0]}>
      <cylinderGeometry args={[0.16, 0.22, 0.36, 16]} />
      <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.65} metalness={0.7} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.4, 0]}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.9} metalness={0.6} roughness={0.2} />
    </mesh>
  </group>
);

const TreeNodePlate: React.FC<{
  node: RecursionTreeNode;
  x: number;
  y: number;
  isActive: boolean;
}> = ({ node, x, y, isActive }) => {
  const tone: NodeVisualTone = isActive
    ? 'active'
    : node.status === 'solution'
      ? 'found'
      : node.status === 'pruned'
        ? 'delete'
        : node.status === 'valid'
          ? 'insert'
          : 'default';

  const tex = useMemo(
    () =>
      createLabelTexture(node.label, {
        width: 144,
        height: 80,
        bg: 'rgba(6, 12, 28, 0.94)',
        border: TONE_COLORS[tone].rim,
        color: '#f8fafc',
        fontSize: 34,
      }),
    [node.label, tone],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  const pal = TONE_COLORS[tone];

  return (
    <group position={[x, y, 0]}>
      <mesh>
        <boxGeometry args={[0.92, 0.48, 0.3]} />
        <meshStandardMaterial
          color={pal.base}
          emissive={pal.emissive}
          emissiveIntensity={isActive ? 0.9 : 0.35}
        />
      </mesh>
      <mesh position={[0, 0, 0.17]}>
        <planeGeometry args={[0.84, 0.42]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
    </group>
  );
};

export const RecursionScene3D: React.FC<{ state: RecursionStepState }> = ({ state }) => {
  if (state.algorithm === 'nqueens') {
    const n = state.n;
    const cellSize = 1.25;
    const offset = ((n - 1) * cellSize) / 2;

    return (
      <group position={[0, -0.4, 0]}>
        {Array.from({ length: n }, (_, r) =>
          Array.from({ length: n }, (_, c) => {
            const x = c * cellSize - offset;
            const z = r * cellSize - offset;
            const isDarkSq = (r + c) % 2 === 1;
            const isQueen = state.board[r] === c;
            const isConflict =
              state.conflictCell?.[0] === r && state.conflictCell?.[1] === c;
            const isTesting =
              state.testingCell?.[0] === r && state.testingCell?.[1] === c;

            const color = isConflict
              ? '#be123c'
              : isTesting
                ? '#0284c7'
                : isQueen
                  ? '#047857'
                  : isDarkSq
                    ? '#0f172a'
                    : '#1e293b';

            return (
              <React.Fragment key={`sq-${r}-${c}`}>
                <mesh position={[x, 0, z]}>
                  <boxGeometry args={[cellSize * 0.94, 0.22, cellSize * 0.94]} />
                  <meshStandardMaterial
                    color={color}
                    emissive={isConflict ? '#f43f5e' : isTesting ? '#06b6d4' : isQueen ? '#10b981' : '#0f172a'}
                    emissiveIntensity={isConflict || isTesting || isQueen ? 0.65 : 0.15}
                    metalness={0.35}
                    roughness={0.4}
                  />
                </mesh>
                {isQueen && <QueenPiece x={x} z={z} />}
              </React.Fragment>
            );
          }),
        )}
      </group>
    );
  }

  // Subsets / Permutations 3D Call Tree
  const positioned = useMemo(() => {
    const visible = state.treeNodes.slice(-24);
    const byDepth: Record<number, RecursionTreeNode[]> = {};
    for (const node of visible) {
      if (!byDepth[node.depth]) byDepth[node.depth] = [];
      byDepth[node.depth].push(node);
    }
    const coords: Record<string, { x: number; y: number; node: RecursionTreeNode }> = {};
    for (const [dStr, list] of Object.entries(byDepth)) {
      const d = Number(dStr);
      const spacing = Math.min(1.35, 10.5 / Math.max(1, list.length));
      list.forEach((node, idx) => {
        coords[node.id] = {
          x: (idx - (list.length - 1) / 2) * spacing,
          y: 2.5 - d * 1.35,
          node,
        };
      });
    }
    return coords;
  }, [state.treeNodes]);

  return (
    <group position={[0, 0.2, 0]}>
      {Object.values(positioned).map(({ node, x, y }) => {
        const parent = node.parentId ? positioned[node.parentId] : null;
        return (
          <React.Fragment key={node.id}>
            {parent && (
              <mesh
                position={[(parent.x + x) / 2, (parent.y + y) / 2, -0.1]}
                rotation={[0, 0, Math.atan2(y - parent.y, x - parent.x) - Math.PI / 2]}
              >
                <cylinderGeometry
                  args={[0.025, 0.025, Math.hypot(x - parent.x, y - parent.y), 8]}
                />
                <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.45} />
              </mesh>
            )}
            <TreeNodePlate
              node={node}
              x={x}
              y={y}
              isActive={state.activeTreeNodeId === node.id}
            />
          </React.Fragment>
        );
      })}
    </group>
  );
};
