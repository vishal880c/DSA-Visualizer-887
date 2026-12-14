import type {
  AlgorithmStep,
  PositionedTreeNode,
  TreeMode,
  TreeNodeRecord,
  TreeStepState,
} from './types';

let treeUid = 1;
export function nextTreeId(): string {
  treeUid += 1;
  return `tree-${treeUid}-${Math.random().toString(36).slice(2, 6)}`;
}

function cloneNodes(nodes: Record<string, TreeNodeRecord>): Record<string, TreeNodeRecord> {
  const out: Record<string, TreeNodeRecord> = {};
  for (const key of Object.keys(nodes)) {
    out[key] = { ...nodes[key] };
  }
  return out;
}

function refreshHeightsAndBF(nodes: Record<string, TreeNodeRecord>, nodeId: string | null): number {
  if (!nodeId || !nodes[nodeId]) return 0;
  const node = nodes[nodeId];
  const lh = refreshHeightsAndBF(nodes, node.leftId);
  const rh = refreshHeightsAndBF(nodes, node.rightId);
  node.height = 1 + Math.max(lh, rh);
  node.balanceFactor = lh - rh;
  return node.height;
}

function getHeight(nodes: Record<string, TreeNodeRecord>, id: string | null): number {
  if (!id || !nodes[id]) return 0;
  return nodes[id].height ?? refreshHeightsAndBF(nodes, id);
}

function rotateRight(nodes: Record<string, TreeNodeRecord>, yId: string): string {
  const y = nodes[yId];
  const xId = y.leftId!;
  const x = nodes[xId];
  const t2 = x.rightId;
  x.rightId = yId;
  y.leftId = t2;
  refreshHeightsAndBF(nodes, xId);
  return xId;
}

function rotateLeft(nodes: Record<string, TreeNodeRecord>, xId: string): string {
  const x = nodes[xId];
  const yId = x.rightId!;
  const y = nodes[yId];
  const t2 = y.leftId;
  y.leftId = xId;
  x.rightId = t2;
  refreshHeightsAndBF(nodes, yId);
  return yId;
}

function insertAVLDirect(nodes: Record<string, TreeNodeRecord>, rootId: string | null, value: number): string {
  if (!rootId) {
    const id = nextTreeId();
    nodes[id] = { id, value, leftId: null, rightId: null, height: 1, balanceFactor: 0 };
    return id;
  }
  const node = nodes[rootId];
  if (value < node.value) node.leftId = insertAVLDirect(nodes, node.leftId, value);
  else if (value > node.value) node.rightId = insertAVLDirect(nodes, node.rightId, value);
  else return rootId;

  refreshHeightsAndBF(nodes, rootId);
  const bf = node.balanceFactor ?? 0;
  if (bf > 1 && node.leftId && value < nodes[node.leftId].value) return rotateRight(nodes, rootId);
  if (bf < -1 && node.rightId && value > nodes[node.rightId].value) return rotateLeft(nodes, rootId);
  if (bf > 1 && node.leftId && value > nodes[node.leftId].value) {
    node.leftId = rotateLeft(nodes, node.leftId);
    return rotateRight(nodes, rootId);
  }
  if (bf < -1 && node.rightId && value < nodes[node.rightId].value) {
    node.rightId = rotateRight(nodes, node.rightId);
    return rotateLeft(nodes, rootId);
  }
  return rootId;
}

export function createInitialTree(values: number[], mode: TreeMode): {
  nodes: Record<string, TreeNodeRecord>;
  rootId: string | null;
} {
  const nodes: Record<string, TreeNodeRecord> = {};
  let rootId: string | null = null;

  for (const val of values) {
    if (mode === 'avl') {
      rootId = insertAVLDirect(nodes, rootId, val);
    } else if (mode === 'bst') {
      rootId = insertBSTDirect(nodes, rootId, val);
    } else {
      rootId = insertBinaryTreeLevelOrderDirect(nodes, rootId, val);
    }
  }
  refreshHeightsAndBF(nodes, rootId);

  return { nodes, rootId };
}

function insertBSTDirect(
  nodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
  value: number,
): string {
  if (!rootId) {
    const id = nextTreeId();
    nodes[id] = { id, value, leftId: null, rightId: null };
    return id;
  }
  let currId: string | null = rootId;
  while (currId) {
    const curr: TreeNodeRecord = nodes[currId];
    if (value < curr.value) {
      if (!curr.leftId) {
        const id = nextTreeId();
        nodes[id] = { id, value, leftId: null, rightId: null };
        curr.leftId = id;
        break;
      }
      currId = curr.leftId;
    } else if (value > curr.value) {
      if (!curr.rightId) {
        const id = nextTreeId();
        nodes[id] = { id, value, leftId: null, rightId: null };
        curr.rightId = id;
        break;
      }
      currId = curr.rightId;
    } else {
      break; // ignore duplicate
    }
  }
  return rootId;
}

