import type { AlgorithmStep, ArrayStepState } from './types';

let uidCounter = 1;
export function nextArrayId(): string {
  uidCounter += 1;
  return `arr-${uidCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createArrayItems(values: number[]): { id: string; value: number }[] {
  return values.map((value) => ({ id: nextArrayId(), value }));
}

export function parseCustomArrayInput(raw: string, maxLength = 14): { values: number[]; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { values: [], error: 'Enter at least one number separated by commas or spaces.' };
  }
  const parts = trimmed.split(/[\s,]+/).filter(Boolean);
  if (parts.length > maxLength) {
    return { values: [], error: `Maximum ${maxLength} elements allowed for clear 3D visualization.` };
  }
  const parsed: number[] = [];
  for (const part of parts) {
    const num = Number(part);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < -999 || num > 999) {
      return { values: [], error: `Invalid value "${part}". Use integers between -999 and 999.` };
    }
    parsed.push(num);
  }
  return { values: parsed, error: null };
}

function summarize(items: { value: number }[]): string {
  return `[${items.map((x) => x.value).join(', ')}] (length ${items.length})`;
}

export function buildArrayInsertSteps(
  initial: { id: string; value: number }[],
  index: number,
  value: number,
): AlgorithmStep<ArrayStepState>[] {
  const steps: AlgorithmStep<ArrayStepState>[] = [];
  const arr = initial.map((x) => ({ ...x }));
  let stepId = 0;

  steps.push({
    id: stepId++,
    description: `Prepare to insert value ${value} at index ${index}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: index < arr.length ? index : null,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: summarize(arr),
    tone: 'active',
  });

  // Expand array by 1 empty slot at the end
  const newItem = { id: nextArrayId(), value };
  arr.push({ id: nextArrayId(), value: 0 });

  for (let i = initial.length - 1; i >= index; i--) {
    steps.push({
      id: stepId++,
      description: `Shift element ${arr[i].value} from index ${i} to index ${i + 1}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        activeIndex: i,
        secondaryIndex: i + 1,
        foundIndex: null,
        shiftingIndices: [i, i + 1],
        insertedIndex: null,
        deletedIndex: null,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr),
      tone: 'swap',
    });

    const moved = arr[i];
    arr[i + 1] = moved;
    arr[i] = { id: nextArrayId(), value: moved.value };

    steps.push({
      id: stepId++,
      description: `Index ${i + 1} now holds ${arr[i + 1].value}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        activeIndex: i + 1,
        secondaryIndex: i,
        foundIndex: null,
        shiftingIndices: [i + 1],
        insertedIndex: null,
        deletedIndex: null,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: summarize(arr),
      tone: 'active',
    });
  }

  arr[index] = newItem;

  steps.push({
    id: stepId++,
    description: `Write ${value} into index ${index}. Insertion complete.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: index,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: index,
      deletedIndex: null,
    },
    activeLineJava: 6,
    activeLinePython: 5,
    stateSummary: summarize(arr),
    tone: 'insert',
  });

  return steps;
}

export function buildArrayDeleteSteps(
  initial: { id: string; value: number }[],
  index: number,
): AlgorithmStep<ArrayStepState>[] {
  const steps: AlgorithmStep<ArrayStepState>[] = [];
  const arr = initial.map((x) => ({ ...x }));
  let stepId = 0;
  const targetVal = arr[index].value;

  steps.push({
    id: stepId++,
    description: `Target index ${index} (value ${targetVal}) marked for deletion.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: index,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: index,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: summarize(arr),
    tone: 'delete',
  });

  for (let i = index; i < initial.length - 1; i++) {
    steps.push({
      id: stepId++,
      description: `Shift element ${arr[i + 1].value} left from index ${i + 1} to index ${i}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        activeIndex: i,
        secondaryIndex: i + 1,
        foundIndex: null,
        shiftingIndices: [i, i + 1],
        insertedIndex: null,
        deletedIndex: null,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize(arr),
      tone: 'swap',
    });

    const moved = arr[i + 1];
    arr[i] = moved;
    arr[i + 1] = { id: nextArrayId(), value: moved.value };

    steps.push({
      id: stepId++,
      description: `Index ${i} updated to ${arr[i].value}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        activeIndex: i,
        secondaryIndex: null,
        foundIndex: null,
        shiftingIndices: [i],
        insertedIndex: null,
        deletedIndex: null,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: summarize(arr),
      tone: 'active',
    });
  }

  arr.pop();

  steps.push({
    id: stepId++,
    description: `Remove trailing slot. Deleted value ${targetVal}; array length is now ${arr.length}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: null,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: null,
    },
    activeLineJava: 6,
    activeLinePython: 5,
    stateSummary: summarize(arr),
    tone: 'found',
  });

  return steps;
}

export function buildArrayUpdateSteps(
  initial: { id: string; value: number }[],
  index: number,
  newValue: number,
): AlgorithmStep<ArrayStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const oldVal = arr[index].value;

  const step1: AlgorithmStep<ArrayStepState> = {
    id: 0,
    description: `Access index ${index} directly in O(1) time (current value: ${oldVal}).`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: index,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: null,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: summarize(arr),
    tone: 'active',
  };

  arr[index] = { ...arr[index], value: newValue };

  const step2: AlgorithmStep<ArrayStepState> = {
    id: 1,
    description: `Updated arr[${index}] from ${oldVal} to ${newValue}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: index,
      secondaryIndex: null,
      foundIndex: index,
      shiftingIndices: [],
      insertedIndex: index,
      deletedIndex: null,
    },
    activeLineJava: 3,
    activeLinePython: 4,
    stateSummary: summarize(arr),
    tone: 'found',
  };

  return [step1, step2];
}

export function buildArraySearchSteps(
  initial: { id: string; value: number }[],
  target: number,
): AlgorithmStep<ArrayStepState>[] {
  const steps: AlgorithmStep<ArrayStepState>[] = [];
  const arr = initial.map((x) => ({ ...x }));
  let stepId = 0;

  for (let i = 0; i < arr.length; i++) {
    steps.push({
      id: stepId++,
      description: `Compare arr[${i}] (${arr[i].value}) with target ${target}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        activeIndex: i,
        secondaryIndex: null,
        foundIndex: null,
        shiftingIndices: [],
        insertedIndex: null,
        deletedIndex: null,
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarize(arr),
      tone: 'compare',
    });

    if (arr[i].value === target) {
      steps.push({
        id: stepId++,
        description: `Match found! Target ${target} located at index ${i}.`,
        state: {
          items: arr.map((x) => ({ ...x })),
          activeIndex: i,
          secondaryIndex: null,
          foundIndex: i,
          shiftingIndices: [],
          insertedIndex: null,
          deletedIndex: null,
        },
        activeLineJava: 3,
        activeLinePython: 4,
        stateSummary: summarize(arr),
        tone: 'found',
      });
      return steps;
    }
  }

  steps.push({
    id: stepId++,
    description: `Target ${target} was not found in the array (returns -1).`,
    state: {
      items: arr.map((x) => ({ ...x })),
      activeIndex: null,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: null,
    },
    activeLineJava: 5,
    activeLinePython: 5,
    stateSummary: summarize(arr),
    tone: 'delete',
  });

  return steps;
}
