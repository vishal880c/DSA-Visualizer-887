import type {
  AlgorithmStep,
  GraphAlgorithm,
  GraphEdgeData,
  GraphNodeData,
  GraphStepState,
} from './types';

export interface GraphPreset {
  id: string;
  name: string;
  directed: boolean;
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'weighted-network',
    name: 'Weighted Network (6 Nodes)',
    directed: false,
    nodes: [
      { id: 'A', label: 'A', x: -4.2, y: 1.6, z: 0.2 },
      { id: 'B', label: 'B', x: -1.4, y: 3.1, z: -0.9 },
      { id: 'C', label: 'C', x: -1.4, y: 0.1, z: 1.1 },
      { id: 'D', label: 'D', x: 1.6, y: 3.0, z: 0.9 },
      { id: 'E', label: 'E', x: 1.6, y: 0.2, z: -1.0 },
      { id: 'F', label: 'F', x: 4.3, y: 1.6, z: 0.1 },
    ],
    edges: [
      { id: 'e-AB', from: 'A', to: 'B', weight: 4 },
      { id: 'e-AC', from: 'A', to: 'C', weight: 2 },
      { id: 'e-BC', from: 'B', to: 'C', weight: 1 },
      { id: 'e-BD', from: 'B', to: 'D', weight: 5 },
      { id: 'e-CD', from: 'C', to: 'D', weight: 8 },
      { id: 'e-CE', from: 'C', to: 'E', weight: 10 },
      { id: 'e-DE', from: 'D', to: 'E', weight: 2 },
      { id: 'e-DF', from: 'D', to: 'F', weight: 6 },
      { id: 'e-EF', from: 'E', to: 'F', weight: 3 },
    ],
  },
  {
    id: 'city-mst',
    name: 'Campus Fiber Grid (MST)',
    directed: false,
    nodes: [
      { id: 'A', label: 'A', x: -4.0, y: 2.2, z: -0.8 },
      { id: 'B', label: 'B', x: -1.2, y: 3.4, z: 0.7 },
      { id: 'C', label: 'C', x: -1.6, y: 0.2, z: -0.6 },
      { id: 'D', label: 'D', x: 1.5, y: 2.6, z: -0.9 },
      { id: 'E', label: 'E', x: 1.8, y: 0.1, z: 1.0 },
      { id: 'F', label: 'F', x: 4.2, y: 1.8, z: 0.0 },
    ],
    edges: [
      { id: 'e-AB', from: 'A', to: 'B', weight: 3 },
      { id: 'e-AC', from: 'A', to: 'C', weight: 5 },
      { id: 'e-BC', from: 'B', to: 'C', weight: 4 },
      { id: 'e-BD', from: 'B', to: 'D', weight: 6 },
      { id: 'e-CE', from: 'C', to: 'E', weight: 7 },
      { id: 'e-DE', from: 'D', to: 'E', weight: 1 },
      { id: 'e-DF', from: 'D', to: 'F', weight: 8 },
      { id: 'e-EF', from: 'E', to: 'F', weight: 2 },
    ],
  },
  {
    id: 'dag-flow',
    name: 'Directed Pipeline (DAG)',
    directed: true,
    nodes: [
      { id: 'A', label: 'A', x: -4.2, y: 1.8, z: 0 },
      { id: 'B', label: 'B', x: -1.6, y: 3.2, z: -0.7 },
      { id: 'C', label: 'C', x: -1.6, y: 0.3, z: 0.7 },
      { id: 'D', label: 'D', x: 1.4, y: 2.8, z: 0.6 },
      { id: 'E', label: 'E', x: 1.4, y: 0.4, z: -0.6 },
      { id: 'F', label: 'F', x: 4.1, y: 1.7, z: 0 },
    ],
    edges: [
      { id: 'e-AB', from: 'A', to: 'B', weight: 2 },
      { id: 'e-AC', from: 'A', to: 'C', weight: 4 },
      { id: 'e-BC', from: 'B', to: 'C', weight: 1 },
      { id: 'e-BD', from: 'B', to: 'D', weight: 7 },
      { id: 'e-CE', from: 'C', to: 'E', weight: 3 },
      { id: 'e-ED', from: 'E', to: 'D', weight: 2 },
      { id: 'e-DF', from: 'D', to: 'F', weight: 1 },
      { id: 'e-EF', from: 'E', to: 'F', weight: 5 },
    ],
  },
];

