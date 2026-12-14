export type DSAModuleId =
  | 'dashboard'
  | 'student-dashboard'
  | 'arrays'
  | 'strings'
  | 'stack'
  | 'queue'
  | 'linked-list'
  | 'trees'
  | 'graphs'
  | 'heap'
  | 'hashing'
  | 'trie'
  | 'segment-tree'
  | 'fenwick-tree'
  | 'dsu'
  | 'sorting'
  | 'searching'
  | 'recursion'
  | 'dp'
  | 'greedy'
  | 'memory-lab'
  | 'race-arena'
  | 'dry-run'
  | 'debug-arena'
  | 'puzzle-arena'
  | 'playground'
  | 'plain-playground'
  | 'topic-library'
  | 'master-2500'
  | 'placement'
  | 'ai-hub'
  | 'mock-interview'
  | 'communication-hub'
  | 'roadmap'
  | 'gamification'
  | 'battle'
  | 'profile'
  | 'settings'
  | 'admin';

export type CodeLanguage = 'java' | 'python';

export interface ComplexityInfo {
  timeBest: string;
  timeAverage: string;
  timeWorst: string;
  space: string;
  note?: string;
}

export interface CodeSnippet {
  title: string;
  java: string[];
  python: string[];
  complexity: ComplexityInfo;
}

export type StepTone = 'idle' | 'active' | 'compare' | 'swap' | 'found' | 'insert' | 'delete';

export interface AlgorithmStep<TState = unknown> {
  id: number;
  description: string;
  state: TState;
  activeLineJava: number;
  activeLinePython: number;
  stateSummary: string;
  tone: StepTone;
  variables?: Record<string, string | number>;
}

/* ---------- Array ---------- */
export interface ArrayStepState {
  items: { id: string; value: number }[];
  activeIndex: number | null;
  secondaryIndex: number | null;
  foundIndex: number | null;
  shiftingIndices: number[];
  insertedIndex: number | null;
  deletedIndex: number | null;
}

/* ---------- Strings & Pattern Matching (KMP / Rabin-Karp) ---------- */
export type StringAlgorithm = 'kmp' | 'rabin-karp' | 'palindrome';

export interface StringStepState {
  algorithm: StringAlgorithm;
  text: string;
  pattern: string;
  textIndex: number | null;
  patternIndex: number | null;
  windowStart: number | null;
  windowEnd: number | null;
  matchedRanges: [number, number][];
  lpsTable: number[];
  textHash: number | null;
  patternHash: number | null;
  spuriousHit: boolean;
}

/* ---------- Stack ---------- */
export interface StackStepState {
  items: { id: string; value: number }[];
  topIndex: number; // -1 when empty
  activeIndex: number | null;
  enteringId: string | null;
  leavingItem: { id: string; value: number } | null;
}

/* ---------- Queue & Circular Queue ---------- */
export type QueueMode = 'linear' | 'circular';

export interface QueueStepState {
  mode?: QueueMode;
  capacity?: number;
  slots?: ({ id: string; value: number } | null)[];
  items: { id: string; value: number }[];
  frontIndex: number; // -1 when empty
  rearIndex: number; // -1 when empty
  activeIndex: number | null;
  enteringId: string | null;
  leavingItem: { id: string; value: number } | null;
}

/* ---------- Linked List (Singly / Doubly / Circular) ---------- */
export type LinkedListMode = 'singly' | 'doubly' | 'circular';

export interface LinkedListNodeData {
  id: string;
  value: number;
  nextId: string | null;
  prevId?: string | null;
}

export interface LinkedListStepState {
  mode?: LinkedListMode;
  nodes: LinkedListNodeData[];
  headId: string | null;
  tailId: string | null;
  activeNodeId: string | null;
  prevNodeId: string | null;
  foundNodeId: string | null;
  newNodeId: string | null;
  deletingNodeId: string | null;
  visitedIds: string[];
}

/* ---------- Trees (BST / Binary / AVL) ---------- */
export type TreeMode = 'bst' | 'binary' | 'avl';

export interface TreeNodeRecord {
  id: string;
  value: number;
  leftId: string | null;
  rightId: string | null;
  height?: number;
  balanceFactor?: number;
}

export interface PositionedTreeNode extends TreeNodeRecord {
  x: number;
  y: number;
  depth: number;
  parentId: string | null;
}

export interface TreeStepState {
  mode: TreeMode;
  nodes: Record<string, TreeNodeRecord>;
  rootId: string | null;
  activeNodeId: string | null;
  visitedIds: string[];
  foundNodeId: string | null;
  insertedNodeId: string | null;
  deletingNodeId: string | null;
  traversalOrder: number[];
  rotationLabel?: string | null;
}