function insertBinaryTreeLevelOrderDirect(
  nodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
  value: number,
): string {
  const id = nextTreeId();
  nodes[id] = { id, value, leftId: null, rightId: null };
  if (!rootId) return id;

  const queue: string[] = [rootId];
  while (queue.length > 0) {
    const currId = queue.shift()!;
    const curr = nodes[currId];
    if (!curr.leftId) {
      curr.leftId = id;
      break;
    }
    queue.push(curr.leftId);
    if (!curr.rightId) {
      curr.rightId = id;
      break;
    }
    queue.push(curr.rightId);
  }
  return rootId;
}

export function layoutTreeNodes(
  nodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
): { positioned: PositionedTreeNode[]; edges: { from: PositionedTreeNode; to: PositionedTreeNode }[] } {
  if (!rootId || !nodes[rootId]) {
    return { positioned: [], edges: [] };
  }

  const positionedMap: Record<string, PositionedTreeNode> = {};
  let inorderCounter = 0;

  function assignCoords(nodeId: string | null, depth: number, parentId: string | null) {
    if (!nodeId || !nodes[nodeId]) return;
    const node = nodes[nodeId];
    assignCoords(node.leftId, depth + 1, nodeId);
    const xIndex = inorderCounter++;
    positionedMap[nodeId] = {
      ...node,
      x: xIndex * 1.55,
      y: -depth * 1.85,
      depth,
      parentId,
    };
    assignCoords(node.rightId, depth + 1, nodeId);
  }

  assignCoords(rootId, 0, null);

  const all = Object.values(positionedMap);
  const minX = Math.min(...all.map((n) => n.x));
  const maxX = Math.max(...all.map((n) => n.x));
  const minY = Math.min(...all.map((n) => n.y));
  const maxY = Math.max(...all.map((n) => n.y));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  for (const n of all) {
    n.x -= centerX;
    n.y -= centerY;
  }

  const edges: { from: PositionedTreeNode; to: PositionedTreeNode }[] = [];
  for (const n of all) {
    if (n.leftId && positionedMap[n.leftId]) {
      edges.push({ from: n, to: positionedMap[n.leftId] });
    }
    if (n.rightId && positionedMap[n.rightId]) {
      edges.push({ from: n, to: positionedMap[n.rightId] });
    }
  }

  return { positioned: all, edges };
}

function summarizeTree(nodes: Record<string, TreeNodeRecord>, rootId: string | null, mode: TreeMode): string {
  const count = Object.keys(nodes).length;
  const label = mode === 'avl' ? 'AVL Tree' : mode === 'bst' ? 'BST' : 'Binary Tree';
  if (!rootId || count === 0) return `Empty ${label}`;
  return `${label} with ${count} nodes (root=${nodes[rootId].value})`;
}

