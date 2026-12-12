import type { AlgorithmStep, HeapMode, HeapStepState } from './types';

let heapUid = 1;
export function createHeapItems(values: number[]): { id: string; value: number }[] {
  return values.map((v) => ({ id: `hp-${heapUid++}`, value: v }));
}

function shouldSwap(mode: HeapMode, parentVal: number, childVal: number): boolean {
  return mode === 'min' ? childVal < parentVal : childVal > parentVal;
}

export function heapifyRaw(values: number[], mode: HeapMode): number[] {
  const arr = [...values];
  const n = arr.length;
  const siftDown = (idx: number) => {
    let cur = idx;
    while (true) {
      const left = 2 * cur + 1;
      const right = 2 * cur + 2;
      let best = cur;
      if (left < n && shouldSwap(mode, arr[best], arr[left])) best = left;
      if (right < n && shouldSwap(mode, arr[best], arr[right])) best = right;
      if (best === cur) break;
      const tmp = arr[cur];
      arr[cur] = arr[best];
      arr[best] = tmp;
      cur = best;
    }
  };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    siftDown(i);
  }
  return arr;
}

export function makeHeapIdleStep(
  items: { id: string; value: number }[],
  mode: HeapMode,
): AlgorithmStep<HeapStepState> {
  return {
    id: 0,
    description:
      items.length > 0
        ? `${mode === 'min' ? 'Min-Heap' : 'Max-Heap'} ready (${items.length} elements). Root = ${items[0].value}.`
        : `${mode === 'min' ? 'Min-Heap' : 'Max-Heap'} is empty. Insert a value to start.`,
    state: {
      mode,
      items,
      activeIndex: null,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: null,
      sortedTailStart: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary:
      items.length > 0 ? `[${items.map((i) => i.value).join(', ')}] · Top=${items[0].value}` : 'Empty Heap',
    tone: 'idle',
    variables: {
      mode: mode === 'min' ? 'Min-Heap' : 'Max-Heap',
      size: items.length,
      top: items[0]?.value ?? 'N/A',
    },
  };
}

export function buildHeapInsertSteps(
  currentItems: { id: string; value: number }[],
  value: number,
  mode: HeapMode,
  maxSize = 15,
): AlgorithmStep<HeapStepState>[] {
  if (currentItems.length >= maxSize) {
    return [
      {
        id: 0,
        description: `Heap capacity (${maxSize}) reached for crisp 3D layout.`,
        state: {
          mode,
          items: currentItems,
          activeIndex: null,
          compareIndex: null,
          swappingIndices: [],
          extractedValue: null,
          sortedTailStart: null,
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: `Capacity ${maxSize} reached`,
        tone: 'delete',
      },
    ];
  }

  const steps: AlgorithmStep<HeapStepState>[] = [];
  let sid = 0;
  const arr = currentItems.map((x) => ({ ...x }));
  const newNode = { id: `hp-${heapUid++}`, value };
  arr.push(newNode);
  let i = arr.length - 1;

  steps.push({
    id: sid++,
    description: `Append ${value} at the next open leaf index ${i} and begin Sift-Up.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: i,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: null,
      sortedTailStart: null,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `[${arr.map((x) => x.value).join(', ')}]`,
    tone: 'insert',
    variables: { inserted: value, i, size: arr.length },
  });

  while (i > 0) {
    const p = Math.floor((i - 1) / 2);
    steps.push({
      id: sid++,
      description: `Compare child arr[${i}]=${arr[i].value} with parent arr[${p}]=${arr[p].value}.`,
      state: {
        mode,
        items: arr.map((x) => ({ ...x })),
        activeIndex: i,
        compareIndex: p,
        swappingIndices: [],
        extractedValue: null,
        sortedTailStart: null,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `Compare [${i}]=${arr[i].value} vs [${p}]=${arr[p].value}`,
      tone: 'compare',
      variables: { i, parent: p, childVal: arr[i].value, parentVal: arr[p].value },
    });

    if (shouldSwap(mode, arr[p].value, arr[i].value)) {
      const tmp = arr[p];
      arr[p] = arr[i];
      arr[i] = tmp;
      steps.push({
        id: sid++,
        description: `Heap order violated — swap index ${i} and parent ${p}.`,
        state: {
          mode,
          items: arr.map((x) => ({ ...x })),
          activeIndex: p,
          compareIndex: i,
          swappingIndices: [p, i],
          extractedValue: null,
          sortedTailStart: null,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Swapped indices ${p} ↔ ${i}`,
        tone: 'swap',
        variables: { swapped: `${p} ↔ ${i}`, newIndex: p },
      });
      i = p;
    } else {
      break;
    }
  }

  steps.push({
    id: sid++,
    description: `${mode === 'min' ? 'Min-Heap' : 'Max-Heap'} property restored! Top = ${arr[0].value}.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: i,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: null,
      sortedTailStart: null,
    },
    activeLineJava: 7,
    activeLinePython: 7,
    stateSummary: `[${arr.map((x) => x.value).join(', ')}] · Top=${arr[0].value}`,
    tone: 'found',
    variables: { top: arr[0].value, size: arr.length },
  });

  return steps;
}

export function buildHeapExtractSteps(
  currentItems: { id: string; value: number }[],
  mode: HeapMode,
): AlgorithmStep<HeapStepState>[] {
  if (currentItems.length === 0) {
    return [makeHeapIdleStep([], mode)];
  }
  const steps: AlgorithmStep<HeapStepState>[] = [];
  let sid = 0;
  const arr = currentItems.map((x) => ({ ...x }));
  const rootVal = arr[0].value;

  steps.push({
    id: sid++,
    description: `Read root priority element ${rootVal} at index 0 for extraction.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: 0,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: rootVal,
      sortedTailStart: null,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `Extracting root = ${rootVal}`,
    tone: 'delete',
    variables: { extracted: rootVal, size: arr.length },
  });

  if (arr.length === 1) {
    arr.pop();
    steps.push({
      id: sid++,
      description: `Removed ${rootVal}; heap is now empty.`,
      state: {
        mode,
        items: [],
        activeIndex: null,
        compareIndex: null,
        swappingIndices: [],
        extractedValue: rootVal,
        sortedTailStart: null,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `Extracted ${rootVal} · Heap Empty`,
      tone: 'found',
      variables: { extracted: rootVal, size: 0 },
    });
    return steps;
  }

  const last = arr.pop()!;
  arr[0] = last;
  steps.push({
    id: sid++,
    description: `Move last leaf (${last.value}) to root index 0 and start Sift-Down.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: 0,
      compareIndex: null,
      swappingIndices: [0],
      extractedValue: rootVal,
      sortedTailStart: null,
    },
    activeLineJava: 3,
    activeLinePython: 3,
    stateSummary: `Moved ${last.value} to root`,
    tone: 'swap',
    variables: { movedLeaf: last.value, size: arr.length },
  });

  let i = 0;
  const n = arr.length;
  while (true) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    let best = i;
    if (left < n && shouldSwap(mode, arr[best].value, arr[left].value)) best = left;
    if (right < n && shouldSwap(mode, arr[best].value, arr[right].value)) best = right;

    if (left < n) {
      steps.push({
        id: sid++,
        description: `Compare parent arr[${i}]=${arr[i].value} against children (L=${arr[left]?.value ?? '—'}, R=${arr[right]?.value ?? '—'}).`,
        state: {
          mode,
          items: arr.map((x) => ({ ...x })),
          activeIndex: i,
          compareIndex: best !== i ? best : left,
          swappingIndices: [],
          extractedValue: rootVal,
          sortedTailStart: null,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: `Checking children of index ${i}`,
        tone: 'compare',
        variables: { i, left, right: right < n ? right : 'N/A', best },
      });
    }

    if (best === i) break;

    const tmp = arr[i];
    arr[i] = arr[best];
    arr[best] = tmp;

    steps.push({
      id: sid++,
      description: `Swap arr[${i}] with child arr[${best}] to restore heap invariant.`,
      state: {
        mode,
        items: arr.map((x) => ({ ...x })),
        activeIndex: best,
        compareIndex: i,
        swappingIndices: [i, best],
        extractedValue: rootVal,
        sortedTailStart: null,
      },
      activeLineJava: 8,
      activeLinePython: 8,
      stateSummary: `Swapped [${i}] ↔ [${best}]`,
      tone: 'swap',
      variables: { swapped: `${i} ↔ ${best}`, i: best },
    });
    i = best;
  }

  steps.push({
    id: sid++,
    description: `Extracted ${rootVal}. New ${mode === 'min' ? 'Min' : 'Max'} root = ${arr[0].value}.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: 0,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: rootVal,
      sortedTailStart: null,
    },
    activeLineJava: 10,
    activeLinePython: 10,
    stateSummary: `[${arr.map((x) => x.value).join(', ')}] · Top=${arr[0].value}`,
    tone: 'found',
    variables: { extracted: rootVal, newTop: arr[0].value, size: arr.length },
  });

  return steps;
}