/* ---------- Segment Tree ---------- */
export interface SegmentTreeNodeView {
  treeIdx: number;
  rangeStart: number;
  rangeEnd: number;
  value: number;
  status: 'idle' | 'active' | 'partial' | 'covered' | 'updated';
}

export interface SegmentTreeStepState {
  baseArray: number[];
  nodes: SegmentTreeNodeView[];
  queryRange: [number, number] | null;
  activeTreeIdx: number | null;
  resultValue: number | null;
}

/* ---------- Fenwick Tree (BIT) ---------- */
export interface FenwickStepState {
  baseArray: number[]; // 1-indexed display (index 0 unused or shown as 1..n)
  bitArray: number[]; // 1..n
  activeIndex: number | null;
  coveredIndices: number[];
  binaryLabel: string;
  runningSum: number | null;
}

/* ---------- Disjoint Set Union (DSU) ---------- */
export interface DsuStepState {
  size: number;
  parent: number[];
  rank: number[];
  activeNodes: number[];
  highlightedRoot: number | null;
  compressedNodes: number[];
}

/* ---------- Sorting ---------- */
export type SortingAlgorithm =
  | 'bubble'
  | 'selection'
  | 'insertion'
  | 'merge'
  | 'quick'
  | 'heap'
  | 'counting'
  | 'radix';

export interface SortingStepState {
  items: { id: string; value: number }[];
  comparing: number[];
  swapping: number[];
  sorted: number[];
  activeRange: [number, number] | null;
  writingIndex: number | null;
  comparisons: number;
  swaps: number;
  pivotIndex?: number | null;
}

/* ---------- Searching ---------- */
export type SearchingAlgorithm = 'linear' | 'binary';

export interface SearchingStepState {
  items: { id: string; value: number }[];
  target: number;
  activeIndex: number | null;
  low: number | null;
  mid: number | null;
  high: number | null;
  eliminated: number[];
  foundIndex: number | null;
  checkedIndices: number[];
}

/* ---------- Graphs ---------- */
export type GraphAlgorithm =
  | 'bfs'
  | 'dfs'
  | 'dijkstra'
  | 'bellman-ford'
  | 'floyd-warshall'
  | 'prim'
  | 'kruskal';

