import type { AlgorithmStep, LinkedListMode, LinkedListNodeData, LinkedListStepState } from './types';

let llUid = 1;
export function nextLLId(): string {
  llUid += 1;
  return `ll-${llUid}-${Math.random().toString(36).slice(2, 6)}`;
}

export function normalizeLinkedList(
  nodes: LinkedListNodeData[],
  mode: LinkedListMode = 'singly',
): LinkedListNodeData[] {
  const cloned = nodes.map((n) => ({ ...n }));
  for (let i = 0; i < cloned.length; i++) {
    cloned[i].nextId = i < cloned.length - 1 ? cloned[i + 1].id : mode === 'circular' && cloned.length > 0 ? cloned[0].id : null;
    cloned[i].prevId = mode === 'doubly' && i > 0 ? cloned[i - 1].id : null;
  }
  return cloned;
}

export function createLinkedList(values: number[], mode: LinkedListMode = 'singly'): LinkedListNodeData[] {
  const nodes: LinkedListNodeData[] = values.map((value) => ({
    id: nextLLId(),
    value,
    nextId: null,
    prevId: null,
  }));
  return normalizeLinkedList(nodes, mode);
}

function cloneNodes(nodes: LinkedListNodeData[]): LinkedListNodeData[] {
  return nodes.map((n) => ({ ...n }));
}

function summarize(nodes: LinkedListNodeData[], mode: LinkedListMode = 'singly'): string {
  if (nodes.length === 0) return 'Empty Linked List (HEAD -> null)';
  if (mode === 'doubly') return `null <- ${nodes.map((n) => n.value).join(' <-> ')} -> null`;
  if (mode === 'circular') return `${nodes.map((n) => n.value).join(' -> ')} -> (HEAD ${nodes[0].value})`;
  return `${nodes.map((n) => n.value).join(' -> ')} -> null`;
}

