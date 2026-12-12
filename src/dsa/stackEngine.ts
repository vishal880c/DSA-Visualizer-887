import type { AlgorithmStep, StackStepState } from './types';

let stackUid = 1;
export function nextStackId(): string {
  stackUid += 1;
  return `stk-${stackUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createStackItems(values: number[]): { id: string; value: number }[] {
  return values.map((value) => ({ id: nextStackId(), value }));
}

function summarize(items: { value: number }[]): string {
  if (items.length === 0) return 'Empty stack (TOP = -1)';
  return `[${items.map((i) => i.value).join(', ')}] (TOP = ${items.length - 1}, value = ${items[items.length - 1].value})`;
}

export function buildStackPushSteps(
  initial: { id: string; value: number }[],
  value: number,
  capacity = 8,
): AlgorithmStep<StackStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const steps: AlgorithmStep<StackStepState>[] = [];

  steps.push({
    id: 0,
    description: `Check stack capacity (${arr.length}/${capacity}) before pushing ${value}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      topIndex: arr.length - 1,
      activeIndex: arr.length - 1 >= 0 ? arr.length - 1 : null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: summarize(arr),
    tone: 'active',
  });

  if (arr.length >= capacity) {
    steps.push({
      id: 1,
      description: `Stack Overflow! Capacity ${capacity} reached, cannot push ${value}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        topIndex: arr.length - 1,
        activeIndex: arr.length - 1,
        enteringId: null,
        leavingItem: null,
      },
      activeLineJava: 2,
      activeLinePython: 3,
      stateSummary: summarize(arr),
      tone: 'delete',
    });
    return steps;
  }

  const newItem = { id: nextStackId(), value };
  arr.push(newItem);

  steps.push({
    id: 1,
    description: `Increment TOP to ${arr.length - 1} and push block ${value} onto the stack.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      topIndex: arr.length - 1,
      activeIndex: arr.length - 1,
      enteringId: newItem.id,
      leavingItem: null,
    },
    activeLineJava: 3,
    activeLinePython: 4,
    stateSummary: summarize(arr),
    tone: 'insert',
  });

  return steps;
}

export function buildStackPopSteps(
  initial: { id: string; value: number }[],
): AlgorithmStep<StackStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  if (arr.length === 0) {
    return [
      {
        id: 0,
        description: 'Stack Underflow! Cannot pop from an empty stack.',
        state: {
          items: [],
          topIndex: -1,
          activeIndex: null,
          enteringId: null,
          leavingItem: null,
        },
        activeLineJava: 2,
        activeLinePython: 3,
        stateSummary: summarize(arr),
        tone: 'delete',
      },
    ];
  }

  const topItem = arr[arr.length - 1];
  const steps: AlgorithmStep<StackStepState>[] = [
    {
      id: 0,
      description: `Locate TOP element (${topItem.value}) at index ${arr.length - 1}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        topIndex: arr.length - 1,
        activeIndex: arr.length - 1,
        enteringId: null,
        leavingItem: topItem,
      },
      activeLineJava: 3,
      activeLinePython: 4,
      stateSummary: summarize(arr),
      tone: 'delete',
    },
  ];

  arr.pop();

  steps.push({
    id: 1,
    description: `Popped ${topItem.value}. TOP decremented to ${arr.length - 1}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      topIndex: arr.length - 1,
      activeIndex: arr.length - 1 >= 0 ? arr.length - 1 : null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 4,
    activeLinePython: 4,
    stateSummary: summarize(arr),
    tone: 'found',
  });

  return steps;
}

export function buildStackPeekSteps(
  initial: { id: string; value: number }[],
): AlgorithmStep<StackStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  if (arr.length === 0) {
    return [
      {
        id: 0,
        description: 'Stack is empty (TOP = -1). Nothing to peek.',
        state: {
          items: [],
          topIndex: -1,
          activeIndex: null,
          enteringId: null,
          leavingItem: null,
        },
        activeLineJava: 2,
        activeLinePython: 3,
        stateSummary: summarize(arr),
        tone: 'delete',
      },
    ];
  }

  const topVal = arr[arr.length - 1].value;
  return [
    {
      id: 0,
      description: `Read TOP element at index ${arr.length - 1}: value is ${topVal}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        topIndex: arr.length - 1,
        activeIndex: arr.length - 1,
        enteringId: null,
        leavingItem: null,
      },
      activeLineJava: 3,
      activeLinePython: 4,
      stateSummary: summarize(arr),
      tone: 'found',
    },
  ];
}