function getNeighbors(
  nodeId: string,
  edges: GraphEdgeData[],
  directed: boolean,
): { neighbor: string; edge: GraphEdgeData }[] {
  const out: { neighbor: string; edge: GraphEdgeData }[] = [];
  for (const e of edges) {
    if (e.from === nodeId) {
      out.push({ neighbor: e.to, edge: e });
    } else if (!directed && e.to === nodeId) {
      out.push({ neighbor: e.from, edge: e });
    }
  }
  out.sort((a, b) => a.neighbor.localeCompare(b.neighbor));
  return out;
}

export function makeGraphIdleStep(
  nodes: GraphNodeData[],
  edges: GraphEdgeData[],
  directed: boolean,
  algorithm: GraphAlgorithm,
): AlgorithmStep<GraphStepState> {
  return {
    id: 0,
    description: `Graph ready (${nodes.length} vertices, ${edges.length} ${directed ? 'directed' : 'undirected'} edges). Select start/target and click Run.`,
    state: {
      nodes,
      edges,
      directed,
      algorithm,
      activeNodeId: null,
      visitedNodeIds: [],
      frontierIds: [],
      activeEdgeId: null,
      mstOrPathEdgeIds: [],
      rejectedEdgeIds: [],
      distances: {},
      order: [],
      totalWeight: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `${nodes.length} nodes · ${edges.length} edges`,
    tone: 'idle',
    variables: {
      vertices: nodes.length,
      edges: edges.length,
      mode: directed ? 'Directed' : 'Undirected',
    },
  };
}

export function buildGraphSteps(
  nodes: GraphNodeData[],
  edges: GraphEdgeData[],
  directed: boolean,
  algorithm: GraphAlgorithm,
  startId: string,
  targetId: string,
): AlgorithmStep<GraphStepState>[] {
  if (nodes.length === 0) {
    return [makeGraphIdleStep(nodes, edges, directed, algorithm)];
  }
  const safeStart = nodes.some((n) => n.id === startId) ? startId : nodes[0].id;
  const safeTarget = nodes.some((n) => n.id === targetId) ? targetId : nodes[nodes.length - 1].id;

  const steps: AlgorithmStep<GraphStepState>[] = [];
  let stepId = 0;

  const pushStep = (
    description: string,
    partial: Partial<GraphStepState>,
    lineJava: number,
    linePython: number,
    tone: AlgorithmStep<GraphStepState>['tone'],
    variables: Record<string, string | number>,
  ) => {
    const base: GraphStepState = {
      nodes,
      edges,
      directed,
      algorithm,
      activeNodeId: null,
      visitedNodeIds: [],
      frontierIds: [],
      activeEdgeId: null,
      mstOrPathEdgeIds: [],
      rejectedEdgeIds: [],
      distances: {},
      order: [],
      totalWeight: null,
      ...partial,
    };
    steps.push({
      id: stepId++,
      description,
      state: base,
      activeLineJava: lineJava,
      activeLinePython: linePython,
      stateSummary:
        base.order.length > 0
          ? `Order: [${base.order.join(' → ')}]`
          : base.totalWeight !== null
            ? `Total MST Weight = ${base.totalWeight}`
            : `Visited: ${base.visitedNodeIds.length}/${nodes.length}`,
      tone,
      variables,
    });
  };

  if (algorithm === 'bfs') {
    const visited = new Set<string>([safeStart]);
    const queue: string[] = [safeStart];
    const order: string[] = [];
    const treeEdges: string[] = [];

    pushStep(
      `Initialize BFS queue with start vertex ${safeStart} and mark ${safeStart} visited.`,
      { activeNodeId: safeStart, visitedNodeIds: [safeStart], frontierIds: [...queue] },
      2,
      2,
      'active',
      { queue: `[${queue.join(', ')}]`, visited: `{${safeStart}}`, order: '[]' },
    );

    while (queue.length > 0) {
      const curr = queue.shift()!;
      order.push(curr);
      pushStep(
        `Dequeue vertex ${curr} and process it.`,
        {
          activeNodeId: curr,
          visitedNodeIds: Array.from(visited),
          frontierIds: [...queue],
          mstOrPathEdgeIds: [...treeEdges],
          order: [...order],
        },
        4,
        5,
        'active',
        { curr, queue: `[${queue.join(', ')}]`, order: `[${order.join(', ')}]` },
      );

      for (const { neighbor, edge } of getNeighbors(curr, edges, directed)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
          treeEdges.push(edge.id);
          pushStep(
            `Discover unvisited neighbor ${neighbor} via edge (${curr}→${neighbor}); enqueue ${neighbor}.`,
            {
              activeNodeId: neighbor,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(visited),
              frontierIds: [...queue],
              mstOrPathEdgeIds: [...treeEdges],
              order: [...order],
            },
            7,
            8,
            'insert',
            { curr, neighbor, queue: `[${queue.join(', ')}]`, visitedCount: visited.size },
          );
        } else {
          pushStep(
            `Neighbor ${neighbor} via (${curr}→${neighbor}) is already visited; skip.`,
            {
              activeNodeId: curr,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(visited),
              frontierIds: [...queue],
              mstOrPathEdgeIds: [...treeEdges],
              order: [...order],
            },
            6,
            7,
            'compare',
            { curr, neighbor, status: 'Already visited' },
          );
        }
      }
    }

    pushStep(
      `BFS complete! Traversal order from ${safeStart}: ${order.join(' → ')}.`,
      {
        visitedNodeIds: Array.from(visited),
        mstOrPathEdgeIds: [...treeEdges],
        order: [...order],
      },
      10,
      9,
      'found',
      { order: `[${order.join(', ')}]`, reachableNodes: order.length },
    );
    return steps;
  }

  if (algorithm === 'dfs') {
    const visited = new Set<string>();
    const order: string[] = [];
    const stackTrace: string[] = [];
    const treeEdges: string[] = [];

    function dfs(u: string) {
      visited.add(u);
      order.push(u);
      stackTrace.push(u);

      pushStep(
        `Visit vertex ${u} and push onto recursion call stack.`,
        {
          activeNodeId: u,
          visitedNodeIds: Array.from(visited),
          frontierIds: [...stackTrace],
          mstOrPathEdgeIds: [...treeEdges],
          order: [...order],
        },
        3,
        3,
        'active',
        { curr: u, callStack: `[${stackTrace.join(' → ')}]`, order: `[${order.join(', ')}]` },
      );

      for (const { neighbor, edge } of getNeighbors(u, edges, directed)) {
        if (!visited.has(neighbor)) {
          treeEdges.push(edge.id);
          pushStep(
            `Explore unvisited edge (${u}→${neighbor}) deeper into ${neighbor}.`,
            {
              activeNodeId: neighbor,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(visited),
              frontierIds: [...stackTrace],
              mstOrPathEdgeIds: [...treeEdges],
              order: [...order],
            },
            5,
            5,
            'insert',
            { from: u, to: neighbor, depth: stackTrace.length },
          );
          dfs(neighbor);
        } else {
          pushStep(
            `Edge (${u}→${neighbor}) leads to already visited vertex ${neighbor}; skip.`,
            {
              activeNodeId: u,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(visited),
              frontierIds: [...stackTrace],
              mstOrPathEdgeIds: [...treeEdges],
              order: [...order],
            },
            4,
            4,
            'compare',
            { from: u, neighbor, status: 'Visited' },
          );
        }
      }

      stackTrace.pop();
      pushStep(
        `Backtrack from vertex ${u}.`,
        {
          activeNodeId: stackTrace[stackTrace.length - 1] ?? null,
          visitedNodeIds: Array.from(visited),
          frontierIds: [...stackTrace],
          mstOrPathEdgeIds: [...treeEdges],
          order: [...order],
        },
        7,
        6,
        'swap',
        { popped: u, callStack: `[${stackTrace.join(' → ')}]` },
      );
    }

    dfs(safeStart);
    pushStep(
      `DFS complete! Traversal order from ${safeStart}: ${order.join(' → ')}.`,
      {
        visitedNodeIds: Array.from(visited),
        mstOrPathEdgeIds: [...treeEdges],
        order: [...order],
      },
      8,
      7,
      'found',
      { order: `[${order.join(', ')}]`, visitedCount: visited.size },
    );
    return steps;
  }

  if (algorithm === 'dijkstra') {
    const dist: Record<string, number> = {};
    const prevNode: Record<string, string | null> = {};
    const prevEdge: Record<string, string | null> = {};
    const settled = new Set<string>();

    for (const n of nodes) {
      dist[n.id] = n.id === safeStart ? 0 : Infinity;
      prevNode[n.id] = null;
      prevEdge[n.id] = null;
    }

    const fmtDist = () => {
      const out: Record<string, number | string> = {};
      for (const n of nodes) {
        out[n.id] = Number.isFinite(dist[n.id]) ? dist[n.id] : '∞';
      }
      return out;
    };

    pushStep(
      `Initialize distances: dist[${safeStart}] = 0, all other vertices = ∞.`,
      {
        activeNodeId: safeStart,
        distances: fmtDist(),
        frontierIds: [safeStart],
      },
      2,
      2,
      'active',
      { source: safeStart, target: safeTarget, distSummary: `${safeStart}:0` },
    );

    while (settled.size < nodes.length) {
      let u: string | null = null;
      let best = Infinity;
      for (const n of nodes) {
        if (!settled.has(n.id) && dist[n.id] < best) {
          best = dist[n.id];
          u = n.id;
        }
      }
      if (!u || !Number.isFinite(best)) break;

      settled.add(u);
      pushStep(
        `Extract minimum-distance vertex ${u} (dist = ${dist[u]}) from priority queue.`,
        {
          activeNodeId: u,
          visitedNodeIds: Array.from(settled),
          distances: fmtDist(),
        },
        5,
        5,
        'active',
        { u, 'dist[u]': dist[u], settled: settled.size },
      );

      for (const { neighbor, edge } of getNeighbors(u, edges, directed)) {
        if (settled.has(neighbor)) continue;
        const candidate = dist[u] + edge.weight;
        const currStr = Number.isFinite(dist[neighbor]) ? dist[neighbor] : '∞';
        if (candidate < dist[neighbor]) {
          dist[neighbor] = candidate;
          prevNode[neighbor] = u;
          prevEdge[neighbor] = edge.id;
          pushStep(
            `Relax edge (${u}→${neighbor}, w=${edge.weight}): ${candidate} < ${currStr}. Update dist[${neighbor}] = ${candidate}.`,
            {
              activeNodeId: neighbor,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(settled),
              distances: fmtDist(),
            },
            8,
            8,
            'insert',
            { u, v: neighbor, weight: edge.weight, newDist: candidate },
          );
        } else {
          pushStep(
            `Check edge (${u}→${neighbor}, w=${edge.weight}): ${candidate} ≥ ${currStr}, no relaxation needed.`,
            {
              activeNodeId: u,
              activeEdgeId: edge.id,
              visitedNodeIds: Array.from(settled),
              distances: fmtDist(),
            },
            7,
            7,
            'compare',
            { u, v: neighbor, candidate, currentDist: currStr },
          );
        }
      }
    }

    // Reconstruct shortest path to target
    const pathEdges: string[] = [];
    const pathNodes: string[] = [];
    if (Number.isFinite(dist[safeTarget])) {
      let cur: string | null = safeTarget;
      while (cur) {
        pathNodes.unshift(cur);
        const pe: string | null = prevEdge[cur];
        if (pe) pathEdges.push(pe);
        cur = prevNode[cur];
      }
    }

    pushStep(
      Number.isFinite(dist[safeTarget])
        ? `Dijkstra complete! Shortest path ${safeStart} → ${safeTarget}: [${pathNodes.join(' → ')}] with cost ${dist[safeTarget]}.`
        : `Dijkstra complete! Vertex ${safeTarget} is unreachable from ${safeStart}.`,
      {
        visitedNodeIds: Array.from(settled),
        mstOrPathEdgeIds: pathEdges,
        order: pathNodes,
        distances: fmtDist(),
        totalWeight: Number.isFinite(dist[safeTarget]) ? dist[safeTarget] : null,
      },
      10,
      10,
      'found',
      {
        shortestPath: pathNodes.length > 0 ? pathNodes.join('→') : 'Unreachable',
        totalCost: Number.isFinite(dist[safeTarget]) ? dist[safeTarget] : '∞',
      },
    );
    return steps;
  }

  if (algorithm === 'prim') {
    const inMst = new Set<string>([safeStart]);
    const mstEdges: string[] = [];
    let totalWeight = 0;

    pushStep(
      `Start Prim's MST at vertex ${safeStart}.`,
      { activeNodeId: safeStart, visitedNodeIds: [safeStart], totalWeight: 0 },
      2,
      2,
      'active',
      { start: safeStart, mstNodes: 1, totalWeight: 0 },
    );

    while (inMst.size < nodes.length) {
      let bestEdge: GraphEdgeData | null = null;
      let nextNode: string | null = null;
      for (const e of edges) {
        const fromIn = inMst.has(e.from);
        const toIn = inMst.has(e.to);
        if (fromIn && !toIn) {
          if (!bestEdge || e.weight < bestEdge.weight) {
            bestEdge = e;
            nextNode = e.to;
          }
        } else if (!directed && toIn && !fromIn) {
          if (!bestEdge || e.weight < bestEdge.weight) {
            bestEdge = e;
            nextNode = e.from;
          }
        }
      }
      if (!bestEdge || !nextNode) break;

      pushStep(
        `Inspect minimum cut edge (${bestEdge.from}–${bestEdge.to}) with weight ${bestEdge.weight}.`,
        {
          activeNodeId: nextNode,
          activeEdgeId: bestEdge.id,
          visitedNodeIds: Array.from(inMst),
          mstOrPathEdgeIds: [...mstEdges],
          totalWeight,
        },
        5,
        5,
        'compare',
        { candidateEdge: `${bestEdge.from}-${bestEdge.to}`, weight: bestEdge.weight },
      );

      inMst.add(nextNode);
      mstEdges.push(bestEdge.id);
      totalWeight += bestEdge.weight;

      pushStep(
        `Add vertex ${nextNode} and edge (${bestEdge.from}–${bestEdge.to}, w=${bestEdge.weight}) to MST. Total = ${totalWeight}.`,
        {
          activeNodeId: nextNode,
          activeEdgeId: bestEdge.id,
          visitedNodeIds: Array.from(inMst),
          mstOrPathEdgeIds: [...mstEdges],
          totalWeight,
        },
        7,
        7,
        'insert',
        { addedVertex: nextNode, mstEdges: mstEdges.length, totalWeight },
      );
    }

    pushStep(
      `Prim's MST complete! Connected ${inMst.size} vertices with total weight ${totalWeight}.`,
      {
        visitedNodeIds: Array.from(inMst),
        mstOrPathEdgeIds: [...mstEdges],
        totalWeight,
      },
      9,
      9,
      'found',
      { mstEdges: mstEdges.length, totalWeight },
    );
    return steps;
  }

  if (algorithm === 'bellman-ford') {
    const dist: Record<string, number> = {};
    const prevNode: Record<string, string | null> = {};
    const prevEdge: Record<string, string | null> = {};
    for (const n of nodes) {
      dist[n.id] = n.id === safeStart ? 0 : Infinity;
      prevNode[n.id] = null;
      prevEdge[n.id] = null;
    }

    const relaxedEdges: { u: string; v: string; w: number; id: string }[] = [];
    for (const e of edges) {
      relaxedEdges.push({ u: e.from, v: e.to, w: e.weight, id: e.id });
      if (!directed) relaxedEdges.push({ u: e.to, v: e.from, w: e.weight, id: e.id });
    }

    const fmtDist = () => {
      const out: Record<string, number | string> = {};
      for (const n of nodes) out[n.id] = Number.isFinite(dist[n.id]) ? dist[n.id] : '∞';
      return out;
    };

    pushStep(
      `Initialize Bellman-Ford distances from ${safeStart}: dist[${safeStart}] = 0, others = ∞.`,
      { activeNodeId: safeStart, distances: fmtDist() },
      2,
      2,
      'active',
      { source: safeStart, passes: nodes.length - 1 },
    );

    for (let pass = 1; pass <= nodes.length - 1; pass++) {
      let updatedAny = false;
      for (const re of relaxedEdges) {
        if (!Number.isFinite(dist[re.u])) continue;
        const cand = dist[re.u] + re.w;
        if (cand < dist[re.v]) {
          dist[re.v] = cand;
          prevNode[re.v] = re.u;
          prevEdge[re.v] = re.id;
          updatedAny = true;
          pushStep(
            `Pass ${pass}: Relax (${re.u}→${re.v}, w=${re.w}) ⇒ dist[${re.v}] = ${cand}.`,
            {
              activeNodeId: re.v,
              activeEdgeId: re.id,
              visitedNodeIds: nodes.filter((n) => Number.isFinite(dist[n.id])).map((n) => n.id),
              distances: fmtDist(),
            },
            6,
            5,
            'insert',
            { pass, edge: `${re.u}→${re.v}`, newDist: cand },
          );
        }
      }
      if (!updatedAny) {
        pushStep(
          `Pass ${pass}: No edges relaxed — shortest distances converged early!`,
          {
            visitedNodeIds: nodes.filter((n) => Number.isFinite(dist[n.id])).map((n) => n.id),
            distances: fmtDist(),
          },
          4,
          4,
          'compare',
          { pass, status: 'Converged' },
        );
        break;
      }
    }

    let negativeCycle = false;
    for (const re of relaxedEdges) {
      if (Number.isFinite(dist[re.u]) && dist[re.u] + re.w < dist[re.v]) {
        negativeCycle = true;
        break;
      }
    }

    const pathEdges: string[] = [];
    const pathNodes: string[] = [];
    if (!negativeCycle && Number.isFinite(dist[safeTarget])) {
      let cur: string | null = safeTarget;
      while (cur) {
        pathNodes.unshift(cur);
        const pe: string | null = prevEdge[cur];
        if (pe) pathEdges.push(pe);
        cur = prevNode[cur];
      }
    }

    pushStep(
      negativeCycle
        ? 'Negative-weight cycle detected! Shortest paths undefined.'
        : Number.isFinite(dist[safeTarget])
          ? `Bellman-Ford complete! Shortest path ${safeStart} → ${safeTarget}: [${pathNodes.join(' → ')}] (cost ${dist[safeTarget]}).`
          : `Bellman-Ford complete! Vertex ${safeTarget} is unreachable.`,
      {
        visitedNodeIds: nodes.filter((n) => Number.isFinite(dist[n.id])).map((n) => n.id),
        mstOrPathEdgeIds: pathEdges,
        order: pathNodes,
        distances: fmtDist(),
        negativeCycle,
        totalWeight: Number.isFinite(dist[safeTarget]) ? dist[safeTarget] : null,
      },
      9,
      8,
      negativeCycle ? 'delete' : 'found',
      { path: pathNodes.join('→') || 'N/A', cost: Number.isFinite(dist[safeTarget]) ? dist[safeTarget] : '∞' },
    );
    return steps;
  }

  if (algorithm === 'floyd-warshall') {
    const V = nodes.length;
    const idxMap: Record<string, number> = {};
    nodes.forEach((n, i) => {
      idxMap[n.id] = i;
    });
    const mat: (number | string)[][] = Array.from({ length: V }, (_, i) =>
      Array.from({ length: V }, (_, j) => (i === j ? 0 : '∞')),
    );
    const numMat: number[][] = Array.from({ length: V }, (_, i) =>
      Array.from({ length: V }, (_, j) => (i === j ? 0 : Infinity)),
    );
    for (const e of edges) {
      const u = idxMap[e.from];
      const v = idxMap[e.to];
      numMat[u][v] = Math.min(numMat[u][v], e.weight);
      mat[u][v] = numMat[u][v];
      if (!directed) {
        numMat[v][u] = Math.min(numMat[v][u], e.weight);
        mat[v][u] = numMat[v][u];
      }
    }

    const cloneMat = () => mat.map((r) => [...r]);

    pushStep(
      `Initialize ${V}×${V} All-Pairs distance matrix from direct edges.`,
      { matrix: cloneMat(), activeNodeId: nodes[0]?.id ?? null },
      2,
      2,
      'active',
      { vertices: V, phase: 'Init' },
    );

    for (let k = 0; k < V; k++) {
      const kLabel = nodes[k].id;
      let improved = 0;
      for (let i = 0; i < V; i++) {
        for (let j = 0; j < V; j++) {
          if (Number.isFinite(numMat[i][k]) && Number.isFinite(numMat[k][j])) {
            const viaK = numMat[i][k] + numMat[k][j];
            if (viaK < numMat[i][j]) {
              numMat[i][j] = viaK;
              mat[i][j] = viaK;
              improved += 1;
            }
          }
        }
      }
      pushStep(
        `Intermediate vertex k = ${kLabel}: relaxed ${improved} pair(s) via ${kLabel}.`,
        {
          activeNodeId: kLabel,
          visitedNodeIds: nodes.slice(0, k + 1).map((n) => n.id),
          matrix: cloneMat(),
        },
        6,
        5,
        improved > 0 ? 'insert' : 'compare',
        { k: kLabel, relaxedPairs: improved },
      );
    }

    pushStep(
      `Floyd-Warshall complete! All-pairs shortest path matrix computed for ${V} vertices.`,
      {
        visitedNodeIds: nodes.map((n) => n.id),
        matrix: cloneMat(),
      },
      9,
      6,
      'found',
      { matrixSize: `${V}x${V}`, status: 'Complete' },
    );
    return steps;
  }

  // Kruskal's MST with Disjoint Set Union (Union-Find)
  const sortedEdges = [...edges].sort((a, b) => a.weight - b.weight);
  const parent: Record<string, string> = {};
  const rank: Record<string, number> = {};
  for (const n of nodes) {
    parent[n.id] = n.id;
    rank[n.id] = 0;
  }
  const find = (x: string): string => {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const union = (a: string, b: string): boolean => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false;
    if (rank[ra] < rank[rb]) parent[ra] = rb;
    else if (rank[ra] > rank[rb]) parent[rb] = ra;
    else {
      parent[rb] = ra;
      rank[ra]++;
    }
    return true;
  };

  const mstEdges: string[] = [];
  const rejectedEdges: string[] = [];
  const touchedNodes = new Set<string>();
  let totalWeight = 0;

  pushStep(
    `Sort all ${sortedEdges.length} edges ascending by weight and initialize Disjoint Set Union (Union-Find).`,
    { totalWeight: 0 },
    2,
    2,
    'active',
    { sortedEdges: sortedEdges.map((e) => `${e.from}-${e.to}:${e.weight}`).slice(0, 4).join(', '), totalWeight: 0 },
  );

  for (const e of sortedEdges) {
    const ra = find(e.from);
    const rb = find(e.to);

    pushStep(
      `Check edge (${e.from}–${e.to}, w=${e.weight}): find(${e.from})=${ra}, find(${e.to})=${rb}.`,
      {
        activeEdgeId: e.id,
        activeNodeId: e.from,
        visitedNodeIds: Array.from(touchedNodes),
        mstOrPathEdgeIds: [...mstEdges],
        rejectedEdgeIds: [...rejectedEdges],
        totalWeight,
      },
      5,
      5,
      'compare',
      { edge: `${e.from}-${e.to}`, weight: e.weight, rootA: ra, rootB: rb },
    );

    if (union(e.from, e.to)) {
      mstEdges.push(e.id);
      touchedNodes.add(e.from);
      touchedNodes.add(e.to);
      totalWeight += e.weight;
      pushStep(
        `Different components! Union(${e.from}, ${e.to}) and accept edge (w=${e.weight}). MST weight = ${totalWeight}.`,
        {
          activeEdgeId: e.id,
          visitedNodeIds: Array.from(touchedNodes),
          mstOrPathEdgeIds: [...mstEdges],
          rejectedEdgeIds: [...rejectedEdges],
          totalWeight,
        },
        7,
        7,
        'insert',
        { accepted: `${e.from}-${e.to}`, mstEdges: mstEdges.length, totalWeight },
      );
      if (mstEdges.length === nodes.length - 1) break;
    } else {
      rejectedEdges.push(e.id);
      pushStep(
        `Same component (${ra} == ${rb}) — accepting (${e.from}–${e.to}) would form a cycle. Skip.`,
        {
          activeEdgeId: e.id,
          visitedNodeIds: Array.from(touchedNodes),
          mstOrPathEdgeIds: [...mstEdges],
          rejectedEdgeIds: [...rejectedEdges],
          totalWeight,
        },
        6,
        6,
        'delete',
        { skipped: `${e.from}-${e.to}`, reason: 'Cycle detected' },
      );
    }
  }

  pushStep(
    `Kruskal's MST complete! Selected ${mstEdges.length} edges with total weight ${totalWeight}.`,
    {
      visitedNodeIds: Array.from(touchedNodes),
      mstOrPathEdgeIds: [...mstEdges],
      rejectedEdgeIds: [...rejectedEdges],
      totalWeight,
    },
    9,
    9,
    'found',
    { mstEdges: mstEdges.length, totalWeight },
  );

  return steps;
}