export function buildHeapifyArraySteps(
  values: number[],
  mode: HeapMode,
): AlgorithmStep<HeapStepState>[] {
  const arr = createHeapItems(values);
  const steps: AlgorithmStep<HeapStepState>[] = [];
  let sid = 0;
  const n = arr.length;

  steps.push({
    id: sid++,
    description: `Start Floyd's O(n) bottom-up Build-Heap from last non-leaf index ${Math.floor(n / 2) - 1}.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: Math.max(0, Math.floor(n / 2) - 1),
      compareIndex: null,
      swappingIndices: [],
      extractedValue: null,
      sortedTailStart: null,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `Input [${arr.map((x) => x.value).join(', ')}]`,
    tone: 'active',
    variables: { n, startIndex: Math.max(0, Math.floor(n / 2) - 1) },
  });

  for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
    let i = start;
    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let best = i;
      if (left < n && shouldSwap(mode, arr[best].value, arr[left].value)) best = left;
      if (right < n && shouldSwap(mode, arr[best].value, arr[right].value)) best = right;
      if (best === i) break;
      const tmp = arr[i];
      arr[i] = arr[best];
      arr[best] = tmp;
      steps.push({
        id: sid++,
        description: `Heapify subtree at index ${start}: swap arr[${i}] and arr[${best}].`,
        state: {
          mode,
          items: arr.map((x) => ({ ...x })),
          activeIndex: best,
          compareIndex: i,
          swappingIndices: [i, best],
          extractedValue: null,
          sortedTailStart: null,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Swapped [${i}] ↔ [${best}]`,
        tone: 'swap',
        variables: { subtreeRoot: start, swapped: `${i} ↔ ${best}` },
      });
      i = best;
    }
  }

  steps.push({
    id: sid++,
    description: `Build-Heap complete! Valid ${mode === 'min' ? 'Min-Heap' : 'Max-Heap'} with root ${arr[0]?.value ?? '—'}.`,
    state: {
      mode,
      items: arr.map((x) => ({ ...x })),
      activeIndex: 0,
      compareIndex: null,
      swappingIndices: [],
      extractedValue: null,
      sortedTailStart: null,
    },
    activeLineJava: 8,
    activeLinePython: 8,
    stateSummary: `[${arr.map((x) => x.value).join(', ')}]`,
    tone: 'found',
    variables: { top: arr[0]?.value ?? 'N/A', size: arr.length },
  });

  return steps;
}
