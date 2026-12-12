import type {
  AlgorithmStep,
  RecursionAlgorithm,
  RecursionStepState,
  RecursionTreeNode,
} from './types';

export function makeRecursionIdleStep(
  algorithm: RecursionAlgorithm,
  n: number,
): AlgorithmStep<RecursionStepState> {
  const safeN = algorithm === 'nqueens' ? Math.max(4, Math.min(5, n)) : Math.max(2, Math.min(4, n));
  return {
    id: 0,
    description:
      algorithm === 'nqueens'
        ? `${safeN}-Queens ready. Click Run Backtracking to explore valid queen placements.`
        : algorithm === 'subsets'
          ? `Power Set ready for [1..${safeN}]. Click Run Backtracking to build all ${Math.pow(2, safeN)} subsets.`
          : `Permutations ready for [1..${safeN}]. Click Run Backtracking to generate all permutations.`,
    state: {
      algorithm,
      n: safeN,
      board: Array(safeN).fill(-1),
      conflictCell: null,
      testingCell: null,
      callStack: [],
      treeNodes: [{ id: 'root', label: 'start', parentId: null, depth: 0, status: 'active' }],
      activeTreeNodeId: 'root',
      solutionsCount: 0,
      currentResult: algorithm === 'nqueens' ? 'Board empty' : '[]',
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Algorithm: ${algorithm} · N=${safeN}`,
    tone: 'idle',
    variables: { algorithm, N: safeN, callStackDepth: 0, solutions: 0 },
  };
}

export function buildRecursionSteps(
  algorithm: RecursionAlgorithm,
  rawN: number,
): AlgorithmStep<RecursionStepState>[] {
  const steps: AlgorithmStep<RecursionStepState>[] = [];
  let stepId = 0;

  if (algorithm === 'nqueens') {
    const n = Math.max(4, Math.min(5, rawN));
    const board = Array(n).fill(-1);
    const treeNodes: RecursionTreeNode[] = [
      { id: 'root', label: 'r=0', parentId: null, depth: 0, status: 'active' },
    ];
    let nodeCounter = 1;
    const callStack: string[] = [];
    let solutionsCount = 0;
    const maxSolutions = 2; // Keep step trace focused and interactive

    const pushStep = (
      description: string,
      partial: Partial<RecursionStepState>,
      lineJava: number,
      linePython: number,
      tone: AlgorithmStep<RecursionStepState>['tone'],
      variables: Record<string, string | number>,
    ) => {
      steps.push({
        id: stepId++,
        description,
        state: {
          algorithm: 'nqueens',
          n,
          board: [...board],
          conflictCell: null,
          testingCell: null,
          callStack: [...callStack],
          treeNodes: treeNodes.map((t) => ({ ...t })),
          activeTreeNodeId: null,
          solutionsCount,
          currentResult: `Queens placed: ${board.filter((c) => c >= 0).length}/${n}`,
          ...partial,
        },
        activeLineJava: lineJava,
        activeLinePython: linePython,
        stateSummary: `Queens: [${board.map((c) => (c >= 0 ? c : '·')).join(', ')}] · Solutions: ${solutionsCount}`,
        tone,
        variables,
      });
    };

    const isSafe = (row: number, col: number): boolean => {
      for (let r = 0; r < row; r++) {
        const c = board[r];
        if (c === col || Math.abs(r - row) === Math.abs(c - col)) return false;
      }
      return true;
    };

    const solve = (row: number, parentTreeId: string) => {
      if (solutionsCount >= maxSolutions) return;
      if (row === n) {
        solutionsCount++;
        const solNode = treeNodes.find((t) => t.id === parentTreeId);
        if (solNode) solNode.status = 'solution';
        pushStep(
          `Found valid ${n}-Queens solution #${solutionsCount}: cols [${board.join(', ')}]!`,
          { activeTreeNodeId: parentTreeId, currentResult: `Solution #${solutionsCount}: [${board.join(', ')}]` },
          3,
          3,
          'found',
          { row, solutionsCount, board: `[${board.join(',')}]` },
        );
        return;
      }

      callStack.push(`solve(row=${row})`);
      for (let col = 0; col < n; col++) {
        if (solutionsCount >= maxSolutions) break;
        const tid = `n-${nodeCounter++}`;
        const safe = isSafe(row, col);

        if (safe) {
          treeNodes.push({
            id: tid,
            label: `(${row},${col})`,
            parentId: parentTreeId,
            depth: row + 1,
            status: 'valid',
          });
          board[row] = col;
          pushStep(
            `Row ${row}, Col ${col} is safe — place Queen and recurse to row ${row + 1}.`,
            { testingCell: [row, col], activeTreeNodeId: tid },
            6,
            6,
            'insert',
            { row, col, safe: 'true', stackDepth: callStack.length },
          );
          solve(row + 1, tid);
          board[row] = -1;
          const nodeRef = treeNodes.find((t) => t.id === tid);
          if (nodeRef && nodeRef.status === 'valid') nodeRef.status = 'done';
          if (solutionsCount < maxSolutions) {
            pushStep(
              `Backtrack from (${row}, ${col}) — remove Queen and try next column.`,
              { testingCell: [row, col], activeTreeNodeId: parentTreeId },
              8,
              8,
              'swap',
              { row, removedCol: col, stackDepth: callStack.length },
            );
          }
        } else {
          treeNodes.push({
            id: tid,
            label: `(${row},${col})×`,
            parentId: parentTreeId,
            depth: row + 1,
            status: 'pruned',
          });
          pushStep(
            `Conflict at (${row}, ${col}) — shares column or diagonal with an earlier Queen. Prune branch.`,
            { conflictCell: [row, col], activeTreeNodeId: tid },
            5,
            5,
            'delete',
            { row, col, safe: 'false (conflict)', pruned: 'yes' },
          );
        }
      }
      callStack.pop();
    };

    solve(0, 'root');
    return steps.length > 0 ? steps : [makeRecursionIdleStep('nqueens', n)];
  }

  if (algorithm === 'subsets') {
    const n = Math.max(2, Math.min(4, rawN));
    const nums = Array.from({ length: n }, (_, i) => i + 1);
    const current: number[] = [];
    const callStack: string[] = [];
    const treeNodes: RecursionTreeNode[] = [
      { id: 'root', label: '[]', parentId: null, depth: 0, status: 'active' },
    ];
    let nodeCounter = 1;
    let solutionsCount = 0;

    const pushStep = (
      description: string,
      activeTreeNodeId: string,
      lineJava: number,
      linePython: number,
      tone: AlgorithmStep<RecursionStepState>['tone'],
      variables: Record<string, string | number>,
    ) => {
      steps.push({
        id: stepId++,
        description,
        state: {
          algorithm: 'subsets',
          n,
          board: [...current],
          conflictCell: null,
          testingCell: null,
          callStack: [...callStack],
          treeNodes: treeNodes.map((t) => ({ ...t })),
          activeTreeNodeId,
          solutionsCount,
          currentResult: `[${current.join(', ')}]`,
        },
        activeLineJava: lineJava,
        activeLinePython: linePython,
        stateSummary: `Current subset: [${current.join(', ')}] · Total found: ${solutionsCount}`,
        tone,
        variables,
      });
    };

    const backtrack = (idx: number, parentId: string) => {
      callStack.push(`dfs(idx=${idx}, [${current.join(',')}])`);
      if (idx === nums.length) {
        solutionsCount++;
        const nodeRef = treeNodes.find((t) => t.id === parentId);
        if (nodeRef) nodeRef.status = 'solution';
        pushStep(
          `Reached leaf (idx=${idx}): record subset [${current.join(', ')}].`,
          parentId,
          3,
          3,
          'found',
          { idx, subset: `[${current.join(', ')}]`, subsetsFound: solutionsCount },
        );
        callStack.pop();
        return;
      }

      // Include branch
      current.push(nums[idx]);
      const incId = `s-${nodeCounter++}`;
      treeNodes.push({
        id: incId,
        label: `+${nums[idx]}`,
        parentId,
        depth: idx + 1,
        status: 'valid',
      });
      pushStep(
        `Include ${nums[idx]} → current = [${current.join(', ')}], recurse to idx=${idx + 1}.`,
        incId,
        5,
        5,
        'insert',
        { idx, choice: `include ${nums[idx]}`, current: `[${current.join(', ')}]` },
      );
      backtrack(idx + 1, incId);

      // Exclude branch (backtrack)
      current.pop();
      const excId = `s-${nodeCounter++}`;
      treeNodes.push({
        id: excId,
        label: `-${nums[idx]}`,
        parentId,
        depth: idx + 1,
        status: 'done',
      });
      pushStep(
        `Backtrack & exclude ${nums[idx]} → current = [${current.join(', ')}], recurse to idx=${idx + 1}.`,
        excId,
        7,
        7,
        'swap',
        { idx, choice: `exclude ${nums[idx]}`, current: `[${current.join(', ')}]` },
      );
      backtrack(idx + 1, excId);
      callStack.pop();
    };

    backtrack(0, 'root');
    return steps;
  }

  // Permutations
  const n = Math.max(2, Math.min(3, rawN));
  const nums = Array.from({ length: n }, (_, i) => i + 1);
  const current: number[] = [];
  const used = Array(n).fill(false);
  const callStack: string[] = [];
  const treeNodes: RecursionTreeNode[] = [
    { id: 'root', label: '[]', parentId: null, depth: 0, status: 'active' },
  ];
  let nodeCounter = 1;
  let solutionsCount = 0;

  const pushStep = (
    description: string,
    activeTreeNodeId: string,
    lineJava: number,
    linePython: number,
    tone: AlgorithmStep<RecursionStepState>['tone'],
    variables: Record<string, string | number>,
  ) => {
    steps.push({
      id: stepId++,
      description,
      state: {
        algorithm: 'permutations',
        n,
        board: [...current],
        conflictCell: null,
        testingCell: null,
        callStack: [...callStack],
        treeNodes: treeNodes.map((t) => ({ ...t })),
        activeTreeNodeId,
        solutionsCount,
        currentResult: `[${current.join(', ')}]`,
      },
      activeLineJava: lineJava,
      activeLinePython: linePython,
      stateSummary: `Path: [${current.join(', ')}] · Permutations: ${solutionsCount}`,
      tone,
      variables,
    });
  };

  const permute = (parentId: string) => {
    callStack.push(`permute([${current.join(',')}])`);
    if (current.length === n) {
      solutionsCount++;
      const nodeRef = treeNodes.find((t) => t.id === parentId);
      if (nodeRef) nodeRef.status = 'solution';
      pushStep(
        `Complete permutation #${solutionsCount}: [${current.join(', ')}]!`,
        parentId,
        3,
        3,
        'found',
        { path: `[${current.join(', ')}]`, totalFound: solutionsCount },
      );
      callStack.pop();
      return;
    }

    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(nums[i]);
      const cid = `p-${nodeCounter++}`;
      treeNodes.push({
        id: cid,
        label: String(nums[i]),
        parentId,
        depth: current.length,
        status: 'valid',
      });
      pushStep(
        `Pick unused element ${nums[i]} → path = [${current.join(', ')}].`,
        cid,
        6,
        6,
        'insert',
        { picked: nums[i], path: `[${current.join(', ')}]`, depth: current.length },
      );
      permute(cid);
      current.pop();
      used[i] = false;
      pushStep(
        `Unmark ${nums[i]} and backtrack to [${current.join(', ')}].`,
        parentId,
        8,
        8,
        'swap',
        { unmarked: nums[i], path: `[${current.join(', ')}]` },
      );
    }
    callStack.pop();
  };

  permute('root');
  return steps;
}