export function buildTreeInsertSteps(
  initialNodes: Record<string, TreeNodeRecord>,
  initialRootId: string | null,
  value: number,
  mode: TreeMode,
): AlgorithmStep<TreeStepState>[] {
  const nodes = cloneNodes(initialNodes);
  const steps: AlgorithmStep<TreeStepState>[] = [];
  let stepId = 0;

  if (!initialRootId || !nodes[initialRootId]) {
    const newId = nextTreeId();
    nodes[newId] = { id: newId, value, leftId: null, rightId: null };
    steps.push({
      id: stepId++,
      description: `Tree is empty. Create root node with value ${value}.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: newId,
        activeNodeId: newId,
        visitedIds: [newId],
        foundNodeId: null,
        insertedNodeId: newId,
        deletingNodeId: null,
        traversalOrder: [],
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarizeTree(nodes, newId, mode),
      tone: 'insert',
    });
    return steps;
  }

  if (mode === 'bst' || mode === 'avl') {
    let currId: string | null = initialRootId;
    const path: { id: string; dir: 'left' | 'right' }[] = [];
    const visited: string[] = [];

    while (currId) {
      const curr: TreeNodeRecord = nodes[currId];
      visited.push(currId);

      if (value === curr.value) {
        steps.push({
          id: stepId++,
          description: `Value ${value} already exists at node(${curr.value}). Duplicates skipped.`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId: initialRootId,
            activeNodeId: currId,
            visitedIds: [...visited],
            foundNodeId: currId,
            insertedNodeId: null,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 5,
          activeLinePython: 5,
          stateSummary: summarizeTree(nodes, initialRootId, mode),
          tone: 'found',
        });
        return steps;
      }

      const goLeft: boolean = value < curr.value;
      steps.push({
        id: stepId++,
        description: `Compare ${value} with ${curr.value}: ${value} ${goLeft ? '<' : '>'} ${curr.value}, move ${goLeft ? 'left' : 'right'}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId: initialRootId,
          activeNodeId: currId,
          visitedIds: [...visited],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: goLeft ? 3 : 4,
        activeLinePython: goLeft ? 3 : 4,
        stateSummary: summarizeTree(nodes, initialRootId, mode),
        tone: 'compare',
      });

      const nextChild: string | null = goLeft ? curr.leftId : curr.rightId;
      if (!nextChild) {
        const newId = nextTreeId();
        nodes[newId] = { id: newId, value, leftId: null, rightId: null, height: 1, balanceFactor: 0 };
        if (goLeft) curr.leftId = newId;
        else curr.rightId = newId;
        path.push({ id: currId, dir: goLeft ? 'left' : 'right' });

        let currentRootId: string = initialRootId;
        refreshHeightsAndBF(nodes, currentRootId);

        steps.push({
          id: stepId++,
          description: `Inserted ${value} as the ${goLeft ? 'left' : 'right'} child of ${curr.value}.`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId: currentRootId,
            activeNodeId: newId,
            visitedIds: [...visited, newId],
            foundNodeId: null,
            insertedNodeId: newId,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, currentRootId, mode),
          tone: 'insert',
        });

        if (mode === 'avl') {
          for (let pIdx = path.length - 1; pIdx >= 0; pIdx--) {
            const ancestorId = path[pIdx].id;
            refreshHeightsAndBF(nodes, currentRootId);
            const ancestor = nodes[ancestorId];
            const bf = ancestor.balanceFactor ?? 0;

            if (Math.abs(bf) > 1) {
              const parentRef = pIdx > 0 ? path[pIdx - 1] : null;
              const attachNewSubtree = (newSubRoot: string) => {
                if (!parentRef) currentRootId = newSubRoot;
                else if (parentRef.dir === 'left') nodes[parentRef.id].leftId = newSubRoot;
                else nodes[parentRef.id].rightId = newSubRoot;
                refreshHeightsAndBF(nodes, currentRootId);
              };

              if (bf > 1 && ancestor.leftId && value < nodes[ancestor.leftId].value) {
                steps.push({
                  id: stepId++,
                  description: `Imbalance at ${ancestor.value} (BF = +${bf}): Left-Left (LL) case — perform Right Rotation.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: ancestorId,
                    visitedIds: [ancestorId, ancestor.leftId],
                    foundNodeId: null,
                    insertedNodeId: newId,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `LL Right Rotate @ ${ancestor.value}`,
                  },
                  activeLineJava: 7,
                  activeLinePython: 7,
                  stateSummary: `LL Imbalance at ${ancestor.value}`,
                  tone: 'swap',
                  variables: { unbalancedNode: ancestor.value, bf, rotation: 'LL -> Right' },
                });
                const subRoot = rotateRight(nodes, ancestorId);
                attachNewSubtree(subRoot);
                steps.push({
                  id: stepId++,
                  description: `Completed Right Rotation: ${nodes[subRoot].value} is now subtree root (balanced).`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: subRoot,
                    visitedIds: [subRoot],
                    foundNodeId: subRoot,
                    insertedNodeId: null,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `Balanced (${nodes[subRoot].value})`,
                  },
                  activeLineJava: 7,
                  activeLinePython: 7,
                  stateSummary: summarizeTree(nodes, currentRootId, mode),
                  tone: 'found',
                });
              } else if (bf < -1 && ancestor.rightId && value > nodes[ancestor.rightId].value) {
                steps.push({
                  id: stepId++,
                  description: `Imbalance at ${ancestor.value} (BF = ${bf}): Right-Right (RR) case — perform Left Rotation.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: ancestorId,
                    visitedIds: [ancestorId, ancestor.rightId],
                    foundNodeId: null,
                    insertedNodeId: newId,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `RR Left Rotate @ ${ancestor.value}`,
                  },
                  activeLineJava: 8,
                  activeLinePython: 8,
                  stateSummary: `RR Imbalance at ${ancestor.value}`,
                  tone: 'swap',
                  variables: { unbalancedNode: ancestor.value, bf, rotation: 'RR -> Left' },
                });
                const subRoot = rotateLeft(nodes, ancestorId);
                attachNewSubtree(subRoot);
                steps.push({
                  id: stepId++,
                  description: `Completed Left Rotation: ${nodes[subRoot].value} is now subtree root (balanced).`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: subRoot,
                    visitedIds: [subRoot],
                    foundNodeId: subRoot,
                    insertedNodeId: null,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `Balanced (${nodes[subRoot].value})`,
                  },
                  activeLineJava: 8,
                  activeLinePython: 8,
                  stateSummary: summarizeTree(nodes, currentRootId, mode),
                  tone: 'found',
                });
              } else if (bf > 1 && ancestor.leftId) {
                steps.push({
                  id: stepId++,
                  description: `Imbalance at ${ancestor.value} (BF = +${bf}): Left-Right (LR) case — Left Rotate child, then Right Rotate ${ancestor.value}.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: ancestorId,
                    visitedIds: [ancestorId, ancestor.leftId],
                    foundNodeId: null,
                    insertedNodeId: newId,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `LR Double Rotation @ ${ancestor.value}`,
                  },
                  activeLineJava: 9,
                  activeLinePython: 9,
                  stateSummary: `LR Imbalance at ${ancestor.value}`,
                  tone: 'swap',
                  variables: { unbalancedNode: ancestor.value, bf, rotation: 'LR Double' },
                });
                ancestor.leftId = rotateLeft(nodes, ancestor.leftId);
                const subRoot = rotateRight(nodes, ancestorId);
                attachNewSubtree(subRoot);
                steps.push({
                  id: stepId++,
                  description: `Completed LR Double Rotation: ${nodes[subRoot].value} is now balanced subtree root.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: subRoot,
                    visitedIds: [subRoot],
                    foundNodeId: subRoot,
                    insertedNodeId: null,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `Balanced (${nodes[subRoot].value})`,
                  },
                  activeLineJava: 9,
                  activeLinePython: 9,
                  stateSummary: summarizeTree(nodes, currentRootId, mode),
                  tone: 'found',
                });
              } else if (bf < -1 && ancestor.rightId) {
                steps.push({
                  id: stepId++,
                  description: `Imbalance at ${ancestor.value} (BF = ${bf}): Right-Left (RL) case — Right Rotate child, then Left Rotate ${ancestor.value}.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: ancestorId,
                    visitedIds: [ancestorId, ancestor.rightId],
                    foundNodeId: null,
                    insertedNodeId: newId,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `RL Double Rotation @ ${ancestor.value}`,
                  },
                  activeLineJava: 10,
                  activeLinePython: 10,
                  stateSummary: `RL Imbalance at ${ancestor.value}`,
                  tone: 'swap',
                  variables: { unbalancedNode: ancestor.value, bf, rotation: 'RL Double' },
                });
                ancestor.rightId = rotateRight(nodes, ancestor.rightId);
                const subRoot = rotateLeft(nodes, ancestorId);
                attachNewSubtree(subRoot);
                steps.push({
                  id: stepId++,
                  description: `Completed RL Double Rotation: ${nodes[subRoot].value} is now balanced subtree root.`,
                  state: {
                    mode,
                    nodes: cloneNodes(nodes),
                    rootId: currentRootId,
                    activeNodeId: subRoot,
                    visitedIds: [subRoot],
                    foundNodeId: subRoot,
                    insertedNodeId: null,
                    deletingNodeId: null,
                    traversalOrder: [],
                    rotationLabel: `Balanced (${nodes[subRoot].value})`,
                  },
                  activeLineJava: 10,
                  activeLinePython: 10,
                  stateSummary: summarizeTree(nodes, currentRootId, mode),
                  tone: 'found',
                });
              }
              break;
            }
          }
        }
        return steps;
      }
      path.push({ id: currId, dir: goLeft ? 'left' : 'right' });
      currId = nextChild;
    }
  } else {
    // Binary Tree level-order insert
    const queue: string[] = [initialRootId];
    const visited: string[] = [];
    while (queue.length > 0) {
      const currId = queue.shift()!;
      const curr = nodes[currId];
      visited.push(currId);

      steps.push({
        id: stepId++,
        description: `Level-order check at node(${curr.value}) for an available child slot.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId: initialRootId,
          activeNodeId: currId,
          visitedIds: [...visited],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: summarizeTree(nodes, initialRootId, mode),
        tone: 'active',
      });

      if (!curr.leftId) {
        const newId = nextTreeId();
        nodes[newId] = { id: newId, value, leftId: null, rightId: null };
        curr.leftId = newId;
        steps.push({
          id: stepId++,
          description: `Inserted ${value} into empty left slot of ${curr.value}.`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId: initialRootId,
            activeNodeId: newId,
            visitedIds: [...visited, newId],
            foundNodeId: null,
            insertedNodeId: newId,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, initialRootId, mode),
          tone: 'insert',
        });
        return steps;
      }
      queue.push(curr.leftId);

      if (!curr.rightId) {
        const newId = nextTreeId();
        nodes[newId] = { id: newId, value, leftId: null, rightId: null };
        curr.rightId = newId;
        steps.push({
          id: stepId++,
          description: `Inserted ${value} into empty right slot of ${curr.value}.`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId: initialRootId,
            activeNodeId: newId,
            visitedIds: [...visited, newId],
            foundNodeId: null,
            insertedNodeId: newId,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, initialRootId, mode),
          tone: 'insert',
        });
        return steps;
      }
      queue.push(curr.rightId);
    }
  }

  return steps;
}

