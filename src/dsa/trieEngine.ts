import type {
  AlgorithmStep,
  PositionedTrieNode,
  TrieNodeRecord,
  TrieStepState,
} from './types';

let trieUid = 1;

function cloneTrieNodes(nodes: Record<string, TrieNodeRecord>): Record<string, TrieNodeRecord> {
  const out: Record<string, TrieNodeRecord> = {};
  for (const [k, v] of Object.entries(nodes)) {
    out[k] = { ...v, childrenIds: [...v.childrenIds] };
  }
  return out;
}

export function createInitialTrie(words: string[]): {
  nodes: Record<string, TrieNodeRecord>;
  rootId: string;
} {
  const rootId = 'trie-root';
  const nodes: Record<string, TrieNodeRecord> = {
    [rootId]: {
      id: rootId,
      char: 'ROOT',
      parentId: null,
      childrenIds: [],
      isEndOfWord: false,
      wordSoFar: '',
    },
  };

  for (const rawWord of words) {
    const word = rawWord.trim().toLowerCase();
    if (!word) continue;
    let currId = rootId;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const curr = nodes[currId];
      let nextId = curr.childrenIds.find((cid) => nodes[cid]?.char === ch) ?? null;
      if (!nextId) {
        nextId = `tn-${trieUid++}`;
        nodes[nextId] = {
          id: nextId,
          char: ch,
          parentId: currId,
          childrenIds: [],
          isEndOfWord: false,
          wordSoFar: curr.wordSoFar + ch,
        };
        curr.childrenIds.push(nextId);
        curr.childrenIds.sort((a, b) => nodes[a].char.localeCompare(nodes[b].char));
      }
      currId = nextId;
    }
    nodes[currId].isEndOfWord = true;
  }

  return { nodes, rootId };
}

export function collectTrieWords(
  nodes: Record<string, TrieNodeRecord>,
  startId: string,
  limitCount = 12,
): string[] {
  const results: string[] = [];
  const dfs = (id: string) => {
    if (results.length >= limitCount) return;
    const node = nodes[id];
    if (!node) return;
    if (node.isEndOfWord) results.push(node.wordSoFar);
    for (const cid of node.childrenIds) {
      dfs(cid);
    }
  };
  dfs(startId);
  return results;
}

export function layoutTrieNodes(
  nodes: Record<string, TrieNodeRecord>,
  rootId: string,
): {
  positioned: PositionedTrieNode[];
  edges: { from: PositionedTrieNode; to: PositionedTrieNode }[];
} {
  const positionedMap: Record<string, PositionedTrieNode> = {};
  let leafCursor = 0;

  const measureSubtree = (id: string, depth: number): number => {
    const node = nodes[id];
    if (!node) return 0;
    if (node.childrenIds.length === 0) {
      const x = leafCursor * 1.65;
      leafCursor += 1;
      positionedMap[id] = { ...node, x, y: -depth * 1.45, depth };
      return x;
    }
    const childXs = node.childrenIds.map((cid) => measureSubtree(cid, depth + 1));
    const avgX = childXs.reduce((a, b) => a + b, 0) / childXs.length;
    positionedMap[id] = { ...node, x: avgX, y: -depth * 1.45, depth };
    return avgX;
  };

  if (nodes[rootId]) {
    measureSubtree(rootId, 0);
  }

  const all = Object.values(positionedMap);
  if (all.length > 0) {
    const minX = Math.min(...all.map((n) => n.x));
    const maxX = Math.max(...all.map((n) => n.x));
    const center = (minX + maxX) / 2;
    for (const n of all) {
      n.x -= center;
      n.y += 2.2;
    }
  }

  const edges: { from: PositionedTrieNode; to: PositionedTrieNode }[] = [];
  for (const n of all) {
    for (const cid of n.childrenIds) {
      const child = positionedMap[cid];
      if (child) edges.push({ from: n, to: child });
    }
  }

  return { positioned: all, edges };
}

