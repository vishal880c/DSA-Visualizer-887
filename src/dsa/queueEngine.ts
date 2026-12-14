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

export interface CircularQueueSnapshot {
  slots: ({ id: string; value: number } | null)[];
  frontIndex: number;
  rearIndex: number;
  capacity: number;
}

export function createCircularQueueSnapshot(values: number[], capacity = 8): CircularQueueSnapshot {
  const slots: ({ id: string; value: number } | null)[] = Array.from({ length: capacity }, () => null);
  const count = Math.min(values.length, capacity);
  for (let i = 0; i < count; i++) {
    slots[i] = { id: nextQueueId(), value: values[i] };
  }
  return {
    slots,
    frontIndex: count > 0 ? 0 : -1,
    rearIndex: count > 0 ? count - 1 : -1,
    capacity,
  };
}

function summarizeCircular(snap: CircularQueueSnapshot): string {
  const active = snap.slots.filter(Boolean).map((x) => x!.value);
  if (snap.frontIndex === -1) return `Circular Queue empty (cap=${snap.capacity}, FRONT=-1, REAR=-1)`;
  return `[${active.join(', ')}] · cap=${snap.capacity}, FRONT=${snap.frontIndex}, REAR=${snap.rearIndex}`;
}

export function buildCircularEnqueueSteps(
  snap: CircularQueueSnapshot,
  value: number,
): AlgorithmStep<QueueStepState>[] {
  const cap = snap.capacity;
  const slots = snap.slots.map((s) => (s ? { ...s } : null));
  const front = snap.frontIndex;
  const rear = snap.rearIndex;
  const isFull = front !== -1 && (rear + 1) % cap === front;

  const toItems = (arr: ({ id: string; value: number } | null)[]) =>
    arr.filter((x): x is { id: string; value: number } => Boolean(x));

  const steps: AlgorithmStep<QueueStepState>[] = [
    {
      id: 0,
      description: `Check Circular Queue full condition: (REAR + 1) % ${cap} == FRONT (${(rear + 1) % cap} == ${front}).`,
      state: {
        mode: 'circular',
        capacity: cap,
        slots: slots.map((s) => (s ? { ...s } : null)),
        items: toItems(slots),
        frontIndex: front,
        rearIndex: rear,
        activeIndex: rear >= 0 ? rear : null,
        enteringId: null,
        leavingItem: null,
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarizeCircular({ slots, frontIndex: front, rearIndex: rear, capacity: cap }),
      tone: 'active',
      variables: { front, rear, capacity: cap, nextRear: (rear + 1) % cap },
    },
  ];

  if (isFull) {
    steps.push({
      id: 1,
      description: `Circular Queue Overflow! Slot ${(rear + 1) % cap} is occupied by FRONT.`,
      state: {
        mode: 'circular',
        capacity: cap,
        slots,
        items: toItems(slots),
        frontIndex: front,
        rearIndex: rear,
        activeIndex: front,
        enteringId: null,
        leavingItem: null,
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarizeCircular({ slots, frontIndex: front, rearIndex: rear, capacity: cap }),
      tone: 'delete',
      variables: { front, rear, overflow: 'true' },
    });
    return steps;
  }

  const nextFront = front === -1 ? 0 : front;
  const nextRear = front === -1 ? 0 : (rear + 1) % cap;
  const newItem = { id: nextQueueId(), value };
  slots[nextRear] = newItem;

  steps.push({
    id: 1,
    description:
      nextRear < rear
        ? `Wrap REAR around via (${rear} + 1) % ${cap} = ${nextRear} and store ${value}.`
        : `Advance REAR = (${rear} + 1) % ${cap} = ${nextRear} and insert ${value}.`,
    state: {
      mode: 'circular',
      capacity: cap,
      slots: slots.map((s) => (s ? { ...s } : null)),
      items: toItems(slots),
      frontIndex: nextFront,
      rearIndex: nextRear,
      activeIndex: nextRear,
      enteringId: newItem.id,
      leavingItem: null,
    },
    activeLineJava: 4,
    activeLinePython: 4,
    stateSummary: summarizeCircular({ slots, frontIndex: nextFront, rearIndex: nextRear, capacity: cap }),
    tone: 'insert',
    variables: { front: nextFront, rear: nextRear, inserted: value },
  });

  return steps;
}

export function buildCircularDequeueSteps(
  snap: CircularQueueSnapshot,
): AlgorithmStep<QueueStepState>[] {
  const cap = snap.capacity;
  const slots = snap.slots.map((s) => (s ? { ...s } : null));
  const front = snap.frontIndex;
  const rear = snap.rearIndex;
  const toItems = (arr: ({ id: string; value: number } | null)[]) =>
    arr.filter((x): x is { id: string; value: number } => Boolean(x));

  if (front === -1 || !slots[front]) {
    return [
      {
        id: 0,
        description: 'Circular Queue Underflow! FRONT == -1, queue is empty.',
        state: {
          mode: 'circular',
          capacity: cap,
          slots,
          items: [],
          frontIndex: -1,
          rearIndex: -1,
          activeIndex: null,
          enteringId: null,
          leavingItem: null,
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeCircular({ slots, frontIndex: -1, rearIndex: -1, capacity: cap }),
        tone: 'delete',
        variables: { front: -1, rear: -1 },
      },
    ];
  }

  const leaving = slots[front]!;
  const steps: AlgorithmStep<QueueStepState>[] = [
    {
      id: 0,
      description: `Read FRONT slot[${front}] = ${leaving.value} before advancing FRONT modulo ${cap}.`,
      state: {
        mode: 'circular',
        capacity: cap,
        slots: slots.map((s) => (s ? { ...s } : null)),
        items: toItems(slots),
        frontIndex: front,
        rearIndex: rear,
        activeIndex: front,
        enteringId: null,
        leavingItem: leaving,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarizeCircular({ slots, frontIndex: front, rearIndex: rear, capacity: cap }),
      tone: 'delete',
      variables: { front, rear, removed: leaving.value },
    },
  ];

  slots[front] = null;
  const nextFront = front === rear ? -1 : (front + 1) % cap;
  const nextRear = front === rear ? -1 : rear;

  steps.push({
    id: 1,
    description:
      nextFront === -1
        ? `Dequeued ${leaving.value}. Only element removed — reset FRONT = REAR = -1.`
        : `Dequeued ${leaving.value}. FRONT wraps to (${front} + 1) % ${cap} = ${nextFront}.`,
    state: {
      mode: 'circular',
      capacity: cap,
      slots: slots.map((s) => (s ? { ...s } : null)),
      items: toItems(slots),
      frontIndex: nextFront,
      rearIndex: nextRear,
      activeIndex: nextFront >= 0 ? nextFront : null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 5,
    activeLinePython: 5,
    stateSummary: summarizeCircular({ slots, frontIndex: nextFront, rearIndex: nextRear, capacity: cap }),
    tone: 'found',
    variables: { front: nextFront, rear: nextRear },
  });

  return steps;
}

