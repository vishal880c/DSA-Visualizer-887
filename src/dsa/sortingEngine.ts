import type { AlgorithmStep, SortingAlgorithm, SortingStepState } from './types';

let sortUid = 1;
export function nextSortId(): string {
  sortUid += 1;
  return `srt-${sortUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createSortingItems(values: number[]): { id: string; value: number }[] {
  return values.map((value) => ({ id: nextSortId(), value }));
}

function summarize(items: { value: number }[], comparisons: number, swaps: number): string {
  return `[${items.map((x) => x.value).join(', ')}] · comparisons: ${comparisons}, writes: ${swaps}`;
}

export function buildSortingSteps(
  initial: { id: string; value: number }[],
  algorithm: SortingAlgorithm,
): AlgorithmStep<SortingStepState>[] {
  if (initial.length === 0) {
    return [
      {
        id: 0,
        description: 'Array is empty. Add numbers to sort.',
        state: {
          items: [],
          comparing: [],
          swapping: [],
          sorted: [],
          activeRange: null,
          writingIndex: null,
          comparisons: 0,
          swaps: 0,
        },
        activeLineJava: 1,
        activeLinePython: 1,
        stateSummary: 'Empty array',
        tone: 'idle',
      },
    ];
  }

  switch (algorithm) {
    case 'bubble':
      return buildBubbleSortSteps(initial);
    case 'selection':
      return buildSelectionSortSteps(initial);
    case 'insertion':
      return buildInsertionSortSteps(initial);
    case 'merge':
      return buildMergeSortSteps(initial);
  }
}

function buildBubbleSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  for (let i = 0; i < n - 1; i++) {
    let swappedInPass = false;
    for (let j = 0; j < n - i - 1; j++) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Compare arr[${j}] (${arr[j].value}) and arr[${j + 1}] (${arr[j + 1].value}).`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [j, j + 1],
          swapping: [],
          sorted: [...sorted],
          activeRange: [0, n - i - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });

      if (arr[j].value > arr[j + 1].value) {
        swaps += 1;
        swappedInPass = true;
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;

        steps.push({
          id: stepId++,
          description: `Swap ${arr[j + 1].value} and ${arr[j].value} because ${arr[j + 1].value} > ${arr[j].value}.`,
          state: {
            items: arr.map((x) => ({ ...x })),
            comparing: [],
            swapping: [j, j + 1],
            sorted: [...sorted],
            activeRange: [0, n - i - 1],
            writingIndex: null,
            comparisons,
            swaps,
          },
          activeLineJava: 6,
          activeLinePython: 6,
          stateSummary: summarize(arr, comparisons, swaps),
          tone: 'swap',
        });
      }
    }
    sorted.push(n - i - 1);
    if (!swappedInPass) {
      for (let k = 0; k < n - i - 1; k++) {
        if (!sorted.includes(k)) sorted.push(k);
      }
      break;
    }
  }

  if (!sorted.includes(0) && n > 0) sorted.push(0);
  const allIndices = Array.from({ length: n }, (_, idx) => idx);

  steps.push({
    id: stepId++,
    description: `Bubble Sort complete! Array is sorted in ${comparisons} comparisons and ${swaps} swaps.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: allIndices,
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
    },
    activeLineJava: 10,
    activeLinePython: 6,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });

  return steps;
}

function buildSelectionSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    steps.push({
      id: stepId++,
      description: `Start pass ${i + 1}: assume minIdx = ${i} (value ${arr[i].value}).`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [minIdx],
        swapping: [],
        sorted: [...sorted],
        activeRange: [i, n - 1],
        writingIndex: null,
        comparisons,
        swaps,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'active',
    });

    for (let j = i + 1; j < n; j++) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Compare arr[${j}] (${arr[j].value}) with current min arr[${minIdx}] (${arr[minIdx].value}).`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [minIdx, j],
          swapping: [],
          sorted: [...sorted],
          activeRange: [i, n - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });

      if (arr[j].value < arr[minIdx].value) {
        minIdx = j;
        steps.push({
          id: stepId++,
          description: `New minimum found at index ${minIdx} (value ${arr[minIdx].value}).`,
          state: {
            items: arr.map((x) => ({ ...x })),
            comparing: [minIdx],
            swapping: [],
            sorted: [...sorted],
            activeRange: [i, n - 1],
            writingIndex: null,
            comparisons,
            swaps,
          },
          activeLineJava: 6,
          activeLinePython: 7,
          stateSummary: summarize(arr, comparisons, swaps),
          tone: 'active',
        });
      }
    }

    if (minIdx !== i) {
      swaps += 1;
      const temp = arr[i];
      arr[i] = arr[minIdx];
      arr[minIdx] = temp;
      steps.push({
        id: stepId++,
        description: `Swap minimum ${arr[i].value} into position ${i}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [i, minIdx],
          sorted: [...sorted],
          activeRange: [i, n - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 8,
        activeLinePython: 8,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'swap',
      });
    }

    sorted.push(i);
  }

  const allIndices = Array.from({ length: n }, (_, idx) => idx);
  steps.push({
    id: stepId++,
    description: `Selection Sort complete! Sorted in ${comparisons} comparisons and ${swaps} swaps.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: allIndices,
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
    },
    activeLineJava: 10,
    activeLinePython: 8,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });

  return steps;
}

function buildInsertionSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  for (let i = 1; i < n; i++) {
    const keyItem = { ...arr[i] };
    let j = i - 1;

    steps.push({
      id: stepId++,
      description: `Pick key = ${keyItem.value} at index ${i} to insert into sorted prefix [0..${i - 1}].`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [i],
        swapping: [],
        sorted: Array.from({ length: i }, (_, k) => k),
        activeRange: [0, i],
        writingIndex: i,
        comparisons,
        swaps,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'active',
    });

    while (j >= 0) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Compare arr[${j}] (${arr[j].value}) with key (${keyItem.value}).`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [j, j + 1],
          swapping: [],
          sorted: Array.from({ length: i }, (_, k) => k),
          activeRange: [0, i],
          writingIndex: j + 1,
          comparisons,
          swaps,
        },
        activeLineJava: 4,
        activeLinePython: 5,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });

      if (arr[j].value > keyItem.value) {
        swaps += 1;
        arr[j + 1] = { ...arr[j] };
        arr[j] = keyItem;

        steps.push({
          id: stepId++,
          description: `Shift ${arr[j + 1].value} right to index ${j + 1}.`,
          state: {
            items: arr.map((x) => ({ ...x })),
            comparing: [],
            swapping: [j, j + 1],
            sorted: Array.from({ length: i }, (_, k) => k),
            activeRange: [0, i],
            writingIndex: j,
            comparisons,
            swaps,
          },
          activeLineJava: 5,
          activeLinePython: 6,
          stateSummary: summarize(arr, comparisons, swaps),
          tone: 'swap',
        });
        j -= 1;
      } else {
        break;
      }
    }

    arr[j + 1] = keyItem;
    steps.push({
      id: stepId++,
      description: `Placed key ${keyItem.value} at index ${j + 1}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [],
        swapping: [],
        sorted: Array.from({ length: i + 1 }, (_, k) => k),
        activeRange: [0, i],
        writingIndex: j + 1,
        comparisons,
        swaps,
      },
      activeLineJava: 8,
      activeLinePython: 8,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'insert',
    });
  }

  const allIndices = Array.from({ length: n }, (_, idx) => idx);
  steps.push({
    id: stepId++,
    description: `Insertion Sort complete! Sorted in ${comparisons} comparisons and ${swaps} shifts.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: allIndices,
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
    },
    activeLineJava: 10,
    activeLinePython: 8,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });

  return steps;
}

function buildMergeSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  function mergeSort(l: number, r: number) {
    if (l >= r) return;
    const mid = Math.floor((l + r) / 2);

    steps.push({
      id: stepId++,
      description: `Divide range [${l}..${r}] at mid = ${mid}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [mid],
        swapping: [],
        sorted: [],
        activeRange: [l, r],
        writingIndex: null,
        comparisons,
        swaps,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'active',
    });

    mergeSort(l, mid);
    mergeSort(mid + 1, r);
    merge(l, mid, r);
  }

  function merge(l: number, mid: number, r: number) {
    const left = arr.slice(l, mid + 1).map((x) => ({ ...x }));
    const right = arr.slice(mid + 1, r + 1).map((x) => ({ ...x }));
    let i = 0;
    let j = 0;
    let k = l;

    steps.push({
      id: stepId++,
      description: `Merge sorted halves [${l}..${mid}] and [${mid + 1}..${r}].`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [],
        swapping: [],
        sorted: [],
        activeRange: [l, r],
        writingIndex: null,
        comparisons,
        swaps,
      },
      activeLineJava: 6,
      activeLinePython: 6,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'active',
    });

    while (i < left.length && j < right.length) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Compare left(${left[i].value}) and right(${right[j].value}) for index ${k}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [l + i, mid + 1 + j],
          swapping: [],
          sorted: [],
          activeRange: [l, r],
          writingIndex: k,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });

      swaps += 1;
      if (left[i].value <= right[j].value) {
        arr[k] = { ...left[i], id: nextSortId() };
        i += 1;
      } else {
        arr[k] = { ...right[j], id: nextSortId() };
        j += 1;
      }

      steps.push({
        id: stepId++,
        description: `Write ${arr[k].value} to merged position ${k}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [k],
          sorted: [],
          activeRange: [l, r],
          writingIndex: k,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'insert',
      });

      k += 1;
    }

    while (i < left.length) {
      swaps += 1;
      arr[k] = { ...left[i], id: nextSortId() };
      steps.push({
        id: stepId++,
        description: `Copy remaining left value ${arr[k].value} to position ${k}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [k],
          sorted: [],
          activeRange: [l, r],
          writingIndex: k,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'insert',
      });
      i += 1;
      k += 1;
    }

    while (j < right.length) {
      swaps += 1;
      arr[k] = { ...right[j], id: nextSortId() };
      steps.push({
        id: stepId++,
        description: `Copy remaining right value ${arr[k].value} to position ${k}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [k],
          sorted: [],
          activeRange: [l, r],
          writingIndex: k,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'insert',
      });
      j += 1;
      k += 1;
    }
  }

  mergeSort(0, n - 1);

  const allIndices = Array.from({ length: n }, (_, idx) => idx);
  steps.push({
    id: stepId++,
    description: `Merge Sort complete! Sorted in ${comparisons} comparisons and ${swaps} writes.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: allIndices,
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
    },
    activeLineJava: 7,
    activeLinePython: 6,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });

  return steps;
}