export function buildTreeSearchSteps(
  initialNodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
  target: number,
  mode: TreeMode,
): AlgorithmStep<TreeStepState>[] {
  const nodes = cloneNodes(initialNodes);
  const steps: AlgorithmStep<TreeStepState>[] = [];
  let stepId = 0;

  if (!rootId || !nodes[rootId]) {
    return [
      {
        id: 0,
        description: 'Tree is empty. Search returns null.',
        state: {
          mode,
          nodes,
          rootId: null,
          activeNodeId: null,
          visitedIds: [],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeTree(nodes, rootId, mode),
        tone: 'delete',
      },
    ];
  }

  const visited: string[] = [];

  if (mode === 'bst' || mode === 'avl') {
    let currId: string | null = rootId;
    while (currId && nodes[currId]) {
      const curr: TreeNodeRecord = nodes[currId];
      visited.push(currId);
      steps.push({
        id: stepId++,
        description: `Visit node(${curr.value}) and compare with target ${target}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: currId,
          visitedIds: [...visited],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeTree(nodes, rootId, mode),
        tone: 'compare',
      });

      if (curr.value === target) {
        steps.push({
          id: stepId++,
          description: `Found target ${target} at node(${curr.value})!`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId,
            activeNodeId: currId,
            visitedIds: [...visited],
            foundNodeId: currId,
            insertedNodeId: null,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, rootId, mode),
          tone: 'found',
        });
        return steps;
      }

      const goLeft: boolean = target < curr.value;
      steps.push({
        id: stepId++,
        description: `${target} ${goLeft ? '<' : '>'} ${curr.value}: branch ${goLeft ? 'left' : 'right'}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: currId,
          visitedIds: [...visited],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: goLeft ? 3 : 4,
        activeLinePython: goLeft ? 3 : 4,
        stateSummary: summarizeTree(nodes, rootId, mode),
        tone: 'active',
      });

      currId = goLeft ? curr.leftId : curr.rightId;
    }
  } else {
    // BFS search in general Binary Tree
    const queue: string[] = [rootId];
    while (queue.length > 0) {
      const currId = queue.shift()!;
      const curr = nodes[currId];
      visited.push(currId);
      steps.push({
        id: stepId++,
        description: `Inspect node(${curr.value}) against target ${target}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: currId,
          visitedIds: [...visited],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeTree(nodes, rootId, mode),
        tone: 'compare',
      });
      if (curr.value === target) {
        steps.push({
          id: stepId++,
          description: `Found target ${target}!`,
          state: {
            mode,
            nodes: cloneNodes(nodes),
            rootId,
            activeNodeId: currId,
            visitedIds: [...visited],
            foundNodeId: currId,
            insertedNodeId: null,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, rootId, mode),
          tone: 'found',
        });
        return steps;
      }
      if (curr.leftId) queue.push(curr.leftId);
      if (curr.rightId) queue.push(curr.rightId);
    }
  }

  steps.push({
    id: stepId++,
    description: `Target ${target} not found in tree.`,
    state: {
      mode,
      nodes: cloneNodes(nodes),
      rootId,
      activeNodeId: null,
      visitedIds: visited,
      foundNodeId: null,
      insertedNodeId: null,
      deletingNodeId: null,
      traversalOrder: [],
    },
    activeLineJava: 4,
    activeLinePython: 4,
    stateSummary: summarizeTree(nodes, rootId, mode),
    tone: 'delete',
  });

  return steps;
}

export function buildTreeDeleteSteps(
  initialNodes: Record<string, TreeNodeRecord>,
  initialRootId: string | null,
  target: number,
  mode: TreeMode,
): AlgorithmStep<TreeStepState>[] {
  const nodes = cloneNodes(initialNodes);
  const steps: AlgorithmStep<TreeStepState>[] = [];
  let stepId = 0;

  if (!initialRootId || !nodes[initialRootId]) {
    return [
      {
        id: 0,
        description: 'Tree is empty. Nothing to delete.',
        state: {
          mode,
          nodes,
          rootId: null,
          activeNodeId: null,
          visitedIds: [],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeTree(nodes, null, mode),
        tone: 'delete',
      },
    ];
  }

  if (mode === 'binary') {
    // General binary tree deletion: swap target with deepest rightmost node and remove deepest
    const queue: string[] = [initialRootId];
    let targetNodeId: string | null = null;
    let lastNodeId: string = initialRootId;
    let lastParentId: string | null = null;
    const parentMap: Record<string, string | null> = { [initialRootId]: null };
    const visited: string[] = [];

    while (queue.length > 0) {
      const currId = queue.shift()!;
      const curr = nodes[currId];
      visited.push(currId);
      lastNodeId = currId;
      lastParentId = parentMap[currId];
      if (curr.value === target) targetNodeId = currId;
      if (curr.leftId) {
        parentMap[curr.leftId] = currId;
        queue.push(curr.leftId);
      }
      if (curr.rightId) {
        parentMap[curr.rightId] = currId;
        queue.push(curr.rightId);
      }
    }

    if (!targetNodeId) {
      return [
        {
          id: 0,
          description: `Value ${target} not found in Binary Tree.`,
          state: {
            mode,
            nodes,
            rootId: initialRootId,
            activeNodeId: null,
            visitedIds: visited,
            foundNodeId: null,
            insertedNodeId: null,
            deletingNodeId: null,
            traversalOrder: [],
          },
          activeLineJava: 2,
          activeLinePython: 2,
          stateSummary: summarizeTree(nodes, initialRootId, mode),
          tone: 'delete',
        },
      ];
    }

    steps.push({
      id: stepId++,
      description: `Located target node(${target}) and deepest rightmost node(${nodes[lastNodeId].value}).`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: initialRootId,
        activeNodeId: lastNodeId,
        visitedIds: visited,
        foundNodeId: null,
        insertedNodeId: null,
        deletingNodeId: targetNodeId,
        traversalOrder: [],
      },
      activeLineJava: 8,
      activeLinePython: 8,
      stateSummary: summarizeTree(nodes, initialRootId, mode),
      tone: 'delete',
    });

    let newRootId: string | null = initialRootId;
    if (targetNodeId === initialRootId && lastNodeId === initialRootId) {
      delete nodes[initialRootId];
      newRootId = null;
    } else {
      nodes[targetNodeId].value = nodes[lastNodeId].value;
      if (lastParentId && nodes[lastParentId]) {
        if (nodes[lastParentId].rightId === lastNodeId) nodes[lastParentId].rightId = null;
        else if (nodes[lastParentId].leftId === lastNodeId) nodes[lastParentId].leftId = null;
      }
      delete nodes[lastNodeId];
    }

    steps.push({
      id: stepId++,
      description: `Replaced target with deepest node value and removed deepest slot.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: newRootId,
        activeNodeId: newRootId && nodes[targetNodeId] ? targetNodeId : null,
        visitedIds: [],
        foundNodeId: newRootId && nodes[targetNodeId] ? targetNodeId : null,
        insertedNodeId: null,
        deletingNodeId: null,
        traversalOrder: [],
      },
      activeLineJava: 12,
      activeLinePython: 11,
      stateSummary: summarizeTree(nodes, newRootId, mode),
      tone: 'found',
    });

    return steps;
  }

  // BST delete
  let currId: string | null = initialRootId;
  let parentId: string | null = null;
  const visited: string[] = [];

  while (currId && nodes[currId]) {
    const curr: TreeNodeRecord = nodes[currId];
    visited.push(currId);

    steps.push({
      id: stepId++,
      description: `Compare ${target} with node(${curr.value}).`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: initialRootId,
        activeNodeId: currId,
        visitedIds: [...visited],
        foundNodeId: null,
        insertedNodeId: null,
        deletingNodeId: curr.value === target ? currId : null,
        traversalOrder: [],
      },
      activeLineJava: target < curr.value ? 3 : target > curr.value ? 4 : 5,
      activeLinePython: target < curr.value ? 3 : target > curr.value ? 4 : 5,
      stateSummary: summarizeTree(nodes, initialRootId, mode),
      tone: curr.value === target ? 'delete' : 'compare',
    });

    if (curr.value === target) break;
    parentId = currId;
    currId = target < curr.value ? curr.leftId : curr.rightId;
  }

  if (!currId || !nodes[currId]) {
    steps.push({
      id: stepId++,
      description: `Node ${target} not found in BST.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: initialRootId,
        activeNodeId: null,
        visitedIds: visited,
        foundNodeId: null,
        insertedNodeId: null,
        deletingNodeId: null,
        traversalOrder: [],
      },
      activeLineJava: 2,
      activeLinePython: 2,
      stateSummary: summarizeTree(nodes, initialRootId, mode),
      tone: 'delete',
    });
    return steps;
  }

  const targetNode = nodes[currId];
  let newRootId: string | null = initialRootId;

  if (!targetNode.leftId || !targetNode.rightId) {
    const replacementId = targetNode.leftId ?? targetNode.rightId;
    if (!parentId) {
      newRootId = replacementId;
    } else if (nodes[parentId].leftId === currId) {
      nodes[parentId].leftId = replacementId;
    } else {
      nodes[parentId].rightId = replacementId;
    }
    delete nodes[currId];

    steps.push({
      id: stepId++,
      description: `Removed node(${target}) and linked its ${replacementId ? 'single child' : 'empty slot'} to parent.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: newRootId,
        activeNodeId: replacementId,
        visitedIds: [],
        foundNodeId: replacementId,
        insertedNodeId: null,
        deletingNodeId: null,
        traversalOrder: [],
      },
      activeLineJava: 7,
      activeLinePython: 7,
      stateSummary: summarizeTree(nodes, newRootId, mode),
      tone: 'found',
    });
  } else {
    // Two children: find inorder successor
    let succParentId = currId;
    let succId = targetNode.rightId;
    while (nodes[succId].leftId) {
      succParentId = succId;
      succId = nodes[succId].leftId!;
    }
    const succVal = nodes[succId].value;

    steps.push({
      id: stepId++,
      description: `Node(${target}) has two children. Found inorder successor ${succVal} in right subtree.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: initialRootId,
        activeNodeId: succId,
        visitedIds: [...visited, succId],
        foundNodeId: succId,
        insertedNodeId: null,
        deletingNodeId: currId,
        traversalOrder: [],
      },
      activeLineJava: 8,
      activeLinePython: 8,
      stateSummary: summarizeTree(nodes, initialRootId, mode),
      tone: 'swap',
    });

    targetNode.value = succVal;
    if (nodes[succParentId].leftId === succId) {
      nodes[succParentId].leftId = nodes[succId].rightId;
    } else {
      nodes[succParentId].rightId = nodes[succId].rightId;
    }
    delete nodes[succId];

    steps.push({
      id: stepId++,
      description: `Copied successor ${succVal} into deleted node and removed duplicate successor.`,
      state: {
        mode,
        nodes: cloneNodes(nodes),
        rootId: initialRootId,
        activeNodeId: currId,
        visitedIds: [],
        foundNodeId: currId,
        insertedNodeId: null,
        deletingNodeId: null,
        traversalOrder: [],
      },
      activeLineJava: 10,
      activeLinePython: 10,
      stateSummary: summarizeTree(nodes, initialRootId, mode),
      tone: 'found',
    });
  }

  if (mode === 'avl' && newRootId) {
    const rebalance = (nodeId: string | null): string | null => {
      if (!nodeId || !nodes[nodeId]) return nodeId;
      nodes[nodeId].leftId = rebalance(nodes[nodeId].leftId);
      nodes[nodeId].rightId = rebalance(nodes[nodeId].rightId);
      refreshHeightsAndBF(nodes, nodeId);
      const bf = nodes[nodeId].balanceFactor ?? 0;
      if (bf > 1 && nodes[nodeId].leftId) {
        const lbf = (getHeight(nodes, nodes[nodes[nodeId].leftId!].leftId) - getHeight(nodes, nodes[nodes[nodeId].leftId!].rightId));
        if (lbf < 0) nodes[nodeId].leftId = rotateLeft(nodes, nodes[nodeId].leftId!);
        return rotateRight(nodes, nodeId);
      }
      if (bf < -1 && nodes[nodeId].rightId) {
        const rbf = (getHeight(nodes, nodes[nodes[nodeId].rightId!].leftId) - getHeight(nodes, nodes[nodes[nodeId].rightId!].rightId));
        if (rbf > 0) nodes[nodeId].rightId = rotateRight(nodes, nodes[nodeId].rightId!);
        return rotateLeft(nodes, nodeId);
      }
      return nodeId;
    };
    const balancedRoot = rebalance(newRootId);
    if (balancedRoot !== newRootId) {
      newRootId = balancedRoot;
      steps.push({
        id: stepId++,
        description: `AVL Rebalanced tree after deletion to preserve |BF| <= 1.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId: newRootId,
          activeNodeId: newRootId,
          visitedIds: [],
          foundNodeId: newRootId,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
          rotationLabel: 'AVL Rebalanced',
        },
        activeLineJava: 11,
        activeLinePython: 11,
        stateSummary: summarizeTree(nodes, newRootId, mode),
        tone: 'swap',
      });
    }
  }

  return steps;
}

