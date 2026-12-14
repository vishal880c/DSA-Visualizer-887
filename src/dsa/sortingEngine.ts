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
    case 'quick':
      return buildQuickSortSteps(initial);
    case 'heap':
      return buildHeapSortSteps(initial);
    case 'counting':
      return buildCountingSortSteps(initial);
    case 'radix':
      return buildRadixSortSteps(initial);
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

function buildQuickSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  const sorted = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  function quickSort(lo: number, hi: number) {
    if (lo > hi) return;
    if (lo === hi) {
      sorted.add(lo);
      return;
    }

    const pivot = arr[hi].value;
    let i = lo - 1;
    steps.push({
      id: stepId++,
      description: `Partition [${lo}..${hi}] around pivot arr[${hi}] = ${pivot}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [hi],
        swapping: [],
        sorted: Array.from(sorted),
        activeRange: [lo, hi],
        writingIndex: null,
        comparisons,
        swaps,
        pivotIndex: hi,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'active',
      variables: { lo, hi, pivot },
    });

    for (let j = lo; j < hi; j++) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Compare arr[${j}] (${arr[j].value}) <= pivot (${pivot}).`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [j, hi],
          swapping: [],
          sorted: Array.from(sorted),
          activeRange: [lo, hi],
          writingIndex: null,
          comparisons,
          swaps,
          pivotIndex: hi,
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
        variables: { lo, hi, pivot, i, j },
      });

      if (arr[j].value <= pivot) {
        i += 1;
        if (i !== j) {
          swaps += 1;
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
          steps.push({
            id: stepId++,
            description: `Swap arr[${i}] and arr[${j}] to move ${arr[i].value} <= ${pivot} left.`,
            state: {
              items: arr.map((x) => ({ ...x })),
              comparing: [],
              swapping: [i, j],
              sorted: Array.from(sorted),
              activeRange: [lo, hi],
              writingIndex: null,
              comparisons,
              swaps,
              pivotIndex: hi,
            },
            activeLineJava: 5,
            activeLinePython: 5,
            stateSummary: summarize(arr, comparisons, swaps),
            tone: 'swap',
            variables: { i, j, pivot },
          });
        }
      }
    }

    const pIdx = i + 1;
    if (pIdx !== hi) {
      swaps += 1;
      const tmp = arr[pIdx];
      arr[pIdx] = arr[hi];
      arr[hi] = tmp;
    }
    sorted.add(pIdx);
    steps.push({
      id: stepId++,
      description: `Place pivot ${pivot} into its final sorted index ${pIdx}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [],
        swapping: pIdx !== hi ? [pIdx, hi] : [],
        sorted: Array.from(sorted),
        activeRange: [lo, hi],
        writingIndex: pIdx,
        comparisons,
        swaps,
        pivotIndex: pIdx,
      },
      activeLineJava: 7,
      activeLinePython: 6,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'insert',
      variables: { pivotIndex: pIdx, pivot },
    });

    quickSort(lo, pIdx - 1);
    quickSort(pIdx + 1, hi);
  }

  quickSort(0, n - 1);
  steps.push({
    id: stepId++,
    description: `Quick Sort complete! Sorted in ${comparisons} comparisons and ${swaps} swaps.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, k) => k),
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
      pivotIndex: null,
    },
    activeLineJava: 8,
    activeLinePython: 7,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });
  return steps;
}

function buildHeapSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  const sorted: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  function heapify(size: number, root: number) {
    let largest = root;
    const left = 2 * root + 1;
    const right = 2 * root + 2;

    if (left < size) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Heapify[${root}]: compare parent ${arr[largest].value} vs left child ${arr[left].value}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [largest, left],
          swapping: [],
          sorted: [...sorted],
          activeRange: [0, size - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });
      if (arr[left].value > arr[largest].value) largest = left;
    }

    if (right < size) {
      comparisons += 1;
      steps.push({
        id: stepId++,
        description: `Heapify[${root}]: compare current max ${arr[largest].value} vs right child ${arr[right].value}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [largest, right],
          swapping: [],
          sorted: [...sorted],
          activeRange: [0, size - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'compare',
      });
      if (arr[right].value > arr[largest].value) largest = right;
    }

    if (largest !== root) {
      swaps += 1;
      const tmp = arr[root];
      arr[root] = arr[largest];
      arr[largest] = tmp;
      steps.push({
        id: stepId++,
        description: `Sift down: swap arr[${root}] (${arr[largest].value}) and arr[${largest}] (${arr[root].value}).`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [root, largest],
          sorted: [...sorted],
          activeRange: [0, size - 1],
          writingIndex: null,
          comparisons,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, comparisons, swaps),
        tone: 'swap',
      });
      heapify(size, largest);
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(n, i);
  }

  for (let i = n - 1; i > 0; i--) {
    swaps += 1;
    const tmp = arr[0];
    arr[0] = arr[i];
    arr[i] = tmp;
    sorted.push(i);
    steps.push({
      id: stepId++,
      description: `Extract max ${arr[i].value} from heap root into sorted index ${i}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [],
        swapping: [0, i],
        sorted: [...sorted],
        activeRange: [0, i - 1],
        writingIndex: i,
        comparisons,
        swaps,
      },
      activeLineJava: 5,
      activeLinePython: 5,
      stateSummary: summarize(arr, comparisons, swaps),
      tone: 'insert',
    });
    heapify(i, 0);
  }

  steps.push({
    id: stepId++,
    description: `Heap Sort complete! Sorted in ${comparisons} comparisons and ${swaps} swaps.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, k) => k),
      activeRange: null,
      writingIndex: null,
      comparisons,
      swaps,
    },
    activeLineJava: 8,
    activeLinePython: 6,
    stateSummary: summarize(arr, comparisons, swaps),
    tone: 'found',
  });
  return steps;
}

function buildCountingSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const steps: AlgorithmStep<SortingStepState>[] = [];
  const minVal = Math.min(...arr.map((x) => x.value));
  const maxVal = Math.max(...arr.map((x) => x.value));
  const range = Math.max(1, maxVal - minVal + 1);
  const counts = new Array(range).fill(0);
  let swaps = 0;
  let stepId = 0;

  for (let i = 0; i < n; i++) {
    counts[arr[i].value - minVal] += 1;
    steps.push({
      id: stepId++,
      description: `Count frequency of ${arr[i].value} -> count[${arr[i].value}] = ${counts[arr[i].value - minVal]}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: [i],
        swapping: [],
        sorted: [],
        activeRange: [0, i],
        writingIndex: null,
        comparisons: 0,
        swaps,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr, 0, swaps),
      tone: 'compare',
      variables: { value: arr[i].value, frequency: counts[arr[i].value - minVal] },
    });
  }

  let writeIdx = 0;
  const sortedIndices: number[] = [];
  for (let bucket = 0; bucket < range; bucket++) {
    let freq = counts[bucket];
    const val = bucket + minVal;
    while (freq > 0) {
      swaps += 1;
      arr[writeIdx] = { id: nextSortId(), value: val };
      sortedIndices.push(writeIdx);
      steps.push({
        id: stepId++,
        description: `Emit counted value ${val} into sorted slot [${writeIdx}].`,
        state: {
          items: arr.map((x) => ({ ...x })),
          comparing: [],
          swapping: [],
          sorted: [...sortedIndices],
          activeRange: null,
          writingIndex: writeIdx,
          comparisons: 0,
          swaps,
        },
        activeLineJava: 6,
        activeLinePython: 6,
        stateSummary: summarize(arr, 0, swaps),
        tone: 'insert',
        variables: { val, writeIdx, remaining: freq - 1 },
      });
      writeIdx += 1;
      freq -= 1;
    }
  }

  steps.push({
    id: stepId++,
    description: `Counting Sort complete in O(n + k) with ${swaps} writes and 0 key comparisons!`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, k) => k),
      activeRange: null,
      writingIndex: null,
      comparisons: 0,
      swaps,
    },
    activeLineJava: 7,
    activeLinePython: 6,
    stateSummary: summarize(arr, 0, swaps),
    tone: 'found',
  });
  return steps;
}

function buildRadixSortSteps(initial: { id: string; value: number }[]): AlgorithmStep<SortingStepState>[] {
  // Handle negative numbers gracefully by shifting by minOffset during digit extraction
  const arr = initial.map((x) => ({ ...x }));
  const n = arr.length;
  const minVal = Math.min(...arr.map((x) => x.value));
  const offset = minVal < 0 ? -minVal : 0;
  const maxNorm = Math.max(...arr.map((x) => x.value + offset));
  const steps: AlgorithmStep<SortingStepState>[] = [];
  let swaps = 0;
  let stepId = 0;

  for (let exp = 1; Math.floor(maxNorm / exp) > 0 || exp === 1; exp *= 10) {
    if (exp > 1 && Math.floor(maxNorm / exp) === 0) break;
    const buckets: { id: string; value: number }[][] = Array.from({ length: 10 }, () => []);
    for (let i = 0; i < n; i++) {
      const digit = Math.floor((arr[i].value + offset) / exp) % 10;
      buckets[digit].push({ ...arr[i] });
    }

    steps.push({
      id: stepId++,
      description: `Radix Pass (exp = ${exp}): bucket elements by ${exp === 1 ? 'ones' : exp === 10 ? 'tens' : `${exp}s`} digit.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        comparing: Array.from({ length: n }, (_, k) => k),
        swapping: [],
        sorted: [],
        activeRange: [0, n - 1],
        writingIndex: null,
        comparisons: 0,
        swaps,
      },
      activeLineJava: 3,
      activeLinePython: 4,
      stateSummary: summarize(arr, 0, swaps),
      tone: 'active',
      variables: { digitPlace: exp },
    });

    let writeIdx = 0;
    for (let d = 0; d < 10; d++) {
      for (const item of buckets[d]) {
        swaps += 1;
        arr[writeIdx] = { id: nextSortId(), value: item.value };
        steps.push({
          id: stepId++,
          description: `Collect bucket[${d}] -> write ${item.value} at index ${writeIdx} (exp=${exp}).`,
          state: {
            items: arr.map((x) => ({ ...x })),
            comparing: [],
            swapping: [],
            sorted: [],
            activeRange: null,
            writingIndex: writeIdx,
            comparisons: 0,
            swaps,
          },
          activeLineJava: 3,
          activeLinePython: 4,
          stateSummary: summarize(arr, 0, swaps),
          tone: 'insert',
          variables: { digitPlace: exp, bucket: d, value: item.value },
        });
        writeIdx += 1;
      }
    }
  }

  steps.push({
    id: stepId++,
    description: `Radix Sort complete! Sorted across all base-10 digit passes with ${swaps} bucket writes.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      comparing: [],
      swapping: [],
      sorted: Array.from({ length: n }, (_, k) => k),
      activeRange: null,
      writingIndex: null,
      comparisons: 0,
      swaps,
    },
    activeLineJava: 4,
    activeLinePython: 5,
    stateSummary: summarize(arr, 0, swaps),
    tone: 'found',
  });
  return steps;
}
