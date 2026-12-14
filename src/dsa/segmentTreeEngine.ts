import type { AlgorithmStep, SegmentTreeNodeView, SegmentTreeStepState } from './types';

function computeBaseTree(arr: number[]): SegmentTreeNodeView[] {
  const n = arr.length;
  const nodes: SegmentTreeNodeView[] = [];
  function build(idx: number, l: number, r: number): number {
    if (l === r) {
      const val = arr[l];
      nodes.push({ treeIdx: idx, rangeStart: l, rangeEnd: r, value: val, status: 'idle' });
      return val;
    }
    const mid = Math.floor((l + r) / 2);
    const leftSum = build(2 * idx, l, mid);
    const rightSum = build(2 * idx + 1, mid + 1, r);
    const total = leftSum + rightSum;
    nodes.push({ treeIdx: idx, rangeStart: l, rangeEnd: r, value: total, status: 'idle' });
    return total;
  }
  if (n > 0) build(1, 0, n - 1);
  return nodes.sort((a, b) => a.treeIdx - b.treeIdx);
}

export function makeSegmentTreeIdleStep(arr: number[]): AlgorithmStep<SegmentTreeStepState> {
  const nodes = computeBaseTree(arr);
  return {
    id: 0,
    description: `Segment Tree ready for [${arr.join(', ')}] (Root sum = ${nodes[0]?.value ?? 0}). Run Build, Query [L,R], or Point Update.`,
    state: {
      baseArray: [...arr],
      nodes,
      queryRange: null,
      activeTreeIdx: null,
      resultValue: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Array [${arr.join(', ')}] · Root=${nodes[0]?.value ?? 0}`,
    tone: 'idle',
    variables: { n: arr.length, rootSum: nodes[0]?.value ?? 0 },
  };
}

export function buildSegmentTreeBuildSteps(arr: number[]): AlgorithmStep<SegmentTreeStepState>[] {
  const n = arr.length;
  const map = new Map<number, SegmentTreeNodeView>();
  const steps: AlgorithmStep<SegmentTreeStepState>[] = [];
  let stepId = 0;

  const snapNodes = (activeIdx: number | null) =>
    Array.from(map.values())
      .map((x) => ({
        ...x,
        status: x.treeIdx === activeIdx ? ('active' as const) : ('idle' as const),
      }))
      .sort((a, b) => a.treeIdx - b.treeIdx);

  function build(idx: number, l: number, r: number): number {
    if (l === r) {
      map.set(idx, { treeIdx: idx, rangeStart: l, rangeEnd: r, value: arr[l], status: 'updated' });
      steps.push({
        id: stepId++,
        description: `Leaf node[${idx}] covers [${l}..${r}] = arr[${l}] = ${arr[l]}.`,
        state: {
          baseArray: [...arr],
          nodes: snapNodes(idx),
          queryRange: null,
          activeTreeIdx: idx,
          resultValue: null,
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: `Leaf [${l}] = ${arr[l]}`,
        tone: 'insert',
        variables: { node: idx, range: `[${l},${r}]`, val: arr[l] },
      });
      return arr[l];
    }
    const mid = Math.floor((l + r) / 2);
    const ls = build(2 * idx, l, mid);
    const rs = build(2 * idx + 1, mid + 1, r);
    const sum = ls + rs;
    map.set(idx, { treeIdx: idx, rangeStart: l, rangeEnd: r, value: sum, status: 'covered' });
    steps.push({
      id: stepId++,
      description: `Merge node[${idx}] [${l}..${r}] = ${ls} + ${rs} = ${sum}.`,
      state: {
        baseArray: [...arr],
        nodes: snapNodes(idx),
        queryRange: null,
        activeTreeIdx: idx,
        resultValue: sum,
      },
      activeLineJava: 6,
      activeLinePython: 6,
      stateSummary: `node[${idx}] [${l}..${r}] = ${sum}`,
      tone: 'found',
      variables: { node: idx, range: `[${l},${r}]`, sum },
    });
    return sum;
  }

  build(1, 0, n - 1);
  return steps;
}

export function buildSegmentTreeQuerySteps(
  arr: number[],
  ql: number,
  qr: number,
): AlgorithmStep<SegmentTreeStepState>[] {
  const n = arr.length;
  const baseNodes = computeBaseTree(arr);
  const byIdx = new Map(baseNodes.map((nd) => [nd.treeIdx, { ...nd }]));
  const statusMap = new Map<number, SegmentTreeNodeView['status']>();
  const steps: AlgorithmStep<SegmentTreeStepState>[] = [];
  let stepId = 0;

  const snap = (activeIdx: number | null, resultValue: number | null = null): SegmentTreeStepState => ({
    baseArray: [...arr],
    nodes: baseNodes.map((nd) => ({
      ...nd,
      status: nd.treeIdx === activeIdx ? 'active' : statusMap.get(nd.treeIdx) ?? 'idle',
    })),
    queryRange: [ql, qr],
    activeTreeIdx: activeIdx,
    resultValue,
  });

  function query(idx: number, l: number, r: number): number {
    if (qr < l || r < ql) {
      steps.push({
        id: stepId++,
        description: `node[${idx}] [${l}..${r}] is disjoint from query [${ql}..${qr}] -> return 0.`,
        state: snap(idx),
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: `Disjoint [${l}..${r}]`,
        tone: 'compare',
        variables: { node: idx, range: `[${l},${r}]`, overlap: 'none' },
      });
      return 0;
    }
    const val = byIdx.get(idx)?.value ?? 0;
    if (ql <= l && r <= qr) {
      statusMap.set(idx, 'covered');
      steps.push({
        id: stepId++,
        description: `node[${idx}] [${l}..${r}] completely inside [${ql}..${qr}]! Take sum = ${val}.`,
        state: snap(idx, val),
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: `Covered [${l}..${r}] = ${val}`,
        tone: 'found',
        variables: { node: idx, range: `[${l},${r}]`, contribution: val },
      });
      return val;
    }
    statusMap.set(idx, 'partial');
    steps.push({
      id: stepId++,
      description: `node[${idx}] [${l}..${r}] partially overlaps [${ql}..${qr}] — split into children.`,
      state: snap(idx),
      activeLineJava: 5,
      activeLinePython: 5,
      stateSummary: `Partial overlap [${l}..${r}]`,
      tone: 'active',
      variables: { node: idx, range: `[${l},${r}]`, overlap: 'partial' },
    });
    const mid = Math.floor((l + r) / 2);
    return query(2 * idx, l, mid) + query(2 * idx + 1, mid + 1, r);
  }

  const total = query(1, 0, n - 1);
  steps.push({
    id: stepId++,
    description: `Range Sum Query [${ql}..${qr}] = ${total}.`,
    state: snap(null, total),
    activeLineJava: 5,
    activeLinePython: 5,
    stateSummary: `Sum[${ql}..${qr}] = ${total}`,
    tone: 'found',
    variables: { queryRange: `[${ql}..${qr}]`, totalSum: total },
  });
  return steps;
}

export function buildSegmentTreeUpdateSteps(
  initialArr: number[],
  updateIdx: number,
  newValue: number,
): AlgorithmStep<SegmentTreeStepState>[] {
  const arr = [...initialArr];
  const n = arr.length;
  const nodes = computeBaseTree(arr);
  const byIdx = new Map(nodes.map((nd) => [nd.treeIdx, { ...nd }]));
  const updatedIds = new Set<number>();
  const steps: AlgorithmStep<SegmentTreeStepState>[] = [];
  let stepId = 0;

  const snap = (activeIdx: number | null): SegmentTreeStepState => ({
    baseArray: [...arr],
    nodes: Array.from(byIdx.values())
      .map((nd) => ({
        ...nd,
        status: nd.treeIdx === activeIdx ? ('active' as const) : updatedIds.has(nd.treeIdx) ? ('updated' as const) : ('idle' as const),
      }))
      .sort((a, b) => a.treeIdx - b.treeIdx),
    queryRange: [updateIdx, updateIdx],
    activeTreeIdx: activeIdx,
    resultValue: byIdx.get(1)?.value ?? null,
  });

  function update(idx: number, l: number, r: number) {
    if (l === r) {
      arr[updateIdx] = newValue;
      const nd = byIdx.get(idx)!;
      nd.value = newValue;
      updatedIds.add(idx);
      steps.push({
        id: stepId++,
        description: `Update leaf node[${idx}] at index ${updateIdx} to ${newValue}.`,
        state: snap(idx),
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: `Leaf [${updateIdx}] = ${newValue}`,
        tone: 'insert',
        variables: { idx: updateIdx, newValue },
      });
      return;
    }
    const mid = Math.floor((l + r) / 2);
    steps.push({
      id: stepId++,
      description: `Traverse node[${idx}] [${l}..${r}]: index ${updateIdx} ${updateIdx <= mid ? '<=' : '>'} mid=${mid}, go ${updateIdx <= mid ? 'left' : 'right'}.`,
      state: snap(idx),
      activeLineJava: updateIdx <= mid ? 4 : 5,
      activeLinePython: updateIdx <= mid ? 4 : 5,
      stateSummary: `Visit [${l}..${r}]`,
      tone: 'compare',
      variables: { node: idx, mid, targetIdx: updateIdx },
    });
    if (updateIdx <= mid) update(2 * idx, l, mid);
    else update(2 * idx + 1, mid + 1, r);

    const nd = byIdx.get(idx)!;
    nd.value = (byIdx.get(2 * idx)?.value ?? 0) + (byIdx.get(2 * idx + 1)?.value ?? 0);
    updatedIds.add(idx);
    steps.push({
      id: stepId++,
      description: `Recompute ancestor node[${idx}] [${l}..${r}] = ${nd.value}.`,
      state: snap(idx),
      activeLineJava: 6,
      activeLinePython: 6,
      stateSummary: `node[${idx}] updated = ${nd.value}`,
      tone: 'found',
      variables: { node: idx, updatedSum: nd.value },
    });
  }

  update(1, 0, n - 1);
  return steps;
}