export function buildLLInsertHeadSteps(
  initial: LinkedListNodeData[],
  value: number,
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = cloneNodes(initial);
  const newNode: LinkedListNodeData = {
    id: nextLLId(),
    value,
    nextId: nodes[0]?.id ?? null,
    prevId: null,
  };

  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  const draft = normalizeLinkedList([newNode, ...nodes], mode);
  steps.push({
    id: 0,
    description: `Allocate new node(${value}) and point its next reference to current HEAD.`,
    state: {
      mode,
      nodes: draft,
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
    stateSummary: summarize(draft, mode),
    tone: 'insert',
  });

  const updated = normalizeLinkedList([newNode, ...nodes], mode);
  steps.push({
    id: 1,
    description: `Move HEAD pointer to new node(${value}).${mode === 'circular' ? ' Update TAIL.next -> HEAD.' : mode === 'doubly' ? ' Update oldHead.prev -> newNode.' : ''} Insertion complete in O(1).`,
    state: {
      mode,
      nodes: updated,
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
    stateSummary: summarize(updated, mode),
    tone: 'found',
  });

  return steps;
}

export function buildLLInsertTailSteps(
  initial: LinkedListNodeData[],
  value: number,
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = normalizeLinkedList(cloneNodes(initial), mode);
  const newNode: LinkedListNodeData = { id: nextLLId(), value, nextId: null, prevId: null };
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  let stepId = 0;

  if (nodes.length === 0) {
    const single = normalizeLinkedList([newNode], mode);
    steps.push({
      id: stepId++,
      description: `List is empty. New node(${value}) becomes both HEAD and TAIL.`,
      state: {
        mode,
        nodes: single,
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
      stateSummary: summarize(single, mode),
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
          ? `Traverse node(${nodes[i].value}): advance curr = curr.next.`
          : `Reached TAIL node(${nodes[i].value}).`,
      state: {
        mode,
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
      stateSummary: summarize(nodes, mode),
      tone: 'active',
    });
  }

  const updated = normalizeLinkedList([...nodes, newNode], mode);

  steps.push({
    id: stepId++,
    description: `Attach new node(${value}) at TAIL.${mode === 'doubly' ? ' Set newNode.prev = oldTail.' : mode === 'circular' ? ' Wrap newNode.next = HEAD.' : ''}`,
    state: {
      mode,
      nodes: updated,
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
    stateSummary: summarize(updated, mode),
    tone: 'insert',
  });

  return steps;
}

export function buildLLInsertAtSteps(
  initial: LinkedListNodeData[],
  position: number,
  value: number,
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState>[] {
  if (position <= 0 || initial.length === 0) {
    return buildLLInsertHeadSteps(initial, value, mode);
  }
  if (position >= initial.length) {
    return buildLLInsertTailSteps(initial, value, mode);
  }

  const nodes = normalizeLinkedList(cloneNodes(initial), mode);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  const visited: string[] = [];
  let stepId = 0;

  for (let i = 0; i < position; i++) {
    visited.push(nodes[i].id);
    steps.push({
      id: stepId++,
      description: `Traverse to position ${i} (value ${nodes[i].value})${i === position - 1 ? ' — predecessor found!' : ''}.`,
      state: {
        mode,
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
      stateSummary: summarize(nodes, mode),
      tone: 'active',
    });
  }

  const prev = nodes[position - 1];
  const next = nodes[position];
  const newNode: LinkedListNodeData = {
    id: nextLLId(),
    value,
    nextId: next.id,
    prevId: mode === 'doubly' ? prev.id : null,
  };

  const updated = normalizeLinkedList([
    ...nodes.slice(0, position),
    newNode,
    ...nodes.slice(position),
  ], mode);

  steps.push({
    id: stepId++,
    description: `Link node(${value}).next -> node(${next.value}) and node(${prev.value}).next -> node(${value}).`,
    state: {
      mode,
      nodes: updated,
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
    stateSummary: summarize(updated, mode),
    tone: 'insert',
  });

  return steps;
}

export function buildLLDeleteSteps(
  initial: LinkedListNodeData[],
  targetValue: number,
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = normalizeLinkedList(cloneNodes(initial), mode);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  let stepId = 0;

  if (nodes.length === 0) {
    return [
      {
        id: 0,
        description: 'Linked list is empty. Nothing to delete.',
        state: {
          mode,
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
        stateSummary: summarize(nodes, mode),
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
        mode,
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
      stateSummary: summarize(nodes, mode),
      tone: 'delete',
    });

    const updated = normalizeLinkedList(nodes.slice(1), mode);
    steps.push({
      id: stepId++,
      description: `Deleted HEAD node(${removed.value}).`,
      state: {
        mode,
        nodes: updated,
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
      stateSummary: summarize(updated, mode),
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
        mode,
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
      stateSummary: summarize(nodes, mode),
      tone: next.value === targetValue ? 'delete' : 'compare',
    });

    if (next.value === targetValue) {
      const updated = normalizeLinkedList(nodes.filter((n) => n.id !== next.id), mode);
      steps.push({
        id: stepId++,
        description: `Bypassed node(${next.value}) and rewired neighboring pointers.`,
        state: {
          mode,
          nodes: updated,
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
        stateSummary: summarize(updated, mode),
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
      mode,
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
    stateSummary: summarize(nodes, mode),
    tone: 'delete',
  });

  return steps;
}

export function buildLLSearchSteps(
  initial: LinkedListNodeData[],
  targetValue: number,
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState>[] {
  const nodes = normalizeLinkedList(cloneNodes(initial), mode);
  const steps: AlgorithmStep<LinkedListStepState>[] = [];
  const visited: string[] = [];
  let stepId = 0;

  for (let i = 0; i < nodes.length; i++) {
    visited.push(nodes[i].id);
    steps.push({
      id: stepId++,
      description: `Check node at index ${i} (value ${nodes[i].value}) against target ${targetValue}.`,
      state: {
        mode,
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
      stateSummary: summarize(nodes, mode),
      tone: 'compare',
    });

    if (nodes[i].value === targetValue) {
      steps.push({
        id: stepId++,
        description: `Found target ${targetValue} at position ${i}!`,
        state: {
          mode,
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
        stateSummary: summarize(nodes, mode),
        tone: 'found',
      });
      return steps;
    }
  }

  steps.push({
    id: stepId++,
    description:
      mode === 'circular'
        ? `Returned to HEAD after full cycle. Target ${targetValue} not found.`
        : `Reached null at end of list. Target ${targetValue} not found.`,
    state: {
      mode,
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
    stateSummary: summarize(nodes, mode),
    tone: 'delete',
  });

  return steps;
}