export function buildTreeTraversalSteps(
  initialNodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
  order: 'inorder' | 'preorder' | 'postorder',
  mode: TreeMode,
): AlgorithmStep<TreeStepState>[] {
  const nodes = cloneNodes(initialNodes);
  if (!rootId || !nodes[rootId]) {
    return [
      {
        id: 0,
        description: 'Tree is empty. Add nodes before running traversal.',
        state: {
          mode,
          nodes,
          rootId: null,
          activeNodeId: null,
          visitedIds: [],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [],
        },
        activeLineJava: 2,
        activeLinePython: 2,
        stateSummary: summarizeTree(nodes, null, mode),
        tone: 'delete',
      },
    ];
  }

  const steps: AlgorithmStep<TreeStepState>[] = [];
  const visitedIds: string[] = [];
  const traversalOrder: number[] = [];
  let stepId = 0;

  function traverse(nodeId: string | null) {
    if (!nodeId || !nodes[nodeId]) return;
    const node = nodes[nodeId];

    if (order === 'preorder') {
      visitedIds.push(nodeId);
      traversalOrder.push(node.value);
      steps.push({
        id: stepId++,
        description: `Preorder visit: record ${node.value} -> [${traversalOrder.join(', ')}].`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: nodeId,
          visitedIds: [...visitedIds],
          foundNodeId: nodeId,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [...traversalOrder],
        },
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: `Visited: [${traversalOrder.join(', ')}]`,
        tone: 'found',
      });
    }

    if (node.leftId) {
      steps.push({
        id: stepId++,
        description: `Descend into left child of ${node.value}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: nodeId,
          visitedIds: [...visitedIds],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [...traversalOrder],
        },
        activeLineJava: order === 'preorder' ? 4 : 3,
        activeLinePython: order === 'preorder' ? 4 : 3,
        stateSummary: `Visited: [${traversalOrder.join(', ')}]`,
        tone: 'active',
      });
      traverse(node.leftId);
    }

    if (order === 'inorder') {
      visitedIds.push(nodeId);
      traversalOrder.push(node.value);
      steps.push({
        id: stepId++,
        description: `Inorder visit: record ${node.value} -> [${traversalOrder.join(', ')}].`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: nodeId,
          visitedIds: [...visitedIds],
          foundNodeId: nodeId,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [...traversalOrder],
        },
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Visited: [${traversalOrder.join(', ')}]`,
        tone: 'found',
      });
    }

    if (node.rightId) {
      steps.push({
        id: stepId++,
        description: `Descend into right child of ${node.value}.`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: nodeId,
          visitedIds: [...visitedIds],
          foundNodeId: null,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [...traversalOrder],
        },
        activeLineJava: order === 'postorder' ? 4 : 5,
        activeLinePython: order === 'postorder' ? 4 : 5,
        stateSummary: `Visited: [${traversalOrder.join(', ')}]`,
        tone: 'active',
      });
      traverse(node.rightId);
    }

    if (order === 'postorder') {
      visitedIds.push(nodeId);
      traversalOrder.push(node.value);
      steps.push({
        id: stepId++,
        description: `Postorder visit: record ${node.value} -> [${traversalOrder.join(', ')}].`,
        state: {
          mode,
          nodes: cloneNodes(nodes),
          rootId,
          activeNodeId: nodeId,
          visitedIds: [...visitedIds],
          foundNodeId: nodeId,
          insertedNodeId: null,
          deletingNodeId: null,
          traversalOrder: [...traversalOrder],
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Visited: [${traversalOrder.join(', ')}]`,
        tone: 'found',
      });
    }
  }

  traverse(rootId);
  return steps;
}