export interface GraphNodeData {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface GraphEdgeData {
  id: string;
  from: string;
  to: string;
  weight: number;
}

export interface GraphStepState {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  directed: boolean;
  algorithm: GraphAlgorithm;
  activeNodeId: string | null;
  visitedNodeIds: string[];
  frontierIds: string[]; // queue / stack / pq items
  activeEdgeId: string | null;
  mstOrPathEdgeIds: string[];
  rejectedEdgeIds: string[];
  distances: Record<string, number | string>;
  order: string[];
  totalWeight: number | null;
  matrix?: (number | string)[][];
  negativeCycle?: boolean;
}

/* ---------- Heap & Priority Queue ---------- */
export type HeapMode = 'min' | 'max';

export interface HeapStepState {
  mode: HeapMode;
  items: { id: string; value: number }[];
  activeIndex: number | null;
  compareIndex: number | null;
  swappingIndices: number[];
  extractedValue: number | null;
  sortedTailStart: number | null;
}

/* ---------- HashMap & HashSet ---------- */
export type HashStructureMode = 'hashmap' | 'hashset';
export type HashCollisionMode = 'chaining' | 'probing';

export interface HashEntry {
  id: string;
  key: string;
  value: number | null;
  hash: number;
}

export interface HashStepState {
  structureMode: HashStructureMode;
  collisionMode: HashCollisionMode;
  capacity: number;
  buckets: HashEntry[][];
  probingSlots: (HashEntry | 'TOMBSTONE' | null)[];
  activeBucket: number | null;
  activeEntryId: string | null;
  foundEntryId: string | null;
  probedIndices: number[];
  lastHashFormula: string;
}

/* ---------- Trie ---------- */
export interface TrieNodeRecord {
  id: string;
  char: string;
  parentId: string | null;
  childrenIds: string[];
  isEndOfWord: boolean;
  wordSoFar: string;
}

export interface PositionedTrieNode extends TrieNodeRecord {
  x: number;
  y: number;
  depth: number;
}

export interface TrieStepState {
  nodes: Record<string, TrieNodeRecord>;
  rootId: string;
  activeNodeId: string | null;
  highlightedPathIds: string[];
  foundNodeIds: string[];
  insertedNodeId: string | null;
  deletingNodeId: string | null;
  matchedWords: string[];
}

/* ---------- Recursion & Backtracking ---------- */
export type RecursionAlgorithm = 'nqueens' | 'subsets' | 'permutations';

export interface RecursionTreeNode {
  id: string;
  label: string;
  parentId: string | null;
  depth: number;
  status: 'active' | 'valid' | 'pruned' | 'solution' | 'done';
}

export interface RecursionStepState {
  algorithm: RecursionAlgorithm;
  n: number;
  board: number[]; // row -> col (-1 if empty) for N-Queens
  conflictCell: [number, number] | null;
  testingCell: [number, number] | null;
  callStack: string[];
  treeNodes: RecursionTreeNode[];
  activeTreeNodeId: string | null;
  solutionsCount: number;
  currentResult: string;
}

/* ---------- Dynamic Programming ---------- */
export type DpAlgorithm = 'fibonacci' | 'knapsack' | 'lcs' | 'coin-change';

export interface DpStepState {
  algorithm: DpAlgorithm;
  rowLabels: string[];
  colLabels: string[];
  table: (number | null)[][];
  activeCell: [number, number] | null;
  dependencyCells: [number, number][];
  tracebackCells: [number, number][];
  answerLabel: string;
}

/* ---------- Greedy Algorithms ---------- */
export type GreedyAlgorithm = 'activity' | 'fractional-knapsack' | 'huffman';

export interface GreedyActivityItem {
  id: string;
  name: string;
  start: number;
  end: number;
  status: 'pending' | 'checking' | 'selected' | 'rejected';
}

export interface GreedyKnapsackItem {
  id: string;
  name: string;
  weight: number;
  value: number;
  ratio: number;
  takenFraction: number; // 0 to 1
  status: 'pending' | 'checking' | 'taken' | 'partial' | 'skipped';
}

export interface HuffmanNodeItem {
  id: string;
  label: string;
  freq: number;
  leftId: string | null;
  rightId: string | null;
  code?: string;
}

export interface GreedyStepState {
  algorithm: GreedyAlgorithm;
  activities: GreedyActivityItem[];
  knapsackItems: GreedyKnapsackItem[];
  knapsackCapacity: number;
  knapsackUsed: number;
  totalValue: number;
  huffmanNodes: Record<string, HuffmanNodeItem>;
  huffmanRootIds: string[];
  activeHuffmanIds: string[];
  huffmanCodes: Record<string, string>;
}

/* ---------- AI Practice ---------- */
export interface PracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

/* ---------- Module Search Item ---------- */
export interface SearchableTopic {
  id: string;
  moduleId: DSAModuleId;
  title: string;
  category: string;
  operationKey?: string;
}

/* ---------- Student Progress, Gamification & Placement ---------- */
export type PlacementTopicId =
  | 'arrays'
  | 'stack-queue'
  | 'linked-list'
  | 'trees'
  | 'graphs'
  | 'heap'
  | 'hashing'
  | 'trie'
  | 'recursion'
  | 'dp-greedy';

export interface TopicPerformance {
  attempted: number;
  correct: number;
  challengesSolved: number;
  visualizationsRun: number;
}

export interface StudyActivityItem {
  id: string;
  type: 'visualizer' | 'mcq' | 'challenge' | 'mock-test' | 'playground' | 'debug' | 'puzzle' | 'interview' | 'battle';
  topic: string;
  title: string;
  scoreLabel?: string;
  timestamp: number;
}

export interface SubmissionRecord {
  id: string;
  title: string;
  language: CodeLanguage;
  status: 'Accepted' | 'Failed' | 'Executed';
  source: 'playground' | 'placement' | 'debug' | 'battle';
  passedTests?: number;
  totalTests?: number;
  timestamp: number;
}

export interface StudentProgressState {
  problemsSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  solvedChallengeIds: string[];
  dailyCompletedDates: string[];
  streakDays: number;
  lastActiveDate: string;
  learningMinutes: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  mockTestsTaken: number;
  bestMockScore: number;
  visitedModules: DSAModuleId[];
  stepsExecuted: number;
  topicStats: Record<PlacementTopicId, TopicPerformance>;
  recentActivities: StudyActivityItem[];
  xp: number;
  submissionsCount: number;
  activityByDate: Record<string, number>;
  debugSolvedIds: string[];
  puzzlesSolvedIds: string[];
  mockInterviewsTaken: number;
  battlesPlayed: number;
  battlesWon: number;
  bookmarkedIds: string[];
  roadmapCompletedIds: string[];
  dailyGoalTarget: number;
  submissionHistory: SubmissionRecord[];
}
