import type {
  AlgorithmStep,
  GreedyActivityItem,
  GreedyAlgorithm,
  GreedyKnapsackItem,
  GreedyStepState,
  HuffmanNodeItem,
} from './types';

const DEFAULT_ACTIVITIES: GreedyActivityItem[] = [
  { id: 'a1', name: 'A1', start: 1, end: 4, status: 'pending' },
  { id: 'a2', name: 'A2', start: 3, end: 5, status: 'pending' },
  { id: 'a3', name: 'A3', start: 0, end: 6, status: 'pending' },
  { id: 'a4', name: 'A4', start: 5, end: 7, status: 'pending' },
  { id: 'a5', name: 'A5', start: 3, end: 9, status: 'pending' },
  { id: 'a6', name: 'A6', start: 5, end: 9, status: 'pending' },
  { id: 'a7', name: 'A7', start: 6, end: 10, status: 'pending' },
  { id: 'a8', name: 'A8', start: 8, end: 11, status: 'pending' },
];

const DEFAULT_KNAPSACK: GreedyKnapsackItem[] = [
  { id: 'k1', name: 'Gold', weight: 10, value: 60, ratio: 6, takenFraction: 0, status: 'pending' },
  { id: 'k2', name: 'Silver', weight: 20, value: 100, ratio: 5, takenFraction: 0, status: 'pending' },
  { id: 'k3', name: 'Bronze', weight: 30, value: 120, ratio: 4, takenFraction: 0, status: 'pending' },
];

const DEFAULT_HUFFMAN: { label: string; freq: number }[] = [
  { label: 'a', freq: 5 },
  { label: 'b', freq: 9 },
  { label: 'c', freq: 12 },
  { label: 'd', freq: 13 },
  { label: 'e', freq: 16 },
  { label: 'f', freq: 45 },
];

