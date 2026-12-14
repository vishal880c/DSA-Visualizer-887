import type { AlgorithmStep, DsuStepState } from './types';

export function createInitialDsuState(size = 8): DsuStepState {
  return {
    size,
    parent: Array.from({ length: size }, (_, i) => i),
    rank: new Array(size).fill(0),
    activeNodes: [],
    highlightedRoot: null,
    compressedNodes: [],
  };
}

export function makeDsuIdleStep(state: DsuStepState): AlgorithmStep<DsuStepState> {
  return {
    id: 0,
    description: `Disjoint Set Union ready (${state.size} elements: 0..${state.size - 1}). Run Union(a, b) or Find(x) with Path Compression.`,
    state: {
      ...state,
      parent: [...state.parent],
      rank: [...state.rank],
      activeNodes: [],
      highlightedRoot: null,
      compressedNodes: [],
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Parents: [${state.parent.join(', ')}]`,
    tone: 'idle',
    variables: { elements: state.size },
  };
}

export function buildDsuUnionSteps(
  prev: DsuStepState,
  a: number,
  b: number,
): AlgorithmStep<DsuStepState>[] {
  const parent = [...prev.parent];
  const rank = [...prev.rank];
  const steps: AlgorithmStep<DsuStepState>[] = [];
  let stepId = 0;

  const findRoot = (start: number): number => {
    let curr = start;
    while (parent[curr] !== curr) curr = parent[curr];
    return curr;
  };

  const ra = findRoot(a);
  const rb = findRoot(b);

  steps.push({
    id: stepId++,
    description: `Find representatives: find(${a}) = ${ra} (rank ${rank[ra]}), find(${b}) = ${rb} (rank ${rank[rb]}).`,
    state: {
      size: prev.size,
      parent: [...parent],
      rank: [...rank],
      activeNodes: [a, b, ra, rb],
      highlightedRoot: null,
      compressedNodes: [],
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `find(${a})=${ra}, find(${b})=${rb}`,
    tone: 'compare',
    variables: { a, b, rootA: ra, rootB: rb, rankA: rank[ra], rankB: rank[rb] },
  });

  if (ra === rb) {
    steps.push({
      id: stepId++,
      description: `${a} and ${b} already belong to the same set (root ${ra}) — Union skipped!`,
      state: {
        size: prev.size,
        parent: [...parent],
        rank: [...rank],
        activeNodes: [a, b],
        highlightedRoot: ra,
        compressedNodes: [],
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: `Already connected (root=${ra})`,
      tone: 'delete',
      variables: { root: ra, cycle: 'true' },
    });
    return steps;
  }

  let winner = ra;
  if (rank[ra] < rank[rb]) {
    parent[ra] = rb;
    winner = rb;
  } else if (rank[rb] < rank[ra]) {
    parent[rb] = ra;
    winner = ra;
  } else {
    parent[rb] = ra;
    rank[ra] += 1;
    winner = ra;
  }

  steps.push({
    id: stepId++,
    description: `Union by Rank complete: attached smaller tree under root ${winner} (rank ${rank[winner]}).`,
    state: {
      size: prev.size,
      parent: [...parent],
      rank: [...rank],
      activeNodes: [ra, rb],
      highlightedRoot: winner,
      compressedNodes: [],
    },
    activeLineJava: 6,
    activeLinePython: 6,
    stateSummary: `Merged into root ${winner}`,
    tone: 'insert',
    variables: { newRoot: winner, rank: rank[winner] },
  });

  return steps;
}

export function buildDsuFindSteps(
  prev: DsuStepState,
  x: number,
): AlgorithmStep<DsuStepState>[] {
  const parent = [...prev.parent];
  const rank = [...prev.rank];
  const steps: AlgorithmStep<DsuStepState>[] = [];
  let stepId = 0;

  const path: number[] = [];
  let curr = x;
  while (parent[curr] !== curr) {
    path.push(curr);
    steps.push({
      id: stepId++,
      description: `Follow parent pointer: parent[${curr}] = ${parent[curr]}.`,
      state: {
        size: prev.size,
        parent: [...parent],
        rank: [...rank],
        activeNodes: [curr, parent[curr]],
        highlightedRoot: null,
        compressedNodes: [],
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: `Path: ${path.join(' -> ')}`,
      tone: 'compare',
      variables: { curr, parent: parent[curr] },
    });
    curr = parent[curr];
  }

  const root = curr;
  const compressed: number[] = [];
  for (const node of path) {
    if (parent[node] !== root) {
      parent[node] = root;
      compressed.push(node);
    }
  }

  steps.push({
    id: stepId++,
    description:
      compressed.length > 0
        ? `Path Compression: pointed [${compressed.join(', ')}] directly to root ${root}!`
        : `Element ${x} is directly under root ${root} (already compressed).`,
    state: {
      size: prev.size,
      parent: [...parent],
      rank: [...rank],
      activeNodes: [x],
      highlightedRoot: root,
      compressedNodes: compressed,
    },
    activeLineJava: 5,
    activeLinePython: 4,
    stateSummary: `find(${x}) = ${root}`,
    tone: 'found',
    variables: { x, root, compressedCount: compressed.length },
  });

  return steps;
}