export function makeTrieIdleStep(
  nodes: Record<string, TrieNodeRecord>,
  rootId: string,
): AlgorithmStep<TrieStepState> {
  const words = collectTrieWords(nodes, rootId, 20);
  return {
    id: 0,
    description: `Trie ready with ${words.length} stored words (${words.slice(0, 6).join(', ')}). Insert, Search, Prefix-Match, or Delete.`,
    state: {
      nodes,
      rootId,
      activeNodeId: null,
      highlightedPathIds: [],
      foundNodeIds: [],
      insertedNodeId: null,
      deletingNodeId: null,
      matchedWords: words,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `${Object.keys(nodes).length} nodes · ${words.length} words`,
    tone: 'idle',
    variables: { nodes: Object.keys(nodes).length, words: words.length },
  };
}

export function buildTrieInsertSteps(
  currentNodes: Record<string, TrieNodeRecord>,
  rootId: string,
  rawWord: string,
): AlgorithmStep<TrieStepState>[] {
  const word = rawWord.trim().toLowerCase();
  const nodes = cloneTrieNodes(currentNodes);
  const steps: AlgorithmStep<TrieStepState>[] = [];
  let sid = 0;
  let currId = rootId;
  const pathIds: string[] = [rootId];

  steps.push({
    id: sid++,
    description: `Start inserting "${word}" at ROOT.`,
    state: {
      nodes: cloneTrieNodes(nodes),
      rootId,
      activeNodeId: rootId,
      highlightedPathIds: [...pathIds],
      foundNodeIds: [],
      insertedNodeId: null,
      deletingNodeId: null,
      matchedWords: collectTrieWords(nodes, rootId),
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `Inserting "${word}"`,
    tone: 'active',
    variables: { word, index: 0, prefix: '""' },
  });

  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const curr = nodes[currId];
    const existingChildId = curr.childrenIds.find((cid) => nodes[cid]?.char === ch) ?? null;

    if (existingChildId) {
      currId = existingChildId;
      pathIds.push(currId);
      steps.push({
        id: sid++,
        description: `Character '${ch}' already exists under "${curr.wordSoFar || 'ROOT'}". Reuse node.`,
        state: {
          nodes: cloneTrieNodes(nodes),
          rootId,
          activeNodeId: currId,
          highlightedPathIds: [...pathIds],
          foundNodeIds: [],
          insertedNodeId: null,
          deletingNodeId: null,
          matchedWords: collectTrieWords(nodes, rootId),
        },
        activeLineJava: 4,
        activeLinePython: 4,
        stateSummary: `Reused '${ch}' (prefix "${nodes[currId].wordSoFar}")`,
        tone: 'compare',
        variables: { char: ch, prefix: nodes[currId].wordSoFar, created: 'false' },
      });
    } else {
      const newId = `tn-${trieUid++}`;
      nodes[newId] = {
        id: newId,
        char: ch,
        parentId: currId,
        childrenIds: [],
        isEndOfWord: false,
        wordSoFar: curr.wordSoFar + ch,
      };
      curr.childrenIds.push(newId);
      curr.childrenIds.sort((a, b) => nodes[a].char.localeCompare(nodes[b].char));
      currId = newId;
      pathIds.push(currId);

      steps.push({
        id: sid++,
        description: `Create new Trie node '${ch}' for prefix "${nodes[currId].wordSoFar}".`,
        state: {
          nodes: cloneTrieNodes(nodes),
          rootId,
          activeNodeId: currId,
          highlightedPathIds: [...pathIds],
          foundNodeIds: [],
          insertedNodeId: currId,
          deletingNodeId: null,
          matchedWords: collectTrieWords(nodes, rootId),
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Created node '${ch}'`,
        tone: 'insert',
        variables: { char: ch, prefix: nodes[currId].wordSoFar, created: 'true' },
      });
    }
  }

  nodes[currId].isEndOfWord = true;
  steps.push({
    id: sid++,
    description: `Mark node '${nodes[currId].char}' as end-of-word (isEnd = true) for "${word}".`,
    state: {
      nodes: cloneTrieNodes(nodes),
      rootId,
      activeNodeId: currId,
      highlightedPathIds: [...pathIds],
      foundNodeIds: [currId],
      insertedNodeId: currId,
      deletingNodeId: null,
      matchedWords: collectTrieWords(nodes, rootId),
    },
    activeLineJava: 7,
    activeLinePython: 7,
    stateSummary: `Inserted word "${word}"`,
    tone: 'found',
    variables: { word, isEndOfWord: 'true' },
  });

  return steps;
}

export function buildTrieSearchSteps(
  currentNodes: Record<string, TrieNodeRecord>,
  rootId: string,
  rawQuery: string,
  prefixOnly: boolean,
): AlgorithmStep<TrieStepState>[] {
  const query = rawQuery.trim().toLowerCase();
  const nodes = cloneTrieNodes(currentNodes);
  const steps: AlgorithmStep<TrieStepState>[] = [];
  let sid = 0;
  let currId = rootId;
  const pathIds: string[] = [rootId];

  steps.push({
    id: sid++,
    description: `${prefixOnly ? 'Prefix search (startsWith)' : 'Exact word search'} for "${query}" starting at ROOT.`,
    state: {
      nodes,
      rootId,
      activeNodeId: rootId,
      highlightedPathIds: [...pathIds],
      foundNodeIds: [],
      insertedNodeId: null,
      deletingNodeId: null,
      matchedWords: [],
    },
    activeLineJava: 2,
    activeLinePython: 2,
    stateSummary: `Searching "${query}"`,
    tone: 'active',
    variables: { query, mode: prefixOnly ? 'startsWith' : 'exactWord' },
  });

  for (let i = 0; i < query.length; i++) {
    const ch = query[i];
    const curr = nodes[currId];
    const nextId = curr.childrenIds.find((cid) => nodes[cid]?.char === ch) ?? null;
    if (!nextId) {
      steps.push({
        id: sid++,
        description: `Missing edge '${ch}' under "${curr.wordSoFar || 'ROOT'}". "${query}" does not exist.`,
        state: {
          nodes,
          rootId,
          activeNodeId: currId,
          highlightedPathIds: [...pathIds],
          foundNodeIds: [],
          insertedNodeId: null,
          deletingNodeId: null,
          matchedWords: [],
        },
        activeLineJava: 5,
        activeLinePython: 5,
        stateSummary: `Not found at '${ch}'`,
        tone: 'delete',
        variables: { missingChar: ch, result: 'false' },
      });
      return steps;
    }
    currId = nextId;
    pathIds.push(currId);
    steps.push({
      id: sid++,
      description: `Matched character '${ch}' (prefix "${nodes[currId].wordSoFar}").`,
      state: {
        nodes,
        rootId,
        activeNodeId: currId,
        highlightedPathIds: [...pathIds],
        foundNodeIds: [],
        insertedNodeId: null,
        deletingNodeId: null,
        matchedWords: [],
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `Matched "${nodes[currId].wordSoFar}"`,
      tone: 'compare',
      variables: { char: ch, prefix: nodes[currId].wordSoFar },
    });
  }

  if (prefixOnly) {
    const matches = collectTrieWords(nodes, currId, 12);
    steps.push({
      id: sid++,
      description: `Prefix "${query}" found! Reachable words: ${matches.join(', ') || '(none)'}.`,
      state: {
        nodes,
        rootId,
        activeNodeId: currId,
        highlightedPathIds: [...pathIds],
        foundNodeIds: [currId],
        insertedNodeId: null,
        deletingNodeId: null,
        matchedWords: matches,
      },
      activeLineJava: 7,
      activeLinePython: 7,
      stateSummary: `Prefix "${query}" · ${matches.length} suggestions`,
      tone: 'found',
      variables: { prefix: query, matches: matches.join(', ') },
    });
  } else {
    const isExact = nodes[currId].isEndOfWord;
    steps.push({
      id: sid++,
      description: isExact
        ? `Exact word "${query}" FOUND (isEndOfWord == true)!`
        : `Path "${query}" exists as a prefix only (isEndOfWord == false) — exact word NOT stored.`,
      state: {
        nodes,
        rootId,
        activeNodeId: currId,
        highlightedPathIds: [...pathIds],
        foundNodeIds: isExact ? [currId] : [],
        insertedNodeId: null,
        deletingNodeId: null,
        matchedWords: isExact ? [query] : [],
      },
      activeLineJava: 7,
      activeLinePython: 7,
      stateSummary: isExact ? `Found "${query}"` : `"${query}" is prefix only`,
      tone: isExact ? 'found' : 'delete',
      variables: { word: query, isEndOfWord: String(isExact) },
    });
  }

  return steps;
}

export function buildTrieDeleteSteps(
  currentNodes: Record<string, TrieNodeRecord>,
  rootId: string,
  rawWord: string,
): AlgorithmStep<TrieStepState>[] {
  const word = rawWord.trim().toLowerCase();
  const nodes = cloneTrieNodes(currentNodes);
  const steps: AlgorithmStep<TrieStepState>[] = [];
  let sid = 0;

  let currId = rootId;
  const pathIds: string[] = [rootId];
  for (let i = 0; i < word.length; i++) {
    const nextId = nodes[currId].childrenIds.find((cid) => nodes[cid]?.char === word[i]) ?? null;
    if (!nextId) {
      steps.push({
        id: sid++,
        description: `Word "${word}" not found in Trie (missing '${word[i]}').`,
        state: {
          nodes,
          rootId,
          activeNodeId: currId,
          highlightedPathIds: pathIds,
          foundNodeIds: [],
          insertedNodeId: null,
          deletingNodeId: null,
          matchedWords: collectTrieWords(nodes, rootId),
        },
        activeLineJava: 3,
        activeLinePython: 3,
        stateSummary: `"${word}" not in Trie`,
        tone: 'delete',
        variables: { word, deleted: 'false' },
      });
      return steps;
    }
    currId = nextId;
    pathIds.push(currId);
  }

  if (!nodes[currId].isEndOfWord) {
    steps.push({
      id: sid++,
      description: `"${word}" is only a prefix, not a complete word; nothing deleted.`,
      state: {
        nodes,
        rootId,
        activeNodeId: currId,
        highlightedPathIds: pathIds,
        foundNodeIds: [],
        insertedNodeId: null,
        deletingNodeId: null,
        matchedWords: collectTrieWords(nodes, rootId),
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `"${word}" is prefix only`,
      tone: 'delete',
      variables: { word, deleted: 'false' },
    });
    return steps;
  }

  nodes[currId].isEndOfWord = false;
  steps.push({
    id: sid++,
    description: `Unmark end-of-word flag on '${nodes[currId].char}' for "${word}".`,
    state: {
      nodes: cloneTrieNodes(nodes),
      rootId,
      activeNodeId: currId,
      highlightedPathIds: [...pathIds],
      foundNodeIds: [],
      insertedNodeId: null,
      deletingNodeId: currId,
      matchedWords: collectTrieWords(nodes, rootId),
    },
    activeLineJava: 5,
    activeLinePython: 5,
    stateSummary: `Unmarked "${word}"`,
    tone: 'swap',
    variables: { word, step: 'Unmark isEndOfWord' },
  });

  // Prune redundant leaves bottom-up
  for (let i = pathIds.length - 1; i >= 1; i--) {
    const id = pathIds[i];
    const node = nodes[id];
    if (!node || node.isEndOfWord || node.childrenIds.length > 0) {
      break;
    }
    const parentId = node.parentId;
    if (parentId && nodes[parentId]) {
      nodes[parentId].childrenIds = nodes[parentId].childrenIds.filter((c) => c !== id);
    }
    delete nodes[id];
    steps.push({
      id: sid++,
      description: `Pruned unused leaf node '${node.char}'.`,
      state: {
        nodes: cloneTrieNodes(nodes),
        rootId,
        activeNodeId: parentId,
        highlightedPathIds: pathIds.slice(0, i),
        foundNodeIds: [],
        insertedNodeId: null,
        deletingNodeId: null,
        matchedWords: collectTrieWords(nodes, rootId),
      },
      activeLineJava: 7,
      activeLinePython: 7,
      stateSummary: `Pruned '${node.char}'`,
      tone: 'delete',
      variables: { prunedChar: node.char },
    });
  }

  steps.push({
    id: sid++,
    description: `Deletion of "${word}" complete.`,
    state: {
      nodes: cloneTrieNodes(nodes),
      rootId,
      activeNodeId: null,
      highlightedPathIds: [],
      foundNodeIds: [],
      insertedNodeId: null,
      deletingNodeId: null,
      matchedWords: collectTrieWords(nodes, rootId),
    },
    activeLineJava: 8,
    activeLinePython: 8,
    stateSummary: `Deleted "${word}"`,
    tone: 'found',
    variables: { deleted: word },
  });

  return steps;
}
