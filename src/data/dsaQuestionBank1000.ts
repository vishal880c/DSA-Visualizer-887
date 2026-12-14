import type { DSAModuleId } from '../dsa/types';
import {
  DSA_BANK_PART_1,
  type DsaBankCategory,
  type DsaBankLevel,
} from './dsaBankPart1';
import { DSA_BANK_PART_2 } from './dsaBankPart2';

export type { DsaBankCategory, DsaBankLevel };

export interface DsaQuestionEntry {
  id: string;
  number: number;
  title: string;
  category: DsaBankCategory;
  level: DsaBankLevel;
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  approach: string;
  visualizerModuleId: DSAModuleId;
  isCoreTopic: boolean;
}

export const CATEGORY_TO_MODULE: Record<DsaBankCategory, DSAModuleId> = {
  'Arrays': 'arrays',
  'Strings': 'strings',
  'Two Pointers & Sliding Window': 'arrays',
  'Searching': 'searching',
  'Sorting': 'sorting',
  'Linked Lists': 'linked-list',
  'Stacks & Queues': 'stack',
  'Hashing & Tries': 'hashing',
  'Trees & BST': 'trees',
  'Graphs': 'graphs',
  'Dynamic Programming': 'dp',
  'Greedy & Intervals': 'greedy',
  'Heap & Priority Queue': 'heap',
  'Recursion & Backtracking': 'recursion',
  'Bit Manipulation & Math': 'fenwick-tree',
  'Segment Tree, BIT & DSU': 'segment-tree',
};

export const DSA_BANK_CATEGORIES: DsaBankCategory[] = [
  'Arrays',
  'Strings',
  'Two Pointers & Sliding Window',
  'Searching',
  'Sorting',
  'Linked Lists',
  'Stacks & Queues',
  'Hashing & Tries',
  'Trees & BST',
  'Graphs',
  'Dynamic Programming',
  'Greedy & Intervals',
  'Heap & Priority Queue',
  'Recursion & Backtracking',
  'Bit Manipulation & Math',
  'Segment Tree, BIT & DSU',
];

const CORE_TITLE_KEYWORDS = [
  'Bubble Sort',
  'Selection Sort',
  'Insertion Sort',
  'Merge Sort',
  'Quick Sort',
  'Heap Sort',
  'Counting Sort',
  'Radix Sort',
  'Binary Search',
  'Linear Search',
  "Kadane's Algorithm",
  'Dutch National Flag',
  'Trapping Rain Water',
  'Dijkstra',
  'Bellman-Ford',
  'Floyd-Warshall',
  "Prim's",
  "Kruskal's",
  'KMP Algorithm',
  'Rabin-Karp',
  'LRU Cache',
  'AVL Tree',
  'Morris Inorder',
  'Longest Common Subsequence',
  '0/1 Knapsack',
  'N-Queens',
  'Huffman Coding',
  'Disjoint Set Union',
  'Fenwick Tree',
  'Segment Tree Build',
];

function buildDeduplicatedBank(): DsaQuestionEntry[] {
  const combined = [...DSA_BANK_PART_1, ...DSA_BANK_PART_2];
  const seen = new Set<string>();
  const result: DsaQuestionEntry[] = [];

  for (const [title, category, level, timeComplexity, spaceComplexity, summary, approach] of combined) {
    const normalized = title.trim().toLowerCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);

    const num = result.length + 1;
    const isCoreTopic = CORE_TITLE_KEYWORDS.some((kw) => title.includes(kw));

    result.push({
      id: `dsa-q-${String(num).padStart(4, '0')}`,
      number: num,
      title,
      category,
      level,
      timeComplexity,
      spaceComplexity,
      summary,
      approach,
      visualizerModuleId: CATEGORY_TO_MODULE[category],
      isCoreTopic,
    });
  }

  return result;
}

export const DSA_QUESTION_BANK: DsaQuestionEntry[] = buildDeduplicatedBank();

export const DSA_BANK_LEVEL_COUNTS: Record<DsaBankLevel, number> = DSA_QUESTION_BANK.reduce(
  (acc, q) => {
    acc[q.level] += 1;
    return acc;
  },
  { Beginner: 0, Intermediate: 0, Advanced: 0 },
);

export const DSA_BANK_CATEGORY_COUNTS: Record<DsaBankCategory, number> = DSA_QUESTION_BANK.reduce(
  (acc, q) => {
    acc[q.category] = (acc[q.category] || 0) + 1;
    return acc;
  },
  {} as Record<DsaBankCategory, number>,
);
