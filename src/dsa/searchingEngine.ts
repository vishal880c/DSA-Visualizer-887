import type { AlgorithmStep, SearchingAlgorithm, SearchingStepState } from './types';

let searchUid = 1;
export function nextSearchId(): string {
  searchUid += 1;
  return `src-${searchUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createSearchingItems(values: number[]): { id: string; value: number }[] {
  return values.map((value) => ({ id: nextSearchId(), value }));
}

function summarize(items: { value: number }[], target: number, extra: string): string {
  return `[${items.map((x) => x.value).join(', ')}] · target=${target} · ${extra}`;
}

export function buildSearchingSteps(
  initial: { id: string; value: number }[],
  target: number,
  algorithm: SearchingAlgorithm,
): AlgorithmStep<SearchingStepState>[] {
  if (initial.length === 0) {
    return [
      {
        id: 0,
        description: 'Array is empty. Add elements to search.',
        state: {
          items: [],
          target,
          activeIndex: null,
          low: null,
          mid: null,
          high: null,
          eliminated: [],
          foundIndex: null,
          checkedIndices: [],
        },
        activeLineJava: 1,
        activeLinePython: 1,
        stateSummary: 'Empty array',
        tone: 'delete',
      },
    ];
  }

  if (algorithm === 'linear') {
    return buildLinearSearchSteps(initial, target);
  }
  return buildBinarySearchSteps(initial, target);
}

function buildLinearSearchSteps(
  initial: { id: string; value: number }[],
  target: number,
): AlgorithmStep<SearchingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const steps: AlgorithmStep<SearchingStepState>[] = [];
  const checked: number[] = [];
  let stepId = 0;

  for (let i = 0; i < arr.length; i++) {
    steps.push({
      id: stepId++,
      description: `Check index ${i}: compare arr[${i}] (${arr[i].value}) == ${target}.`,
      state: {
        items: arr,
        target,
        activeIndex: i,
        low: null,
        mid: null,
        high: null,
        eliminated: [],
        foundIndex: null,
        checkedIndices: [...checked],
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr, target, `checking index ${i}`),
      tone: 'compare',
    });

    if (arr[i].value === target) {
      steps.push({
        id: stepId++,
        description: `Match found at index ${i}! Linear Search returns ${i}.`,
        state: {
          items: arr,
          target,
          activeIndex: i,
          low: null,
          mid: null,
          high: null,
          eliminated: [],
          foundIndex: i,
          checkedIndices: [...checked, i],
        },
        activeLineJava: 3,
        activeLinePython: 4,
        stateSummary: summarize(arr, target, `found at index ${i}`),
        tone: 'found',
      });
      return steps;
    }

    checked.push(i);
  }

  steps.push({
    id: stepId++,
    description: `Scanned all ${arr.length} elements. Target ${target} not found (returns -1).`,
    state: {
      items: arr,
      target,
      activeIndex: null,
      low: null,
      mid: null,
      high: null,
      eliminated: [],
      foundIndex: null,
      checkedIndices: checked,
    },
    activeLineJava: 5,
    activeLinePython: 5,
    stateSummary: summarize(arr, target, 'not found'),
    tone: 'delete',
  });

  return steps;
}

function buildBinarySearchSteps(
  initial: { id: string; value: number }[],
  target: number,
): AlgorithmStep<SearchingStepState>[] {
  // Ensure sorted copy for authentic Binary Search invariant
  const sortedArr = [...initial]
    .sort((a, b) => a.value - b.value)
    .map((x) => ({ ...x }));

  const steps: AlgorithmStep<SearchingStepState>[] = [];
  const checked: number[] = [];
  const eliminated = new Set<number>();
  let low = 0;
  let high = sortedArr.length - 1;
  let stepId = 0;

  steps.push({
    id: stepId++,
    description: `Initialize Binary Search bounds: low = 0, high = ${high} on sorted array.`,
    state: {
      items: sortedArr,
      target,
      activeIndex: null,
      low,
      mid: null,
      high,
      eliminated: [],
      foundIndex: null,
      checkedIndices: [],
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: summarize(sortedArr, target, `low=0, high=${high}`),
    tone: 'active',
  });

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    checked.push(mid);

    steps.push({
      id: stepId++,
      description: `Compute mid = (${low} + ${high}) / 2 = ${mid}. Compare arr[${mid}] (${sortedArr[mid].value}) with ${target}.`,
      state: {
        items: sortedArr,
        target,
        activeIndex: mid,
        low,
        mid,
        high,
        eliminated: Array.from(eliminated),
        foundIndex: null,
        checkedIndices: [...checked],
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: summarize(sortedArr, target, `low=${low}, mid=${mid}, high=${high}`),
      tone: 'compare',
    });

    if (sortedArr[mid].value === target) {
      steps.push({
        id: stepId++,
        description: `Target ${target} found at mid index ${mid}!`,
        state: {
          items: sortedArr,
          target,
          activeIndex: mid,
          low,
          mid,
          high,
          eliminated: Array.from(eliminated),
          foundIndex: mid,
          checkedIndices: [...checked],
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: summarize(sortedArr, target, `found at mid=${mid}`),
        tone: 'found',
      });
      return steps;
    }

    if (sortedArr[mid].value < target) {
      for (let i = low; i <= mid; i++) eliminated.add(i);
      low = mid + 1;
      steps.push({
        id: stepId++,
        description: `${sortedArr[mid].value} < ${target}: discard left half and set low = ${low}.`,
        state: {
          items: sortedArr,
          target,
          activeIndex: null,
          low,
          mid,
          high,
          eliminated: Array.from(eliminated),
          foundIndex: null,
          checkedIndices: [...checked],
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(sortedArr, target, `new low=${low}, high=${high}`),
        tone: 'active',
      });
    } else {
      for (let i = mid; i <= high; i++) eliminated.add(i);
      high = mid - 1;
      steps.push({
        id: stepId++,
        description: `${sortedArr[mid].value} > ${target}: discard right half and set high = ${high}.`,
        state: {
          items: sortedArr,
          target,
          activeIndex: null,
          low,
          mid,
          high,
          eliminated: Array.from(eliminated),
          foundIndex: null,
          checkedIndices: [...checked],
        },
        activeLineJava: 7,
        activeLinePython: 7,
        stateSummary: summarize(sortedArr, target, `low=${low}, new high=${high}`),
        tone: 'active',
      });
    }
  }

  steps.push({
    id: stepId++,
    description: `Search space exhausted (low > high). Target ${target} not found (returns -1).`,
    state: {
      items: sortedArr,
      target,
      activeIndex: null,
      low,
      mid: null,
      high,
      eliminated: Array.from(eliminated),
      foundIndex: null,
      checkedIndices: checked,
    },
    activeLineJava: 9,
    activeLinePython: 8,
    stateSummary: summarize(sortedArr, target, 'not found'),
    tone: 'delete',
  });

  return steps;
}