export function makeGreedyIdleStep(algorithm: GreedyAlgorithm): AlgorithmStep<GreedyStepState> {
  const hNodes: Record<string, HuffmanNodeItem> = {};
  const hRoots: string[] = [];
  DEFAULT_HUFFMAN.forEach((h, i) => {
    const id = `h-${i}`;
    hNodes[id] = { id, label: h.label, freq: h.freq, leftId: null, rightId: null };
    hRoots.push(id);
  });

  return {
    id: 0,
    description:
      algorithm === 'activity'
        ? 'Activity Selection ready (8 intervals). Click Run Greedy to sort by earliest finish time.'
        : algorithm === 'fractional-knapsack'
          ? 'Fractional Knapsack ready (Capacity = 50). Click Run Greedy to sort by value/weight ratio.'
          : 'Huffman Coding ready (6 symbols). Click Run Greedy to merge lowest-frequency pairs.',
    state: {
      algorithm,
      activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
      knapsackItems: DEFAULT_KNAPSACK.map((k) => ({ ...k })),
      knapsackCapacity: 50,
      knapsackUsed: 0,
      totalValue: 0,
      huffmanNodes: hNodes,
      huffmanRootIds: hRoots,
      activeHuffmanIds: [],
      huffmanCodes: {},
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Greedy · ${algorithm}`,
    tone: 'idle',
    variables: { algorithm },
  };
}

export function buildGreedySteps(
  algorithm: GreedyAlgorithm,
  capacity = 50,
): AlgorithmStep<GreedyStepState>[] {
  const steps: AlgorithmStep<GreedyStepState>[] = [];
  let stepId = 0;

  if (algorithm === 'activity') {
    const acts = DEFAULT_ACTIVITIES.map((a) => ({ ...a })).sort((a, b) => a.end - b.end);
    const push = (
      desc: string,
      lJ: number,
      lP: number,
      tone: AlgorithmStep<GreedyStepState>['tone'],
      variables: Record<string, string | number>,
      selectedCount: number,
    ) => {
      steps.push({
        id: stepId++,
        description: desc,
        state: {
          algorithm: 'activity',
          activities: acts.map((a) => ({ ...a })),
          knapsackItems: [],
          knapsackCapacity: 50,
          knapsackUsed: 0,
          totalValue: selectedCount,
          huffmanNodes: {},
          huffmanRootIds: [],
          activeHuffmanIds: [],
          huffmanCodes: {},
        },
        activeLineJava: lJ,
        activeLinePython: lP,
        stateSummary: `Selected ${selectedCount} non-overlapping activities`,
        tone,
        variables,
      });
    };

    push(
      'Sort all activities by ascending finish time (earliest end first).',
      2,
      2,
      'active',
      { sortedBy: 'end time', count: acts.length },
      0,
    );

    let lastEnd = -1;
    let selectedCount = 0;
    for (const act of acts) {
      act.status = 'checking';
      push(
        `Inspect ${act.name} [${act.start}, ${act.end}] against lastFinish = ${lastEnd === -1 ? 'none' : lastEnd}.`,
        4,
        4,
        'compare',
        { activity: act.name, start: act.start, end: act.end, lastFinish: lastEnd },
        selectedCount,
      );

      if (act.start >= lastEnd) {
        act.status = 'selected';
        lastEnd = act.end;
        selectedCount++;
        push(
          `Compatible (${act.start} ≥ ${lastEnd === act.end ? 'start' : lastEnd})! Select ${act.name}; update lastFinish = ${lastEnd}.`,
          6,
          6,
          'insert',
          { selected: act.name, lastFinish: lastEnd, totalSelected: selectedCount },
          selectedCount,
        );
      } else {
        act.status = 'rejected';
        push(
          `Overlaps (${act.start} < ${lastEnd}) — reject ${act.name}.`,
          5,
          5,
          'delete',
          { rejected: act.name, start: act.start, lastFinish: lastEnd },
          selectedCount,
        );
      }
    }

    push(
      `Activity Selection complete! Maximum compatible activities = ${selectedCount}.`,
      8,
      8,
      'found',
      { maxActivities: selectedCount },
      selectedCount,
    );
    return steps;
  }

  if (algorithm === 'fractional-knapsack') {
    const cap = Math.max(15, Math.min(60, capacity));
    const items = DEFAULT_KNAPSACK.map((k) => ({ ...k })).sort((a, b) => b.ratio - a.ratio);
    let used = 0;
    let totalValue = 0;

    const push = (
      desc: string,
      lJ: number,
      lP: number,
      tone: AlgorithmStep<GreedyStepState>['tone'],
      variables: Record<string, string | number>,
    ) => {
      steps.push({
        id: stepId++,
        description: desc,
        state: {
          algorithm: 'fractional-knapsack',
          activities: [],
          knapsackItems: items.map((k) => ({ ...k })),
          knapsackCapacity: cap,
          knapsackUsed: used,
          totalValue: Number(totalValue.toFixed(1)),
          huffmanNodes: {},
          huffmanRootIds: [],
          activeHuffmanIds: [],
          huffmanCodes: {},
        },
        activeLineJava: lJ,
        activeLinePython: lP,
        stateSummary: `Used: ${used}/${cap} · Value: ${totalValue.toFixed(1)}`,
        tone,
        variables,
      });
    };

    push(
      `Sort items descending by value/weight ratio (${items.map((i) => `${i.name}:${i.ratio}`).join(', ')}).`,
      2,
      2,
      'active',
      { capacity: cap, sorted: items.map((i) => i.name).join('>') },
    );

    for (const item of items) {
      const rem = cap - used;
      if (rem <= 0) {
        item.status = 'skipped';
        push(
          `Knapsack is full (${used}/${cap}) — skip ${item.name}.`,
          4,
          4,
          'delete',
          { skipped: item.name, remainingCap: 0 },
        );
        continue;
      }

      item.status = 'checking';
      push(
        `Evaluate ${item.name} (w=${item.weight}, v=${item.value}, ratio=${item.ratio}). Remaining capacity = ${rem}.`,
        5,
        5,
        'compare',
        { item: item.name, weight: item.weight, ratio: item.ratio, remainingCap: rem },
      );

      if (item.weight <= rem) {
        item.takenFraction = 1;
        item.status = 'taken';
        used += item.weight;
        totalValue += item.value;
        push(
          `Take 100% of ${item.name} (+${item.value} value). Capacity used = ${used}/${cap}.`,
          7,
          7,
          'insert',
          { item: item.name, fraction: '100%', totalValue: Number(totalValue.toFixed(1)) },
        );
      } else {
        const frac = rem / item.weight;
        item.takenFraction = frac;
        item.status = 'partial';
        const gained = item.value * frac;
        used += rem;
        totalValue += gained;
        push(
          `Take ${(frac * 100).toFixed(0)}% fraction of ${item.name} (+${gained.toFixed(1)} value). Knapsack full!`,
          9,
          9,
          'swap',
          { item: item.name, fraction: `${(frac * 100).toFixed(0)}%`, totalValue: Number(totalValue.toFixed(1)) },
        );
      }
    }

    push(
      `Fractional Knapsack complete! Maximum value = ${totalValue.toFixed(1)}.`,
      11,
      10,
      'found',
      { totalValue: Number(totalValue.toFixed(1)), capacityUsed: `${used}/${cap}` },
    );
    return steps;
  }

  // Huffman Coding
  const nodes: Record<string, HuffmanNodeItem> = {};
  let roots: string[] = [];
  DEFAULT_HUFFMAN.forEach((h, i) => {
    const id = `h-${i}`;
    nodes[id] = { id, label: h.label, freq: h.freq, leftId: null, rightId: null };
    roots.push(id);
  });
  let mergeCounter = 1;

  const cloneNodes = () => {
    const out: Record<string, HuffmanNodeItem> = {};
    for (const [k, v] of Object.entries(nodes)) out[k] = { ...v };
    return out;
  };

  const pushH = (
    desc: string,
    activeIds: string[],
    codes: Record<string, string>,
    lJ: number,
    lP: number,
    tone: AlgorithmStep<GreedyStepState>['tone'],
    variables: Record<string, string | number>,
  ) => {
    steps.push({
      id: stepId++,
      description: desc,
      state: {
        algorithm: 'huffman',
        activities: [],
        knapsackItems: [],
        knapsackCapacity: 50,
        knapsackUsed: 0,
        totalValue: 0,
        huffmanNodes: cloneNodes(),
        huffmanRootIds: [...roots],
        activeHuffmanIds: activeIds,
        huffmanCodes: { ...codes },
      },
      activeLineJava: lJ,
      activeLinePython: lP,
      stateSummary: `Active roots: ${roots.length}`,
      tone,
      variables,
    });
  };

  pushH(
    `Insert ${roots.length} symbol-frequency leaves into a Min-Heap.`,
    [],
    {},
    2,
    2,
    'active',
    { heapSize: roots.length },
  );

  while (roots.length > 1) {
    roots.sort((a, b) => nodes[a].freq - nodes[b].freq);
    const leftId = roots.shift()!;
    const rightId = roots.shift()!;
    const left = nodes[leftId];
    const right = nodes[rightId];

    pushH(
      `Pop two lowest-frequency nodes: '${left.label}' (${left.freq}) and '${right.label}' (${right.freq}).`,
      [leftId, rightId],
      {},
      4,
      4,
      'compare',
      { left: `${left.label}:${left.freq}`, right: `${right.label}:${right.freq}` },
    );

    const mergedId = `m-${mergeCounter++}`;
    const mergedFreq = left.freq + right.freq;
    nodes[mergedId] = {
      id: mergedId,
      label: `*${mergedFreq}`,
      freq: mergedFreq,
      leftId,
      rightId,
    };
    roots.push(mergedId);

    pushH(
      `Merge into internal node (${mergedFreq}) and push back into Min-Heap.`,
      [mergedId],
      {},
      6,
      6,
      'insert',
      { mergedFreq, remainingRoots: roots.length },
    );
  }

  const codes: Record<string, string> = {};
  const assign = (id: string | null, prefix: string) => {
    if (!id) return;
    const node = nodes[id];
    if (!node.leftId && !node.rightId) {
      codes[node.label] = prefix || '0';
      node.code = codes[node.label];
      return;
    }
    assign(node.leftId, prefix + '0');
    assign(node.rightId, prefix + '1');
  };
  if (roots[0]) assign(roots[0], '');

  pushH(
    `Huffman tree complete! Prefix codes: ${Object.entries(codes).map(([k, v]) => `${k}=${v}`).join(', ')}.`,
    roots[0] ? [roots[0]] : [],
    codes,
    8,
    8,
    'found',
    { codesCount: Object.keys(codes).length, rootFreq: roots[0] ? nodes[roots[0]].freq : 0 },
  );

  return steps;
}
