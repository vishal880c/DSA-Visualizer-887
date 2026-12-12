import type { AlgorithmStep, LinkedListNodeData, LinkedListStepState } from './types';

let llUid = 1;
export function nextLLId(): string {
  llUid += 1;
  return `ll-${llUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createLinkedList(values: number[]): LinkedListNodeData[] {
  const nodes: LinkedListNodeData[] = values.map((value) => ({
    id: nextLLId(),
    value,
    nextId: null,
  }));
  for (let i = 0; i < nodes.length - 1; i++) {
    nodes[i].nextId = nodes[i + 1].id;
  }
  return nodes;
}

function cloneNodes(nodes: LinkedListNodeData[]): LinkedListNodeData[] {
  return nodes.map((n) => ({ ...n }));
}

function summarize(nodes: LinkedListNodeData[]): string {
  if (nodes.length === 0) return 'Empty Linked List (HEAD -> null)';
  return `${nodes.map((n) => n.value).join(' -> ')} -> null`;
}

export function buildLLInsertHeadSteps(
  initial: LinkedListNodeData[],
  value: number,
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = cloneNodes(initial);
  const newNode: LinkedListNodeData = {
    id: nextLLId(),
    value,
    nextId: nodes[0]?.id ?? null,
  };

  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  steps.push({
    id: 0,
    description: `Allocate new node(${value}) and point its next reference to current HEAD.`,
    state: {
      nodes: [newNode, ...nodes],
      headId: nodes[0]?.id ?? newNode.id,
      tailId: nodes[nodes.length - 1]?.id ?? newNode.id,
      activeNodeId: newNode.id,
      prevNodeId: null,
      foundNodeId: null,
      newNodeId: newNode.id,
      deletingNodeId: null,
      visitedIds: [],
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: summarize([newNode, ...nodes]),
    tone: 'insert',
  });

  const updated = [newNode, ...nodes];
  steps.push({
    id: 1,
    description: `Move HEAD pointer to new node(${value}). Insertion at head complete in O(1).`,
    state: {
      nodes: cloneNodes(updated),
      headId: newNode.id,
      tailId: updated[updated.length - 1].id,
      activeNodeId: newNode.id,
      prevNodeId: null,
      foundNodeId: newNode.id,
      newNodeId: newNode.id,
      deletingNodeId: null,
      visitedIds: [newNode.id],
    },
    activeLineJava: 4,
    activeLinePython: 4,
    stateSummary: summarize(updated),
    tone: 'found',
  });

  return steps;
}

export function buildLLInsertTailSteps(
  initial: LinkedListNodeData[],
  value: number,
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = cloneNodes(initial);
  const newNode: LinkedListNodeData = { id: nextLLId(), value, nextId: null };
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  let stepId = 0;

  if (nodes.length === 0) {
    steps.push({
      id: stepId++,
      description: `List is empty. New node(${value}) becomes both HEAD and TAIL.`,
      state: {
        nodes: [newNode],
        headId: newNode.id,
        tailId: newNode.id,
        activeNodeId: newNode.id,
        prevNodeId: null,
        foundNodeId: newNode.id,
        newNodeId: newNode.id,
        deletingNodeId: null,
        visitedIds: [newNode.id],
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: summarize([newNode]),
      tone: 'insert',
    });
    return steps;
  }

  const visited: string[] = [];
  for (let i = 0; i < nodes.length; i++) {
    visited.push(nodes[i].id);
    steps.push({
      id: stepId++,
      description:
        i < nodes.length - 1
          ? `Traverse node(${nodes[i].value}): next is not null, advance curr = curr.next.`
          : `Reached TAIL node(${nodes[i].value}) where next == null.`,
      state: {
        nodes: cloneNodes(nodes),
        headId: nodes[0].id,
        tailId: nodes[nodes.length - 1].id,
        activeNodeId: nodes[i].id,
        prevNodeId: i > 0 ? nodes[i - 1].id : null,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: null,
        visitedIds: [...visited],
      },
      activeLineJava: 5,
      activeLinePython: 5,
      stateSummary: summarize(nodes),
      tone: 'active',
    });
  }

  nodes[nodes.length - 1].nextId = newNode.id;
  const updated = [...nodes, newNode];

  steps.push({
    id: stepId++,
    description: `Attach new node(${value}) to curr.next and update TAIL.`,
    state: {
      nodes: cloneNodes(updated),
      headId: updated[0].id,
      tailId: newNode.id,
      activeNodeId: newNode.id,
      prevNodeId: updated[updated.length - 2].id,
      foundNodeId: newNode.id,
      newNodeId: newNode.id,
      deletingNodeId: null,
      visitedIds: [...visited, newNode.id],
    },
    activeLineJava: 6,
    activeLinePython: 6,
    stateSummary: summarize(updated),
    tone: 'insert',
  });

  return steps;
}

export function buildLLInsertAtSteps(
  initial: LinkedListNodeData[],
  position: number,
  value: number,
): AlgorithmStep<LinkedListStepState>[] {
  if (position <= 0 || initial.length === 0) {
    return buildLLInsertHeadSteps(initial, value);
  }
  if (position >= initial.length) {
    return buildLLInsertTailSteps(initial, value);
  }

  const nodes = cloneNodes(initial);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  const visited: string[] = [];
  let stepId = 0;

  for (let i = 0; i < position; i++) {
    visited.push(nodes[i].id);
    steps.push({
      id: stepId++,
      description: `Traverse to position ${i} (value ${nodes[i].value})${i === position - 1 ? ' — predecessor found!' : ''}.`,
      state: {
        nodes: cloneNodes(nodes),
        headId: nodes[0].id,
        tailId: nodes[nodes.length - 1].id,
        activeNodeId: nodes[i].id,
        prevNodeId: i > 0 ? nodes[i - 1].id : null,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: null,
        visitedIds: [...visited],
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: summarize(nodes),
      tone: 'active',
    });
  }

  const prev = nodes[position - 1];
  const next = nodes[position];
  const newNode: LinkedListNodeData = {
    id: nextLLId(),
    value,
    nextId: next.id,
  };
  prev.nextId = newNode.id;

  const updated = [
    ...nodes.slice(0, position),
    newNode,
    ...nodes.slice(position),
  ];

  steps.push({
    id: stepId++,
    description: `Link node(${value}).next -> node(${next.value}) and node(${prev.value}).next -> node(${value}).`,
    state: {
      nodes: cloneNodes(updated),
      headId: updated[0].id,
      tailId: updated[updated.length - 1].id,
      activeNodeId: newNode.id,
      prevNodeId: prev.id,
      foundNodeId: newNode.id,
      newNodeId: newNode.id,
      deletingNodeId: null,
      visitedIds: [...visited, newNode.id],
    },
    activeLineJava: 7,
    activeLinePython: 7,
    stateSummary: summarize(updated),
    tone: 'insert',
  });

  return steps;
}

export function buildLLDeleteSteps(
  initial: LinkedListNodeData[],
  targetValue: number,
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = cloneNodes(initial);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  let stepId = 0;

  if (nodes.length === 0) {
    return [
      {
        id: 0,
        description: 'Linked list is empty. Nothing to delete.',
        state: {
          nodes: [],
          headId: null,
          tailId: null,
          activeNodeId: null,
          prevNodeId: null,
          foundNodeId: null,
          newNodeId: null,
          deletingNodeId: null,
          visitedIds: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarize(nodes),
        tone: 'delete',
      },
    ];
  }

  if (nodes[0].value === targetValue) {
    const removed = nodes[0];
    steps.push({
      id: stepId++,
      description: `HEAD node(${removed.value}) matches ${targetValue}. Advance HEAD to next node.`,
      state: {
        nodes: cloneNodes(nodes),
        headId: nodes[0].id,
        tailId: nodes[nodes.length - 1].id,
        activeNodeId: removed.id,
        prevNodeId: null,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: removed.id,
        visitedIds: [removed.id],
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarize(nodes),
      tone: 'delete',
    });

    const updated = nodes.slice(1);
    steps.push({
      id: stepId++,
      description: `Deleted HEAD node(${removed.value}).`,
      state: {
        nodes: cloneNodes(updated),
        headId: updated[0]?.id ?? null,
        tailId: updated[updated.length - 1]?.id ?? null,
        activeNodeId: updated[0]?.id ?? null,
        prevNodeId: null,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: null,
        visitedIds: [],
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarize(updated),
      tone: 'found',
    });
    return steps;
  }

  const visited: string[] = [nodes[0].id];
  for (let i = 0; i < nodes.length - 1; i++) {
    const curr = nodes[i];
    const next = nodes[i + 1];

    steps.push({
      id: stepId++,
      description: `Inspect curr(${curr.value}) and check curr.next(${next.value}) against ${targetValue}.`,
      state: {
        nodes: cloneNodes(nodes),
        headId: nodes[0].id,
        tailId: nodes[nodes.length - 1].id,
        activeNodeId: next.id,
        prevNodeId: curr.id,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: next.value === targetValue ? next.id : null,
        visitedIds: [...visited],
      },
      activeLineJava: 5,
      activeLinePython: 5,
      stateSummary: summarize(nodes),
      tone: next.value === targetValue ? 'delete' : 'compare',
    });

    if (next.value === targetValue) {
      curr.nextId = next.nextId;
      const updated = nodes.filter((n) => n.id !== next.id);
      steps.push({
        id: stepId++,
        description: `Bypassed node(${next.value}) by linking node(${curr.value}).next -> ${curr.nextId ? 'next node' : 'null'}.`,
        state: {
          nodes: cloneNodes(updated),
          headId: updated[0]?.id ?? null,
          tailId: updated[updated.length - 1]?.id ?? null,
          activeNodeId: curr.id,
          prevNodeId: null,
          foundNodeId: curr.id,
          newNodeId: null,
          deletingNodeId: null,
          visitedIds: [...visited],
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: summarize(updated),
        tone: 'found',
      });
      return steps;
    }

    visited.push(next.id);
  }

  steps.push({
    id: stepId++,
    description: `Value ${targetValue} not found in the linked list.`,
    state: {
      nodes: cloneNodes(nodes),
      headId: nodes[0].id,
      tailId: nodes[nodes.length - 1].id,
      activeNodeId: null,
      prevNodeId: null,
      foundNodeId: null,
      newNodeId: null,
      deletingNodeId: null,
      visitedIds: visited,
    },
    activeLineJava: 8,
    activeLinePython: 7,
    stateSummary: summarize(nodes),
    tone: 'delete',
  });

  return steps;
}

export function buildLLSearchSteps(
  initial: LinkedListNodeData[],
  targetValue: number,
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = cloneNodes(initial);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  const visited: string[] = [];
  let stepId = 0;

  for (let i = 0; i < nodes.length; i++) {
    visited.push(nodes[i].id);
    steps.push({
      id: stepId++,
      description: `Check node at index ${i} (value ${nodes[i].value}) against target ${targetValue}.`,
      state: {
        nodes: cloneNodes(nodes),
        headId: nodes[0].id,
        tailId: nodes[nodes.length - 1].id,
        activeNodeId: nodes[i].id,
        prevNodeId: i > 0 ? nodes[i - 1].id : null,
        foundNodeId: null,
        newNodeId: null,
        deletingNodeId: null,
        visitedIds: [...visited],
      },
      activeLineJava: 5,
      activeLinePython: 4,
      stateSummary: summarize(nodes),
      tone: 'compare',
    });

    if (nodes[i].value === targetValue) {
      steps.push({
        id: stepId++,
        description: `Found target ${targetValue} at position ${i}!`,
        state: {
          nodes: cloneNodes(nodes),
          headId: nodes[0].id,
          tailId: nodes[nodes.length - 1].id,
          activeNodeId: nodes[i].id,
          prevNodeId: null,
          foundNodeId: nodes[i].id,
          newNodeId: null,
          deletingNodeId: null,
          visitedIds: [...visited],
        },
        activeLineJava: 5,
        activeLinePython: 4,
        stateSummary: summarize(nodes),
        tone: 'found',
      });
      return steps;
    }
  }

  steps.push({
    id: stepId++,
    description: `Reached null at end of list. Target ${targetValue} not found.`,
    state: {
      nodes: cloneNodes(nodes),
      headId: nodes[0]?.id ?? null,
      tailId: nodes[nodes.length - 1]?.id ?? null,
      activeNodeId: null,
      prevNodeId: null,
      foundNodeId: null,
      newNodeId: null,
      deletingNodeId: null,
      visitedIds: visited,
    },
    activeLineJava: 8,
    activeLinePython: 6,
    stateSummary: summarize(nodes),
    tone: 'delete',
  });

  return steps;
}
