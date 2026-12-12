import type { AlgorithmStep, QueueStepState } from './types';

let queueUid = 1;
export function nextQueueId(): string {
  queueUid += 1;
  return `que-${queueUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createQueueItems(values: number[]): { id: string; value: number }[] {
  return values.map((value) => ({ id: nextQueueId(), value }));
}

function summarize(items: { value: number }[]): string {
  if (items.length === 0) return 'Empty queue (FRONT = -1, REAR = -1)';
  return `[${items.map((i) => i.value).join(', ')}] (FRONT=${items[0].value}, REAR=${items[items.length - 1].value})`;
}

export function buildQueueEnqueueSteps(
  initial: { id: string; value: number }[],
  value: number,
  capacity = 10,
): AlgorithmStep<QueueStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  const steps: AlgorithmStep<QueueStepState>[] = [];

  steps.push({
    id: 0,
    description: `Check queue capacity (${arr.length}/${capacity}) before enqueueing ${value}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      frontIndex: arr.length > 0 ? 0 : -1,
      rearIndex: arr.length - 1,
      activeIndex: arr.length > 0 ? arr.length - 1 : null,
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
      description: `Queue is full (capacity ${capacity}). Cannot enqueue ${value}.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        frontIndex: 0,
        rearIndex: arr.length - 1,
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

  const newItem = { id: nextQueueId(), value };
  arr.push(newItem);

  steps.push({
    id: 1,
    description: `Advance REAR pointer to index ${arr.length - 1} and insert ${value}.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      frontIndex: 0,
      rearIndex: arr.length - 1,
      activeIndex: arr.length - 1,
      enteringId: newItem.id,
      leavingItem: null,
    },
    activeLineJava: 4,
    activeLinePython: 4,
    stateSummary: summarize(arr),
    tone: 'insert',
  });

  return steps;
}

export function buildQueueDequeueSteps(
  initial: { id: string; value: number }[],
): AlgorithmStep<QueueStepState>[] {
  const arr = initial.map((x) => ({ ...x }));
  if (arr.length === 0) {
    return [
      {
        id: 0,
        description: 'Queue is empty! Cannot dequeue from FRONT.',
        state: {
          items: [],
          frontIndex: -1,
          rearIndex: -1,
          activeIndex: null,
          enteringId: null,
          leavingItem: null,
        },
        activeLineJava: 2,
        activeLinePython: 4,
        stateSummary: summarize(arr),
        tone: 'delete',
      },
    ];
  }

  const frontItem = arr[0];
  const steps: AlgorithmStep<QueueStepState>[] = [
    {
      id: 0,
      description: `Select FRONT element (${frontItem.value}) at index 0 for removal.`,
      state: {
        items: arr.map((x) => ({ ...x })),
        frontIndex: 0,
        rearIndex: arr.length - 1,
        activeIndex: 0,
        enteringId: null,
        leavingItem: frontItem,
      },
      activeLineJava: 3,
      activeLinePython: 5,
      stateSummary: summarize(arr),
      tone: 'delete',
    },
  ];

  arr.shift();

  steps.push({
    id: 1,
    description:
      arr.length > 0
        ? `Dequeued ${frontItem.value}. New FRONT is ${arr[0].value}, REAR is ${arr[arr.length - 1].value}.`
        : `Dequeued ${frontItem.value}. Queue is now empty.`,
    state: {
      items: arr.map((x) => ({ ...x })),
      frontIndex: arr.length > 0 ? 0 : -1,
      rearIndex: arr.length - 1,
      activeIndex: arr.length > 0 ? 0 : null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 4,
    activeLinePython: 5,
    stateSummary: summarize(arr),
    tone: 'found',
  });

  return steps;
}
