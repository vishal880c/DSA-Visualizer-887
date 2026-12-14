import type { DSAModuleId, PlacementTopicId } from '../dsa/types';

export interface PlacementTopicMeta {
  id: PlacementTopicId;
  title: string;
  shortLabel: string;
  moduleId: DSAModuleId;
  tagline: string;
}

export interface TopicNote {
  topicId: PlacementTopicId;
  summary: string;
  keyPatterns: string[];
  complexityTable: { operation: string; time: string; space: string }[];
  interviewPitfalls: string[];
}

export interface CodingTestCase {
  stdin: string;
  expectedOutput: string;
  label: string;
}

export interface CodingChallenge {
  id: string;
  title: string;
  topicId: PlacementTopicId;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  companies: string[];
  statement: string;
  inputFormat: string;
  outputFormat: string;
  examples: { input: string; output: string; note?: string }[];
  constraints: string[];
  starterPython: string;
  starterJava: string;
  solutionPython: string;
  solutionJava: string;
  solutionExplanation: string;
  timeComplexity: string;
  spaceComplexity: string;
  testCases: CodingTestCase[];
}

export interface CompanyTrack {
  company: string;
  focus: string;
  questions: {
    title: string;
    topicId: PlacementTopicId;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    pattern: string;
    frequency: 'High' | 'Very High' | 'Core';
    challengeId?: string;
  }[];
}

export const PLACEMENT_TOPICS: PlacementTopicMeta[] = [
  {
    id: 'arrays',
    title: 'Arrays, Sorting & Searching',
    shortLabel: 'Arrays',
    moduleId: 'arrays',
    tagline: 'Two pointers, sliding window, prefix sums, sorting, and binary search.',
  },
  {
    id: 'stack-queue',
    title: 'Stacks, Queues & Monotonic Deque',
    shortLabel: 'Stack & Queue',
    moduleId: 'stack',
    tagline: 'LIFO parsing, monotonic stacks, circular buffers, and sliding window extrema.',
  },
  {
    id: 'linked-list',
    title: 'Linked Lists & Pointers',
    shortLabel: 'Linked List',
    moduleId: 'linked-list',
    tagline: 'In-place pointer reversal, fast/slow cycle detection, and sentinel dummies.',
  },
  {
    id: 'trees',
    title: 'Binary Trees & BSTs',
    shortLabel: 'Trees',
    moduleId: 'trees',
    tagline: 'DFS/BFS traversals, BST invariants, LCA, diameter, and tree construction.',
  },
  {
    id: 'graphs',
    title: 'Graphs & Shortest Paths',
    shortLabel: 'Graphs',
    moduleId: 'graphs',
    tagline: 'BFS, DFS, Topological Sort, Dijkstra, Bellman-Ford, Prim, and Kruskal.',
  },
  {
    id: 'heap',
    title: 'Heaps & Priority Queues',
    shortLabel: 'Heap & PQ',
    moduleId: 'heap',
    tagline: 'Top-K streaming, two-heap median, k-way merge, and O(n) Floyd heapify.',
  },
  {
    id: 'hashing',
    title: 'HashMaps, HashSets & Rolling Hash',
    shortLabel: 'Hashing',
    moduleId: 'hashing',
    tagline: 'Complement lookup, prefix-sum frequency maps, collision probing, and sets.',
  },
  {
    id: 'trie',
    title: 'Tries & Prefix Trees',
    shortLabel: 'Trie',
    moduleId: 'trie',
    tagline: 'Autocomplete, wildcard dictionary matching, pruning, and bitwise XOR tries.',
  },
  {
    id: 'recursion',
    title: 'Recursion & Backtracking',
    shortLabel: 'Recursion',
    moduleId: 'recursion',
    tagline: 'State-space trees, choose/explore/unchoose, pruning, N-Queens, and subsets.',
  },
  {
    id: 'dp-greedy',
    title: 'Dynamic Programming & Greedy',
    shortLabel: 'DP & Greedy',
    moduleId: 'dp',
    tagline: 'Optimal substructure, state transitions, knapsack, LCS, intervals, and Huffman.',
  },
];

export const TOPIC_NOTES: Record<PlacementTopicId, TopicNote> = {
  arrays: {
    topicId: 'arrays',
    summary:
      'Contiguous O(1) indexed storage underpins nearly every coding round. Most array interview problems collapse from O(n²) brute force to O(n) or O(n log n) via Two Pointers, Sliding Window, Prefix Sums, or Binary Search on monotonic predicates.',
    keyPatterns: [
      'Prefix Sums: precompute pref[i] to answer arbitrary range sums or subarray counts in O(1).',
      'Sliding Window: expand right pointer, shrink left pointer whenever constraint breaks (works cleanly for positive/count constraints).',
      'Binary Search on Answer: search over monotonic feasibility predicates (capacity, speed, min-max distance).',
      'Kadane’s Algorithm: track best ending here vs global maximum in a single O(n), O(1)-space pass.',
    ],
    complexityTable: [
      { operation: 'Random Read / Write (arr[i])', time: 'O(1)', space: 'O(1)' },
      { operation: 'Insert / Delete at Index 0', time: 'O(n)', space: 'O(1)' },
      { operation: 'Binary Search (Sorted)', time: 'O(log n)', space: 'O(1)' },
      { operation: 'Merge Sort', time: 'O(n log n)', space: 'O(n)' },
    ],
    interviewPitfalls: [
      'Integer overflow in mid = (low + high) / 2 — prefer low + (high - low) / 2.',
      'Off-by-one boundary infinite loops when updating low = mid instead of mid + 1.',
      'Assuming Sliding Window handles negative numbers without prefix sums + HashMap.',
    ],
  },
  'stack-queue': {
    topicId: 'stack-queue',
    summary:
      'Stacks resolve nested or nearest-previous dependencies in LIFO order, whereas Queues drive level-by-level FIFO scheduling. Monotonic stacks and deques unlock O(n) Next Greater Element, Histogram Area, and Sliding Window Maximum.',
    keyPatterns: [
      'Monotonic Decreasing Stack: pop smaller elements when a larger element arrives to solve Next Greater Element in O(n).',
      'Bracket / Expression Stack: match nested scopes or evaluate RPN expressions cleanly.',
      'Two-Stack Queue: achieve O(1) amortized dequeue by lazily reversing inStack into outStack.',
      'Monotonic Deque: evict out-of-window front indices and smaller back values for O(n) sliding extrema.',
    ],
    complexityTable: [
      { operation: 'Stack Push / Pop / Peek', time: 'O(1)', space: 'O(1)' },
      { operation: 'Circular Queue Enqueue / Dequeue', time: 'O(1)', space: 'O(1)' },
      { operation: 'Monotonic Stack NGE', time: 'O(n)', space: 'O(n)' },
      { operation: 'Sliding Window Maximum (Deque)', time: 'O(n)', space: 'O(k)' },
    ],
    interviewPitfalls: [
      'Calling pop() or peek() before verifying !stack.isEmpty().',
      'Forgetting circular wrap-around modulo (rear + 1) % capacity in fixed-buffer queues.',
      'Storing values instead of indices in monotonic stacks when width or distance matters.',
    ],
  },
  'linked-list': {
    topicId: 'linked-list',
    summary:
      'Linked lists trade O(1) random access for O(1) structural splicing when holding node references. Success in interviews comes down to disciplined pointer rewiring, dummy sentinel heads, and fast/slow tortoise-hare invariants.',
    keyPatterns: [
      'Dummy Sentinel Node: unify head edge cases during insertion, deletion, partitioning, and merging.',
      'In-Place Reversal: keep prev, curr, and saved next pointers to flip links in O(n) time, O(1) space.',
      'Fast & Slow Pointers: locate midpoint, detect cycles, and pinpoint cycle entry via Floyd’s phase reset.',
      'Fixed-Gap Pointers: advance fast N steps before moving both pointers to locate the Nth-from-end node in one pass.',
    ],
    complexityTable: [
      { operation: 'Insert / Delete at Head', time: 'O(1)', space: 'O(1)' },
      { operation: 'Access k-th Element', time: 'O(k)', space: 'O(1)' },
      { operation: 'In-Place Reversal / Cycle Check', time: 'O(n)', space: 'O(1)' },
      { operation: 'Merge Sort on Linked List', time: 'O(n log n)', space: 'O(log n)' },
    ],
    interviewPitfalls: [
      'Losing the rest of the list by reassigning curr.next before saving nextNode = curr.next.',
      'Dereferencing fast.next.next without checking fast != null && fast.next != null.',
      'Forgetting to terminate tail.next = null after reordering or splitting lists, creating accidental cycles.',
    ],
  },
  trees: {
    topicId: 'trees',
    summary:
      'Binary Trees express recursive hierarchical decompositions. Top interviewers focus heavily on postorder bottom-up return values (height, diameter, balanced checks, LCA) and BST range/inorder invariants.',
    keyPatterns: [
      'Postorder Aggregation: compute left & right subtree summaries first, then combine at root (Diameter, Max Path Sum, LCA).',
      'BST Range Bounds: pass (minAllowed, maxAllowed) down recursion rather than checking only immediate children.',
      'Level-Order BFS: process queue.size() nodes per outer loop iteration to separate tree levels cleanly.',
      'Inorder Property: leverage strictly ascending BST inorder traversal for Kth Smallest and validation.',
    ],
    complexityTable: [
      { operation: 'DFS / BFS Traversal', time: 'O(n)', space: 'O(h) / O(w)' },
      { operation: 'Balanced BST Search / Insert / Delete', time: 'O(log n)', space: 'O(log n)' },
      { operation: 'Skewed BST Search / Insert', time: 'O(n)', space: 'O(n)' },
      { operation: 'Morris Inorder Traversal', time: 'O(n)', space: 'O(1)' },
    ],
    interviewPitfalls: [
      'Validating a BST by comparing only node.left.val < node.val < node.right.val.',
      'Updating global max path sum with two-sided branches while returning only one-sided branch upward.',
      'Neglecting null root or single-node tree edge cases.',
    ],
  },
  graphs: {
    topicId: 'graphs',
    summary:
      'Model dependencies, grids, and networks as vertices and edges. Pick BFS for unweighted shortest paths, DFS/Union-Find for components and cycles, Topological Sort for DAG prerequisites, Dijkstra for non-negative weights, and Kruskal/Prim for MST.',
    keyPatterns: [
      'BFS vs Multi-Source BFS: queue all layer-0 seeds first for simultaneous shortest grid propagation.',
      '3-Color Directed Cycle Detection: distinguish unvisited (0), active recursion stack (1), and completed (2).',
      'Dijkstra Greedy Relaxation: pair Min-Heap with visited/dist guard to skip stale heap entries.',
      'Union-Find (DSU): path compression + union by rank handles dynamic connectivity and Kruskal MST in ~O(1) amortized.',
    ],
    complexityTable: [
      { operation: 'BFS / DFS (Adjacency List)', time: 'O(V + E)', space: 'O(V)' },
      { operation: 'Dijkstra (Binary Heap)', time: 'O((V + E) log V)', space: 'O(V + E)' },
      { operation: 'Bellman-Ford', time: 'O(V · E)', space: 'O(V)' },
      { operation: 'Kruskal MST', time: 'O(E log E)', space: 'O(V)' },
    ],
    interviewPitfalls: [
      'Marking nodes visited on pop instead of enqueue in BFS, exploding queue duplicates.',
      'Applying Dijkstra when negative edge weights exist.',
      'Forgetting disconnected components when running full-graph DFS/Topological Sort.',
    ],
  },
  heap: {
    topicId: 'heap',
    summary:
      'Binary Heaps expose the minimum or maximum priority element in O(1) while supporting O(log n) updates in a compact complete-tree array. They excel at Top-K streaming, scheduling, and merging sorted sources.',
    keyPatterns: [
      'Top-K Elements: keep a Min-Heap of size K for K largest (or Max-Heap of size K for K smallest) in O(n log K).',
      'Two-Heap Streaming Median: balance lower Max-Heap and upper Min-Heap within size difference ≤ 1.',
      'K-Way Merge: push 1st element from each sorted list into a Min-Heap of size K to merge in O(N log K).',
      'Bottom-Up Heapify: convert an arbitrary array into a heap in O(n) starting from floor(n/2) - 1.',
    ],
    complexityTable: [
      { operation: 'Peek Min / Max', time: 'O(1)', space: 'O(1)' },
      { operation: 'Push / Extract Top', time: 'O(log n)', space: 'O(1)' },
      { operation: 'Floyd Build-Heap', time: 'O(n)', space: 'O(1)' },
      { operation: 'Arbitrary Value Search', time: 'O(n)', space: 'O(1)' },
    ],
    interviewPitfalls: [
      'Assuming a Min-Heap maintains sorted order across siblings or allows O(log n) arbitrary search.',
      'Using Python heapq directly for Max-Heap without negating keys.',
      'Comparator overflow in Java `(a, b) -> a - b` on extreme integers — use `Integer.compare(a, b)`.',
    ],
  },
  hashing: {
    topicId: 'hashing',
    summary:
      'Hash tables convert O(n) search scans into expected O(1) lookups via hash functions. Mastering prefix-sum frequency maps, canonical grouping keys, and O(1) set checks solves a massive share of medium placement questions.',
    keyPatterns: [
      'Complement / Two-Sum Lookup: store seen elements or counts in a HashMap while scanning once.',
      'Prefix-Sum Frequency Map: map prefixSum -> count to count arbitrary subarrays summing to K (even with negatives).',
      'Canonical Signature Key: sort characters or build 26-int frequency tuples to group anagrams in O(n · L).',
      'Sequence Start Detection: check `!set.contains(x - 1)` before scanning upward for O(n) Longest Consecutive Sequence.',
    ],
    complexityTable: [
      { operation: 'Insert / Lookup / Delete (Avg)', time: 'O(1)', space: 'O(n)' },
      { operation: 'Insert / Lookup (Worst Collision)', time: 'O(n)', space: 'O(n)' },
      { operation: 'Rehash on Load Threshold', time: 'O(n)', space: 'O(n)' },
      { operation: 'Java 8 Treeified Bucket Worst', time: 'O(log n)', space: 'O(n)' },
    ],
    interviewPitfalls: [
      'Forgetting tombstone handling when deleting from Open Addressing (Linear Probing) tables.',
      'Mutating a key object after inserting it into a HashMap/HashSet.',
      'Pre-populating HashMap without initialization `map.put(0, 1)` on prefix-sum subarray problems.',
    ],
  },
  trie: {
    topicId: 'trie',
    summary:
      'Tries index strings character-by-character so lookup and prefix checks depend strictly on query word length L rather than dictionary size N. Bitwise Tries extend the same tree logic to integers for maximum XOR optimization.',
    keyPatterns: [
      'Prefix Sharing & Autocomplete: descend along prefix in O(P), then run sorted DFS to collect matching words.',
      'Grid + Trie Pruning (Word Search II): match hundreds of words in a single grid DFS and prune exhausted leaf nodes.',
      'Wildcard Search: recursively explore all existing child edges whenever encountering ".".',
      'Bitwise XOR Trie: insert 31..0 bits MSB-first and greedily take the opposite bit branch to maximize XOR.',
    ],
    complexityTable: [
      { operation: 'Insert / Search Word (len L)', time: 'O(L)', space: 'O(L)' },
      { operation: 'Prefix Check startsWith(P)', time: 'O(|P|)', space: 'O(1)' },
      { operation: 'Word Deletion + Prune', time: 'O(L)', space: 'O(L)' },
      { operation: 'Total Trie Space (N words, avg L)', time: '—', space: 'O(N · L · Σ)' },
    ],
    interviewPitfalls: [
      'Returning true for search("app") when only "apple" was inserted (forgetting isEndOfWord check).',
      'Pruning shared ancestor nodes during delete when another word still depends on that prefix.',
      'Allocating unused 26-slot arrays inside massive sparse Tries when a HashMap<Character, Node> is leaner.',
    ],
  },
  recursion: {
    topicId: 'recursion',
    summary:
      'Recursion decomposes problems into smaller self-similar subproblems on the call stack, while Backtracking explores combinatorial decision trees incrementally and prunes invalid states before expanding further.',
    keyPatterns: [
      'Choose → Explore → Unchoose: push candidate onto path, recurse, then pop on return.',
      'Duplicate Skipping: sort input first and skip `i > start && nums[i] == nums[i-1]` at each branching depth.',
      'O(1) Constraint Sets: in N-Queens, track cols, (r - c), and (r + c) in sets instead of rescanning the board.',
      'Divide & Conquer: split input into independent subproblems and combine results (Merge Sort, Quickselect, Pow).',
    ],
    complexityTable: [
      { operation: 'Subsets / Include-Exclude', time: 'O(n · 2^n)', space: 'O(n)' },
      { operation: 'Permutations', time: 'O(n · n!)', space: 'O(n)' },
      { operation: 'N-Queens Backtracking', time: 'O(N!)', space: 'O(N)' },
      { operation: 'Binary Exponentiation', time: 'O(log n)', space: 'O(log n)' },
    ],
    interviewPitfalls: [
      'Appending a reference to the mutable `path` list instead of cloning `[...path]` when recording solutions.',
      'Forgetting to undo state (`used[i] = false`, `board[r][c] = "."`) on backtrack.',
      'Missing base cases causing StackOverflowError.',
    ],
  },
  'dp-greedy': {
    topicId: 'dp-greedy',
    summary:
      'Use Greedy when a local optimal choice provably leaves an optimal subproblem (Exchange Argument). Otherwise, define clear DP state meaning, transition recurrence, base cases, and iteration order—then optimize rolling space if possible.',
    keyPatterns: [
      '1D Rolling DP: House Robber, Climbing Stairs, Coin Change (O(1) or O(amount) space).',
      '0/1 vs Unbounded Knapsack: reverse weight loop prevents reusing the same item twice; forward loop allows unlimited reuse.',
      '2D String Grid DP: LCS and Edit Distance align prefixes [0..i] and [0..j].',
      'Greedy Interval Scheduling: sort by finish time to maximize non-overlapping intervals or track min-heap end times for room count.',
    ],
    complexityTable: [
      { operation: 'Fibonacci (Space-Optimized DP)', time: 'O(n)', space: 'O(1)' },
      { operation: '0/1 Knapsack (1D Compressed)', time: 'O(n · W)', space: 'O(W)' },
      { operation: 'LCS / Edit Distance', time: 'O(m · n)', space: 'O(min(m, n))' },
      { operation: 'Activity Selection / Fractional Knapsack', time: 'O(n log n)', space: 'O(1) / O(n)' },
    ],
    interviewPitfalls: [
      'Applying Greedy on 0/1 Knapsack or arbitrary Coin Change denominations where Greedy fails.',
      'Iterating capacity forward in 1D 0/1 Knapsack (accidentally solving Unbounded Knapsack).',
      'Confusing DP table dimensions (n + 1 vs n) for empty prefix base cases.',
    ],
  },
};

export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: 'ch-two-sum',
    title: 'Two Sum Indices',
    topicId: 'hashing',
    difficulty: 'Easy',
    companies: ['Google', 'Amazon', 'Meta', 'Microsoft'],
    statement:
      'Given an array of integers nums and an integer target, return the two 0-based indices i < j such that nums[i] + nums[j] == target. Assume exactly one valid pair exists.',
    inputFormat: 'Line 1: n target\nLine 2: n space-separated integers',
    outputFormat: 'Two space-separated indices: i j',
    examples: [
      { input: '4 9\n2 7 11 15', output: '0 1', note: 'nums[0] + nums[1] = 2 + 7 = 9' },
      { input: '3 6\n3 2 4', output: '1 2' },
    ],
    constraints: ['2 <= n <= 10^4', '-10^9 <= nums[i], target <= 10^9'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]

# Write your O(n) HashMap solution and print "i j"
seen = {}
for i, num in enumerate(nums):
    comp = target - num
    if comp in seen:
        print(seen[comp], i)
        break
    seen[num] = i
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        HashMap<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]
seen = {}
for i, num in enumerate(nums):
    comp = target - num
    if comp in seen:
        print(seen[comp], i)
        break
    seen[num] = i`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        HashMap<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
    }
}`,
    solutionExplanation:
      'Scan the array once while storing each seen value -> index in a HashMap. Before inserting nums[i], query whether target - nums[i] already exists in O(1) average time.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Basic match', stdin: '4 9\n2 7 11 15', expectedOutput: '0 1' },
      { label: 'Middle pair', stdin: '3 6\n3 2 4', expectedOutput: '1 2' },
      { label: 'Duplicates', stdin: '4 10\n5 1 7 5', expectedOutput: '0 3' },
    ],
  },
  {
    id: 'ch-kadane',
    title: 'Maximum Subarray Sum (Kadane)',
    topicId: 'arrays',
    difficulty: 'Easy',
    companies: ['Amazon', 'Microsoft', 'Apple', 'Flipkart'],
    statement:
      'Given an integer array nums of length n, find the contiguous subarray (containing at least one number) which has the largest sum and print its sum.',
    inputFormat: 'Line 1: n\nLine 2: n integers',
    outputFormat: 'Single integer: maximum contiguous sum',
    examples: [
      { input: '9\n-2 1 -3 4 -1 2 1 -5 4', output: '6', note: '[4, -1, 2, 1] sums to 6' },
      { input: '3\n-5 -2 -9', output: '-2' },
    ],
    constraints: ['1 <= n <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
nums = data[1:1+n]

# Compute maximum subarray sum using Kadane's algorithm
cur = best = nums[0]
for x in nums[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        int cur = nums[0];
        int best = nums[0];
        for (int i = 1; i < n; i++) {
            cur = Math.max(nums[i], cur + nums[i]);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
nums = data[1:1+data[0]]
cur = best = nums[0]
for x in nums[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int cur = nums[0];
        int best = nums[0];
        for (int i = 1; i < n; i++) {
            cur = Math.max(nums[i], cur + nums[i]);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}`,
    solutionExplanation:
      'At each element x, extending a negative running prefix hurts the sum, so reset cur = max(x, cur + x) and track the global maximum best.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    testCases: [
      { label: 'Classic mixed array', stdin: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { label: 'All negative', stdin: '3\n-5 -2 -9', expectedOutput: '-2' },
      { label: 'All positive', stdin: '4\n1 2 3 4', expectedOutput: '10' },
    ],
  },
  {
    id: 'ch-binary-search',
    title: 'Binary Search First Occurrence',
    topicId: 'arrays',
    difficulty: 'Easy',
    companies: ['Google', 'Adobe', 'TCS', 'Infosys'],
    statement:
      'Given a sorted array of integers nums (which may contain duplicates) and an integer target, print the 0-based index of the FIRST occurrence of target, or -1 if absent.',
    inputFormat: 'Line 1: n target\nLine 2: n sorted integers',
    outputFormat: 'Single integer index or -1',
    examples: [
      { input: '6 8\n5 7 7 8 8 10', output: '3' },
      { input: '4 6\n5 7 8 10', output: '-1' },
    ],
    constraints: ['1 <= n <= 10^5'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]

low, high, ans = 0, n - 1, -1
while low <= high:
    mid = low + (high - low) // 2
    if nums[mid] == target:
        ans = mid
        high = mid - 1
    elif nums[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print(ans)
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        int low = 0;
        int high = n - 1;
        int ans = -1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) {
                ans = mid;
                high = mid - 1;
            } else if (nums[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        System.out.println(ans);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]
low, high, ans = 0, n - 1, -1
while low <= high:
    mid = low + (high - low) // 2
    if nums[mid] == target:
        ans = mid
        high = mid - 1
    elif nums[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print(ans)`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int low = 0;
        int high = n - 1;
        int ans = -1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) {
                ans = mid;
                high = mid - 1;
            } else if (nums[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        System.out.println(ans);
    }
}`,
    solutionExplanation:
      'Whenever nums[mid] == target, record ans = mid and continue searching left (high = mid - 1) to tighten to the earliest matching index.',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    testCases: [
      { label: 'Duplicate target', stdin: '6 8\n5 7 7 8 8 10', expectedOutput: '3' },
      { label: 'Missing target', stdin: '4 6\n5 7 8 10', expectedOutput: '-1' },
      { label: 'All identical', stdin: '5 4\n4 4 4 4 4', expectedOutput: '0' },
    ],
  },
  {
    id: 'ch-valid-parens',
    title: 'Balanced Brackets Validator',
    topicId: 'stack-queue',
    difficulty: 'Easy',
    companies: ['Amazon', 'Meta', 'Microsoft', 'Adobe'],
    statement:
      'Given a string containing characters from (){}[], print "VALID" if every bracket opens and closes in proper LIFO order, otherwise print "INVALID".',
    inputFormat: 'Single line string s',
    outputFormat: 'VALID or INVALID',
    examples: [
      { input: '{[()]}', output: 'VALID' },
      { input: '([)]', output: 'INVALID' },
    ],
    constraints: ['1 <= s.length <= 10^4'],
    starterPython: `import sys
s = sys.stdin.read().strip()

pairs = {')': '(', ']': '[', '}': '{'}
stack = []
ok = True
for ch in s:
    if ch in '([{':
        stack.append(ch)
    else:
        if not stack or stack[-1] != pairs.get(ch):
            ok = False
            break
        stack.pop()
print("VALID" if ok and not stack else "INVALID")
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        Stack<String> stack = new Stack<>();
        boolean ok = true;
        for (int i = 0; i < s.length(); i++) {
            String ch = "" + s.charAt(i);
            if (ch.equals("(") || ch.equals("[") || ch.equals("{")) {
                stack.push(ch);
            } else {
                if (stack.isEmpty()) {
                    ok = false;
                    break;
                }
                String top = stack.pop();
                if ((ch.equals(")") && !top.equals("(")) ||
                    (ch.equals("]") && !top.equals("[")) ||
                    (ch.equals("}") && !top.equals("{"))) {
                    ok = false;
                    break;
                }
            }
        }
        System.out.println((ok && stack.isEmpty()) ? "VALID" : "INVALID");
    }
}`,
    solutionPython: `import sys
s = sys.stdin.read().strip()
pairs = {')': '(', ']': '[', '}': '{'}
stack = []
ok = True
for ch in s:
    if ch in '([{':
        stack.append(ch)
    else:
        if not stack or stack[-1] != pairs.get(ch):
            ok = False
            break
        stack.pop()
print("VALID" if ok and not stack else "INVALID")`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.next();
        Stack<String> stack = new Stack<>();
        boolean ok = true;
        for (int i = 0; i < s.length(); i++) {
            String ch = "" + s.charAt(i);
            if (ch.equals("(") || ch.equals("[") || ch.equals("{")) {
                stack.push(ch);
            } else {
                if (stack.isEmpty()) {
                    ok = false;
                    break;
                }
                String top = stack.pop();
                if ((ch.equals(")") && !top.equals("(")) ||
                    (ch.equals("]") && !top.equals("[")) ||
                    (ch.equals("}") && !top.equals("{"))) {
                    ok = false;
                    break;
                }
            }
        }
        System.out.println((ok && stack.isEmpty()) ? "VALID" : "INVALID");
    }
}`,
    solutionExplanation:
      'Push opening brackets onto a Stack; each closing bracket must match and pop the top opening bracket. At the end, the stack must be empty.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Nested valid', stdin: '{[()]}', expectedOutput: 'VALID' },
      { label: 'Interleaved invalid', stdin: '([)]', expectedOutput: 'INVALID' },
      { label: 'Unclosed left', stdin: '(([])', expectedOutput: 'INVALID' },
    ],
  },
  {
    id: 'ch-nge',
    title: 'Next Greater Element',
    topicId: 'stack-queue',
    difficulty: 'Medium',
    companies: ['Amazon', 'Flipkart', 'Microsoft', 'Google'],
    statement:
      'For each element in array nums of size n, print the first strictly greater element to its right, or -1 if none exists.',
    inputFormat: 'Line 1: n\nLine 2: n integers',
    outputFormat: 'n space-separated integers',
    examples: [
      { input: '4\n4 5 2 25', output: '5 25 25 -1' },
      { input: '4\n13 7 6 12', output: '-1 12 12 -1' },
    ],
    constraints: ['1 <= n <= 10^4'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
nums = data[1:1+n]

res = [-1] * n
stack = []  # monotonic decreasing indices
for i, val in enumerate(nums):
    while stack and nums[stack[-1]] < val:
        res[stack.pop()] = val
    stack.append(i)
print(" ".join(map(str, res)))
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        int[] res = new int[n];
        Arrays.fill(res, -1);
        Stack<Integer> stack = new Stack<>();
        for (int i = 0; i < n; i++) {
            while (!stack.isEmpty() && nums[stack.peek()] < nums[i]) {
                res[stack.pop()] = nums[i];
            }
            stack.push(i);
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(" ");
            sb.append(res[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
nums = data[1:1+n]
res = [-1] * n
stack = []
for i, val in enumerate(nums):
    while stack and nums[stack[-1]] < val:
        res[stack.pop()] = val
    stack.append(i)
print(" ".join(map(str, res)))`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int[] res = new int[n];
        Arrays.fill(res, -1);
        Stack<Integer> stack = new Stack<>();
        for (int i = 0; i < n; i++) {
            while (!stack.isEmpty() && nums[stack.peek()] < nums[i]) {
                res[stack.pop()] = nums[i];
            }
            stack.push(i);
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(" ");
            sb.append(res[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionExplanation:
      'Maintain a monotonic decreasing stack of unresolved indices. When nums[i] exceeds nums[stack.top], pop all smaller indices and assign nums[i] as their Next Greater Element.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Increasing jumps', stdin: '4\n4 5 2 25', expectedOutput: '5 25 25 -1' },
      { label: 'Monotonic bounce', stdin: '4\n13 7 6 12', expectedOutput: '-1 12 12 -1' },
    ],
  },
  {
    id: 'ch-kth-from-end',
    title: 'K-th Element From End & Reversal',
    topicId: 'linked-list',
    difficulty: 'Easy',
    companies: ['Microsoft', 'Amazon', 'TCS', 'Infosys'],
    statement:
      'Given a list of n integers representing linked-list node values and an integer k (1-indexed from the tail), print the k-th node value from the end followed by the reversed sequence.',
    inputFormat: 'Line 1: n k\nLine 2: n node values',
    outputFormat: 'Line 1: k-th value from end\nLine 2: space-separated reversed values',
    examples: [{ input: '5 2\n10 20 30 40 50', output: '40\n50 40 30 20 10' }],
    constraints: ['1 <= k <= n <= 10^4'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
vals = data[2:2+n]

print(vals[n - k])
print(" ".join(map(str, reversed(vals))))
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] vals = new int[n];
        for (int i = 0; i < n; i++) vals[i] = sc.nextInt();
        System.out.println(vals[n - k]);
        StringBuilder sb = new StringBuilder();
        for (int i = n - 1; i >= 0; i--) {
            if (i < n - 1) sb.append(" ");
            sb.append(vals[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
vals = data[2:2+n]
print(vals[n - k])
print(" ".join(map(str, reversed(vals))))`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] vals = new int[n];
        for (int i = 0; i < n; i++) vals[i] = sc.nextInt();
        System.out.println(vals[n - k]);
        StringBuilder sb = new StringBuilder();
        for (int i = n - 1; i >= 0; i--) {
            if (i < n - 1) sb.append(" ");
            sb.append(vals[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionExplanation:
      'With linked pointers, advancing fast k steps gives slow the (n - k)th node in one pass, and 3-pointer iteration (prev, curr, next) reverses links in O(n).',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1) extra with linked nodes',
    testCases: [
      { label: 'Second from tail', stdin: '5 2\n10 20 30 40 50', expectedOutput: '40\n50 40 30 20 10' },
      { label: 'Head element (k=n)', stdin: '4 4\n5 9 2 7', expectedOutput: '5\n7 2 9 5' },
    ],
  },
  {
    id: 'ch-bst-kth',
    title: 'K-th Smallest in BST',
    topicId: 'trees',
    difficulty: 'Medium',
    companies: ['Google', 'Meta', 'Amazon', 'Microsoft'],
    statement:
      'Given n integers inserted sequentially into a Binary Search Tree (BST) and an integer k, compute and print the k-th smallest key (1-indexed) and the Preorder traversal of the resulting BST.',
    inputFormat: 'Line 1: n k\nLine 2: n distinct integers',
    outputFormat: 'Line 1: k-th smallest integer\nLine 2: space-separated preorder traversal',
    examples: [{ input: '5 3\n20 10 30 5 15', output: '15\n20 10 5 15 30' }],
    constraints: ['1 <= k <= n <= 500'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
vals = data[2:2+n]

class Node:
    def __init__(self, v):
        self.v = v
        self.l = None
        self.r = None

def insert(root, v):
    if not root:
        return Node(v)
    if v < root.v:
        root.l = insert(root.l, v)
    else:
        root.r = insert(root.r, v)
    return root

root = None
for v in vals:
    root = insert(root, v)

inord, preord = [], []
def dfs(node):
    if not node: return
    preord.append(node.v)
    dfs(node.l)
    inord.append(node.v)
    dfs(node.r)

dfs(root)
print(inord[k - 1])
print(" ".join(map(str, preord)))
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] vals = new int[n];
        for (int i = 0; i < n; i++) vals[i] = sc.nextInt();

        // Build BST via index arrays left[], right[]
        int[] left = new int[n];
        int[] right = new int[n];
        Arrays.fill(left, -1);
        Arrays.fill(right, -1);
        for (int i = 1; i < n; i++) {
            int cur = 0;
            while (true) {
                if (vals[i] < vals[cur]) {
                    if (left[cur] == -1) { left[cur] = i; break; }
                    cur = left[cur];
                } else {
                    if (right[cur] == -1) { right[cur] = i; break; }
                    cur = right[cur];
                }
            }
        }
        int[] sorted = new int[n];
        for (int i = 0; i < n; i++) sorted[i] = vals[i];
        Arrays.sort(sorted);
        System.out.println(sorted[k - 1]);

        // Iterative Preorder
        Stack<Integer> st = new Stack<>();
        st.push(0);
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        while (!st.isEmpty()) {
            int u = st.pop();
            if (!first) sb.append(" ");
            sb.append(vals[u]);
            first = false;
            if (right[u] != -1) st.push(right[u]);
            if (left[u] != -1) st.push(left[u]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
vals = data[2:2+n]
class Node:
    def __init__(self, v):
        self.v = v; self.l = None; self.r = None
def insert(root, v):
    if not root: return Node(v)
    if v < root.v: root.l = insert(root.l, v)
    else: root.r = insert(root.r, v)
    return root
root = None
for v in vals: root = insert(root, v)
inord, preord = [], []
def dfs(node):
    if not node: return
    preord.append(node.v)
    dfs(node.l)
    inord.append(node.v)
    dfs(node.r)
dfs(root)
print(inord[k - 1])
print(" ".join(map(str, preord)))`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] vals = new int[n];
        for (int i = 0; i < n; i++) vals[i] = sc.nextInt();
        int[] left = new int[n];
        int[] right = new int[n];
        Arrays.fill(left, -1);
        Arrays.fill(right, -1);
        for (int i = 1; i < n; i++) {
            int cur = 0;
            while (true) {
                if (vals[i] < vals[cur]) {
                    if (left[cur] == -1) { left[cur] = i; break; }
                    cur = left[cur];
                } else {
                    if (right[cur] == -1) { right[cur] = i; break; }
                    cur = right[cur];
                }
            }
        }
        int[] sorted = new int[n];
        for (int i = 0; i < n; i++) sorted[i] = vals[i];
        Arrays.sort(sorted);
        System.out.println(sorted[k - 1]);
        Stack<Integer> st = new Stack<>();
        st.push(0);
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        while (!st.isEmpty()) {
            int u = st.pop();
            if (!first) sb.append(" ");
            sb.append(vals[u]);
            first = false;
            if (right[u] != -1) st.push(right[u]);
            if (left[u] != -1) st.push(left[u]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionExplanation:
      'Inorder traversal visits BST keys in sorted ascending order, making the k-th visited node the k-th smallest.',
    timeComplexity: 'O(n log n) avg / O(n²) worst skewed insert',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Balanced BST', stdin: '5 3\n20 10 30 5 15', expectedOutput: '15\n20 10 5 15 30' },
      { label: 'Right-heavy BST', stdin: '4 4\n8 3 10 14', expectedOutput: '14\n8 3 10 14' },
    ],
  },
  {
    id: 'ch-dijkstra',
    title: 'Dijkstra Shortest Distances',
    topicId: 'graphs',
    difficulty: 'Medium',
    companies: ['Google', 'Amazon', 'Uber', 'Microsoft'],
    statement:
      'Given an undirected weighted graph with V vertices (0..V-1), E edges (u, v, w) with non-negative weights, and source S, compute the shortest distance from S to every vertex (print -1 if unreachable).',
    inputFormat: 'Line 1: V E S\nNext E lines: u v w',
    outputFormat: 'V space-separated distances from S to 0..V-1',
    examples: [{ input: '4 4 0\n0 1 4\n0 2 1\n2 1 2\n1 3 1', output: '0 3 1 4' }],
    constraints: ['1 <= V <= 10^3', '0 <= w <= 10^5'],
    starterPython: `import sys, heapq
data = list(map(int, sys.stdin.read().split()))
V, E, S = data[0], data[1], data[2]
adj = [[] for _ in range(V)]
idx = 3
for _ in range(E):
    u, v, w = data[idx], data[idx+1], data[idx+2]
    idx += 3
    adj[u].append((v, w))
    adj[v].append((u, w))

INF = 10**15
dist = [INF] * V
dist[S] = 0
pq = [(0, S)]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))

print(" ".join(str(-1 if x == INF else x) for x in dist))
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int V = sc.nextInt();
        int E = sc.nextInt();
        int S = sc.nextInt();
        int[][] mat = new int[V][V];
        for (int i = 0; i < V; i++) {
            for (int j = 0; j < V; j++) mat[i][j] = 1000000000;
        }
        for (int i = 0; i < E; i++) {
            int u = sc.nextInt();
            int v = sc.nextInt();
            int w = sc.nextInt();
            if (w < mat[u][v]) {
                mat[u][v] = w;
                mat[v][u] = w;
            }
        }
        int[] dist = new int[V];
        boolean[] vis = new boolean[V];
        Arrays.fill(dist, 1000000000);
        dist[S] = 0;
        for (int iter = 0; iter < V; iter++) {
            int u = -1;
            for (int i = 0; i < V; i++) {
                if (!vis[i] && (u == -1 || dist[i] < dist[u])) u = i;
            }
            if (u == -1 || dist[u] == 1000000000) break;
            vis[u] = true;
            for (int v = 0; v < V; v++) {
                if (mat[u][v] < 1000000000 && dist[u] + mat[u][v] < dist[v]) {
                    dist[v] = dist[u] + mat[u][v];
                }
            }
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < V; i++) {
            if (i > 0) sb.append(" ");
            sb.append(dist[i] >= 1000000000 ? -1 : dist[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionPython: `import sys, heapq
data = list(map(int, sys.stdin.read().split()))
V, E, S = data[0], data[1], data[2]
adj = [[] for _ in range(V)]
idx = 3
for _ in range(E):
    u, v, w = data[idx], data[idx+1], data[idx+2]
    idx += 3
    adj[u].append((v, w))
    adj[v].append((u, w))
INF = 10**15
dist = [INF] * V
dist[S] = 0
pq = [(0, S)]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]: continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))
print(" ".join(str(-1 if x == INF else x) for x in dist))`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int V = sc.nextInt();
        int E = sc.nextInt();
        int S = sc.nextInt();
        int[][] mat = new int[V][V];
        for (int i = 0; i < V; i++) {
            for (int j = 0; j < V; j++) mat[i][j] = 1000000000;
        }
        for (int i = 0; i < E; i++) {
            int u = sc.nextInt();
            int v = sc.nextInt();
            int w = sc.nextInt();
            if (w < mat[u][v]) {
                mat[u][v] = w;
                mat[v][u] = w;
            }
        }
        int[] dist = new int[V];
        boolean[] vis = new boolean[V];
        Arrays.fill(dist, 1000000000);
        dist[S] = 0;
        for (int iter = 0; iter < V; iter++) {
            int u = -1;
            for (int i = 0; i < V; i++) {
                if (!vis[i] && (u == -1 || dist[i] < dist[u])) u = i;
            }
            if (u == -1 || dist[u] == 1000000000) break;
            vis[u] = true;
            for (int v = 0; v < V; v++) {
                if (mat[u][v] < 1000000000 && dist[u] + mat[u][v] < dist[v]) {
                    dist[v] = dist[u] + mat[u][v];
                }
            }
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < V; i++) {
            if (i > 0) sb.append(" ");
            sb.append(dist[i] >= 1000000000 ? -1 : dist[i]);
        }
        System.out.println(sb.toString());
    }
}`,
    solutionExplanation:
      'Repeatedly extract the unvisited vertex u with minimum tentative distance and relax all outgoing edges (u, v, w). With non-negative weights, extracted distances are optimal.',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V + E)',
    testCases: [
      { label: 'Relaxed via intermediate', stdin: '4 4 0\n0 1 4\n0 2 1\n2 1 2\n1 3 1', expectedOutput: '0 3 1 4' },
      { label: 'Disconnected vertex', stdin: '4 2 0\n0 1 5\n1 2 3', expectedOutput: '0 5 8 -1' },
    ],
  },
  {
    id: 'ch-kth-largest',
    title: 'K-th Largest Element (Min-Heap)',
    topicId: 'heap',
    difficulty: 'Medium',
    companies: ['Meta', 'Amazon', 'Google', 'Flipkart'],
    statement:
      'Given an array of n integers and an integer k, find the k-th largest element using a Min-Heap of size k.',
    inputFormat: 'Line 1: n k\nLine 2: n integers',
    outputFormat: 'Single integer: k-th largest element',
    examples: [
      { input: '6 2\n3 2 1 5 6 4', output: '5' },
      { input: '9 4\n3 2 3 1 2 4 5 5 6', output: '4' },
    ],
    constraints: ['1 <= k <= n <= 10^5'],
    starterPython: `import sys, heapq
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
nums = data[2:2+n]

pq = []
for x in nums:
    heapq.heappush(pq, x)
    if len(pq) > k:
        heapq.heappop(pq)
print(pq[0])
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        PriorityQueue<Integer> pq = new PriorityQueue<>();
        for (int i = 0; i < n; i++) {
            pq.offer(sc.nextInt());
            if (pq.size() > k) pq.poll();
        }
        System.out.println(pq.peek());
    }
}`,
    solutionPython: `import sys, heapq
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
nums = data[2:2+n]
pq = []
for x in nums:
    heapq.heappush(pq, x)
    if len(pq) > k:
        heapq.heappop(pq)
print(pq[0])`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        PriorityQueue<Integer> pq = new PriorityQueue<>();
        for (int i = 0; i < n; i++) {
            pq.offer(sc.nextInt());
            if (pq.size() > k) pq.poll();
        }
        System.out.println(pq.peek());
    }
}`,
    solutionExplanation:
      'Keep a Min-Heap capped at size k. Whenever size exceeds k, pop the smallest value so only the k largest elements survive; the root is the k-th largest.',
    timeComplexity: 'O(n log k)',
    spaceComplexity: 'O(k)',
    testCases: [
      { label: 'Distinct array', stdin: '6 2\n3 2 1 5 6 4', expectedOutput: '5' },
      { label: 'With duplicates', stdin: '9 4\n3 2 3 1 2 4 5 5 6', expectedOutput: '4' },
    ],
  },
  {
    id: 'ch-trie-prefix',
    title: 'Trie Prefix & Word Search',
    topicId: 'trie',
    difficulty: 'Medium',
    companies: ['Google', 'Microsoft', 'Amazon', 'Adobe'],
    statement:
      'Insert n lowercase dictionary words into a Trie, then answer q queries of the form `search word` or `startsWith prefix`, printing YES or NO per query.',
    inputFormat: 'Line 1: n q\nNext n lines: dictionary words\nNext q lines: <op> <arg>',
    outputFormat: 'q lines of YES or NO',
    examples: [
      {
        input: '3 4\napple\napp\napex\nsearch app\nsearch ap\nstartsWith ap\nstartsWith ba',
        output: 'YES\nNO\nYES\nNO',
      },
    ],
    constraints: ['1 <= n, q <= 1000'],
    starterPython: `import sys
lines = sys.stdin.read().strip().splitlines()
n, q = map(int, lines[0].split())
words = lines[1:1+n]

root = {}
for w in words:
    node = root
    for ch in w.strip():
        node = node.setdefault(ch, {})
    node["#"] = True

for line in lines[1+n:1+n+q]:
    op, arg = line.split()
    node = root
    ok = True
    for ch in arg:
        if ch not in node:
            ok = False
            break
        node = node[ch]
    if op == "search":
        print("YES" if (ok and "#" in node) else "NO")
    else:
        print("YES" if ok else "NO")
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int q = sc.nextInt();
        HashSet<String> exact = new HashSet<>();
        HashSet<String> prefs = new HashSet<>();
        for (int i = 0; i < n; i++) {
            String w = sc.next();
            exact.add(w);
            for (int len = 1; len <= w.length(); len++) {
                prefs.add(w.substring(0, len));
            }
        }
        for (int i = 0; i < q; i++) {
            String op = sc.next();
            String arg = sc.next();
            if (op.equals("search")) {
                System.out.println(exact.contains(arg) ? "YES" : "NO");
            } else {
                System.out.println(prefs.contains(arg) ? "YES" : "NO");
            }
        }
    }
}`,
    solutionPython: `import sys
lines = sys.stdin.read().strip().splitlines()
n, q = map(int, lines[0].split())
words = lines[1:1+n]
root = {}
for w in words:
    node = root
    for ch in w.strip():
        node = node.setdefault(ch, {})
    node["#"] = True
for line in lines[1+n:1+n+q]:
    op, arg = line.split()
    node = root
    ok = True
    for ch in arg:
        if ch not in node:
            ok = False; break
        node = node[ch]
    print("YES" if (ok and (op != "search" or "#" in node)) else "NO")`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int q = sc.nextInt();
        HashSet<String> exact = new HashSet<>();
        HashSet<String> prefs = new HashSet<>();
        for (int i = 0; i < n; i++) {
            String w = sc.next();
            exact.add(w);
            for (int len = 1; len <= w.length(); len++) {
                prefs.add(w.substring(0, len));
            }
        }
        for (int i = 0; i < q; i++) {
            String op = sc.next();
            String arg = sc.next();
            if (op.equals("search")) {
                System.out.println(exact.contains(arg) ? "YES" : "NO");
            } else {
                System.out.println(prefs.contains(arg) ? "YES" : "NO");
            }
        }
    }
}`,
    solutionExplanation:
      'Traverse character edges from the Trie root; startsWith returns true if the full prefix path exists, while search additionally requires the terminal end-of-word flag.',
    timeComplexity: 'O(L) per query',
    spaceComplexity: 'O(total characters)',
    testCases: [
      {
        label: 'Search vs prefix',
        stdin: '3 4\napple\napp\napex\nsearch app\nsearch ap\nstartsWith ap\nstartsWith ba',
        expectedOutput: 'YES\nNO\nYES\nNO',
      },
      {
        label: 'Exact match absent',
        stdin: '2 3\ncode\ncoder\nsearch cod\nstartsWith code\nsearch coder',
        expectedOutput: 'NO\nYES\nYES',
      },
    ],
  },
  {
    id: 'ch-nqueens',
    title: 'N-Queens Solution Counter',
    topicId: 'recursion',
    difficulty: 'Hard',
    companies: ['Google', 'Meta', 'Microsoft', 'Amazon'],
    statement:
      'Given an integer N (1 <= N <= 9), compute and print the total number of distinct valid placements of N queens on an N×N chessboard such that no two queens attack each other.',
    inputFormat: 'Single integer N',
    outputFormat: 'Single integer: number of distinct solutions',
    examples: [
      { input: '4', output: '2' },
      { input: '8', output: '92' },
    ],
    constraints: ['1 <= N <= 9'],
    starterPython: `import sys
n = int(sys.stdin.read().strip())

cols, d1, d2 = set(), set(), set()
def backtrack(r):
    if r == n:
        return 1
    total = 0
    for c in range(n):
        if c in cols or (r - c) in d1 or (r + c) in d2:
            continue
        cols.add(c); d1.add(r - c); d2.add(r + c)
        total += backtrack(r + 1)
        cols.remove(c); d1.remove(r - c); d2.remove(r + c)
    return total

print(backtrack(0))
`,
    starterJava: `import java.util.*;

public class Main {
    static int solve(int r, int n, boolean[] cols, boolean[] d1, boolean[] d2) {
        if (r == n) return 1;
        int total = 0;
        for (int c = 0; c < n; c++) {
            int id1 = r - c + n;
            int id2 = r + c;
            if (cols[c] || d1[id1] || d2[id2]) continue;
            cols[c] = true; d1[id1] = true; d2[id2] = true;
            total += solve(r + 1, n, cols, d1, d2);
            cols[c] = false; d1[id1] = false; d2[id2] = false;
        }
        return total;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        boolean[] cols = new boolean[n];
        boolean[] d1 = new boolean[2 * n + 1];
        boolean[] d2 = new boolean[2 * n + 1];
        System.out.println(solve(0, n, cols, d1, d2));
    }
}`,
    solutionPython: `import sys
n = int(sys.stdin.read().strip())
cols, d1, d2 = set(), set(), set()
def backtrack(r):
    if r == n: return 1
    total = 0
    for c in range(n):
        if c in cols or (r - c) in d1 or (r + c) in d2: continue
        cols.add(c); d1.add(r - c); d2.add(r + c)
        total += backtrack(r + 1)
        cols.remove(c); d1.remove(r - c); d2.remove(r + c)
    return total
print(backtrack(0))`,
    solutionJava: `import java.util.*;

public class Main {
    static int solve(int r, int n, boolean[] cols, boolean[] d1, boolean[] d2) {
        if (r == n) return 1;
        int total = 0;
        for (int c = 0; c < n; c++) {
            int id1 = r - c + n;
            int id2 = r + c;
            if (cols[c] || d1[id1] || d2[id2]) continue;
            cols[c] = true; d1[id1] = true; d2[id2] = true;
            total += solve(r + 1, n, cols, d1, d2);
            cols[c] = false; d1[id1] = false; d2[id2] = false;
        }
        return total;
    }
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        System.out.println(solve(0, n, new boolean[n], new boolean[2 * n + 1], new boolean[2 * n + 1]));
    }
}`,
    solutionExplanation:
      'Place one queen per row while tracking occupied columns, main diagonals (r - c), and anti-diagonals (r + c) in O(1) boolean arrays.',
    timeComplexity: 'O(N!)',
    spaceComplexity: 'O(N)',
    testCases: [
      { label: '4-Queens', stdin: '4', expectedOutput: '2' },
      { label: '5-Queens', stdin: '5', expectedOutput: '10' },
      { label: '8-Queens', stdin: '8', expectedOutput: '92' },
    ],
  },
  {
    id: 'ch-coin-change',
    title: 'Coin Change Minimum Coins',
    topicId: 'dp-greedy',
    difficulty: 'Medium',
    companies: ['Google', 'Amazon', 'Microsoft', 'Flipkart'],
    statement:
      'Given n coin denominations and a target amount, compute the fewest coins required to make up that amount. If impossible, print -1.',
    inputFormat: 'Line 1: n amount\nLine 2: n coin denominations',
    outputFormat: 'Single integer: minimum coins or -1',
    examples: [
      { input: '3 11\n1 2 5', output: '3', note: '5 + 5 + 1 = 11' },
      { input: '3 6\n1 3 4', output: '2', note: '3 + 3 beats greedy 4 + 1 + 1' },
    ],
    constraints: ['1 <= n <= 20', '0 <= amount <= 10^4'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, amount = data[0], data[1]
coins = data[2:2+n]

INF = amount + 1
dp = [INF] * (amount + 1)
dp[0] = 0
for a in range(1, amount + 1):
    for c in coins:
        if a >= c and dp[a - c] + 1 < dp[a]:
            dp[a] = dp[a - c] + 1
print(-1 if dp[amount] == INF else dp[amount])
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int amount = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();

        int inf = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, inf);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (a >= c && dp[a - c] + 1 < dp[a]) {
                    dp[a] = dp[a - c] + 1;
                }
            }
        }
        System.out.println(dp[amount] >= inf ? -1 : dp[amount]);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, amount = data[0], data[1]
coins = data[2:2+n]
INF = amount + 1
dp = [INF] * (amount + 1)
dp[0] = 0
for a in range(1, amount + 1):
    for c in coins:
        if a >= c and dp[a - c] + 1 < dp[a]:
            dp[a] = dp[a - c] + 1
print(-1 if dp[amount] == INF else dp[amount])`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int amount = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();
        int inf = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, inf);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (a >= c && dp[a - c] + 1 < dp[a]) {
                    dp[a] = dp[a - c] + 1;
                }
            }
        }
        System.out.println(dp[amount] >= inf ? -1 : dp[amount]);
    }
}`,
    solutionExplanation:
      'Define dp[a] as min coins to reach sum a, initialized to INF except dp[0] = 0. Transition: dp[a] = min(dp[a], 1 + dp[a - coin]).',
    timeComplexity: 'O(n · amount)',
    spaceComplexity: 'O(amount)',
    testCases: [
      { label: 'Non-greedy optimal', stdin: '3 6\n1 3 4', expectedOutput: '2' },
      { label: 'Standard US coins', stdin: '3 11\n1 2 5', expectedOutput: '3' },
      { label: 'Impossible target', stdin: '2 5\n2 4', expectedOutput: '-1' },
    ],
  },
  {
    id: 'ch-knapsack',
    title: '0/1 Knapsack Maximum Value',
    topicId: 'dp-greedy',
    difficulty: 'Hard',
    companies: ['Amazon', 'Google', 'Adobe', 'Microsoft'],
    statement:
      'Given n items with weights wt[i] and values val[i], and knapsack capacity W, find the maximum total value achievable without exceeding capacity W (each item used at most once).',
    inputFormat: 'Line 1: n W\nLine 2: n weights\nLine 3: n values',
    outputFormat: 'Single integer: max value',
    examples: [{ input: '3 4\n4 5 1\n1 2 3', output: '3' }],
    constraints: ['1 <= n <= 200', '1 <= W <= 5000'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, W = data[0], data[1]
wt = data[2:2+n]
val = data[2+n:2+2*n]

dp = [0] * (W + 1)
for i in range(n):
    for w in range(W, wt[i] - 1, -1):
        if val[i] + dp[w - wt[i]] > dp[w]:
            dp[w] = val[i] + dp[w - wt[i]]
print(dp[W])
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int W = sc.nextInt();
        int[] wt = new int[n];
        int[] val = new int[n];
        for (int i = 0; i < n; i++) wt[i] = sc.nextInt();
        for (int i = 0; i < n; i++) val[i] = sc.nextInt();

        int[] dp = new int[W + 1];
        for (int i = 0; i < n; i++) {
            for (int w = W; w >= wt[i]; w--) {
                dp[w] = Math.max(dp[w], val[i] + dp[w - wt[i]]);
            }
        }
        System.out.println(dp[W]);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, W = data[0], data[1]
wt = data[2:2+n]
val = data[2+n:2+2*n]
dp = [0] * (W + 1)
for i in range(n):
    for w in range(W, wt[i] - 1, -1):
        dp[w] = max(dp[w], val[i] + dp[w - wt[i]])
print(dp[W])`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int W = sc.nextInt();
        int[] wt = new int[n];
        int[] val = new int[n];
        for (int i = 0; i < n; i++) wt[i] = sc.nextInt();
        for (int i = 0; i < n; i++) val[i] = sc.nextInt();
        int[] dp = new int[W + 1];
        for (int i = 0; i < n; i++) {
            for (int w = W; w >= wt[i]; w--) {
                dp[w] = Math.max(dp[w], val[i] + dp[w - wt[i]]);
            }
        }
        System.out.println(dp[W]);
    }
}`,
    solutionExplanation:
      'Space-optimized 1D DP sweeps capacity backward from W down to wt[i] so each item contributes at most once.',
    timeComplexity: 'O(n · W)',
    spaceComplexity: 'O(W)',
    testCases: [
      { label: 'Classic trade-off', stdin: '3 7\n1 3 4\n15 50 60', expectedOutput: '110' },
      { label: 'Tight fit', stdin: '3 4\n4 5 1\n1 2 3', expectedOutput: '3' },
    ],
  },
  {
    id: 'ch-activity',
    title: 'Activity Selection (Greedy)',
    topicId: 'dp-greedy',
    difficulty: 'Easy',
    companies: ['Flipkart', 'Amazon', 'TCS', 'Infosys'],
    statement:
      'Given n intervals [start_i, end_i], find the maximum number of non-overlapping activities you can schedule (touching boundaries start >= prevEnd are allowed).',
    inputFormat: 'Line 1: n\nNext n lines: start end',
    outputFormat: 'Single integer: maximum compatible activities',
    examples: [{ input: '6\n1 2\n3 4\n0 6\n5 7\n8 9\n5 9', output: '4' }],
    constraints: ['1 <= n <= 10^4'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
acts = []
idx = 1
for _ in range(n):
    acts.append((data[idx], data[idx+1]))
    idx += 2

acts.sort(key=lambda x: x[1])
count = 0
last_end = -10**18
for s, e in acts:
    if s >= last_end:
        count += 1
        last_end = e
print(count)
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] starts = new int[n];
        int[] ends = new int[n];
        for (int i = 0; i < n; i++) {
            starts[i] = sc.nextInt();
            ends[i] = sc.nextInt();
        }
        // Sort by end time using simple index selection/insertion for compatibility
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (ends[j] < ends[i]) {
                    int te = ends[i]; ends[i] = ends[j]; ends[j] = te;
                    int ts = starts[i]; starts[i] = starts[j]; starts[j] = ts;
                }
            }
        }
        int count = 0;
        int lastEnd = -1000000000;
        for (int i = 0; i < n; i++) {
            if (starts[i] >= lastEnd) {
                count++;
                lastEnd = ends[i];
            }
        }
        System.out.println(count);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
acts = [(data[1 + 2*i], data[2 + 2*i]) for i in range(n)]
acts.sort(key=lambda x: x[1])
count, last_end = 0, -10**18
for s, e in acts:
    if s >= last_end:
        count += 1
        last_end = e
print(count)`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] starts = new int[n];
        int[] ends = new int[n];
        for (int i = 0; i < n; i++) {
            starts[i] = sc.nextInt();
            ends[i] = sc.nextInt();
        }
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (ends[j] < ends[i]) {
                    int te = ends[i]; ends[i] = ends[j]; ends[j] = te;
                    int ts = starts[i]; starts[i] = starts[j]; starts[j] = ts;
                }
            }
        }
        int count = 0;
        int lastEnd = -1000000000;
        for (int i = 0; i < n; i++) {
            if (starts[i] >= lastEnd) {
                count++;
                lastEnd = ends[i];
            }
        }
        System.out.println(count);
    }
}`,
    solutionExplanation:
      'Sort all activities ascending by end time and greedily take every interval whose start >= lastEnd.',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Classic CLRS intervals', stdin: '6\n1 2\n3 4\n0 6\n5 7\n8 9\n5 9', expectedOutput: '4' },
      { label: 'All overlapping', stdin: '3\n1 10\n2 9\n3 8', expectedOutput: '1' },
    ],
  },
  {
    id: 'ch-subarray-sum-k',
    title: 'Subarray Sum Equals K (Prefix Map)',
    topicId: 'hashing',
    difficulty: 'Hard',
    companies: ['Meta', 'Google', 'Microsoft', 'Amazon'],
    statement:
      'Given an array of integers nums (which may include negative values and zeros) and an integer k, return the total number of continuous subarrays whose sum equals k.',
    inputFormat: 'Line 1: n k\nLine 2: n integers',
    outputFormat: 'Single integer: count of subarrays',
    examples: [
      { input: '3 2\n1 1 1', output: '2' },
      { input: '5 0\n1 -1 1 -1 0', output: '7' },
    ],
    constraints: ['1 <= n <= 10^4', '-1000 <= nums[i] <= 1000'],
    starterPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
nums = data[2:2+n]

freq = {0: 1}
pref = 0
ans = 0
for x in nums:
    pref += x
    ans += freq.get(pref - k, 0)
    freq[pref] = freq.get(pref, 0) + 1
print(ans)
`,
    starterJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        HashMap<Integer, Integer> freq = new HashMap<>();
        freq.put(0, 1);
        int pref = 0;
        int ans = 0;
        for (int i = 0; i < n; i++) {
            pref += sc.nextInt();
            ans += freq.getOrDefault(pref - k, 0);
            freq.put(pref, freq.getOrDefault(pref, 0) + 1);
        }
        System.out.println(ans);
    }
}`,
    solutionPython: `import sys
data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
nums = data[2:2+n]
freq = {0: 1}
pref = ans = 0
for x in nums:
    pref += x
    ans += freq.get(pref - k, 0)
    freq[pref] = freq.get(pref, 0) + 1
print(ans)`,
    solutionJava: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        HashMap<Integer, Integer> freq = new HashMap<>();
        freq.put(0, 1);
        int pref = 0;
        int ans = 0;
        for (int i = 0; i < n; i++) {
            pref += sc.nextInt();
            ans += freq.getOrDefault(pref - k, 0);
            freq.put(pref, freq.getOrDefault(pref, 0) + 1);
        }
        System.out.println(ans);
    }
}`,
    solutionExplanation:
      'Store prefix-sum counts starting with {0: 1}. At running sum pref, any earlier prefix equal to (pref - k) forms a valid subarray summing to k.',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    testCases: [
      { label: 'Positive runs', stdin: '3 2\n1 1 1', expectedOutput: '2' },
      { label: 'Negatives & zeros', stdin: '5 0\n1 -1 1 -1 0', expectedOutput: '7' },
    ],
  },
];

export const COMPANY_QUESTIONS: CompanyTrack[] = [
  {
    company: 'Google',
    focus: 'Graphs, Tries, Binary Search on Answer & Hard DP',
    questions: [
      { title: 'Dijkstra Shortest Distances', topicId: 'graphs', difficulty: 'Medium', pattern: 'Priority Queue Relaxation', frequency: 'Very High', challengeId: 'ch-dijkstra' },
      { title: 'Trie Prefix & Word Search', topicId: 'trie', difficulty: 'Medium', pattern: 'Prefix Tree + Backtracking', frequency: 'Very High', challengeId: 'ch-trie-prefix' },
      { title: 'N-Queens Solution Counter', topicId: 'recursion', difficulty: 'Hard', pattern: 'State-Space Pruning', frequency: 'High', challengeId: 'ch-nqueens' },
      { title: 'Subarray Sum Equals K', topicId: 'hashing', difficulty: 'Hard', pattern: 'Prefix-Sum Frequency Map', frequency: 'Very High', challengeId: 'ch-subarray-sum-k' },
    ],
  },
  {
    company: 'Amazon',
    focus: 'Trees, Sliding Window, Priority Queues & Greedy',
    questions: [
      { title: 'K-th Largest Element (Min-Heap)', topicId: 'heap', difficulty: 'Medium', pattern: 'Top-K Min-Heap', frequency: 'Very High', challengeId: 'ch-kth-largest' },
      { title: '0/1 Knapsack Maximum Value', topicId: 'dp-greedy', difficulty: 'Hard', pattern: '1D Rolling DP', frequency: 'High', challengeId: 'ch-knapsack' },
      { title: 'Maximum Subarray Sum (Kadane)', topicId: 'arrays', difficulty: 'Easy', pattern: 'Linear DP / Kadane', frequency: 'Very High', challengeId: 'ch-kadane' },
      { title: 'Next Greater Element', topicId: 'stack-queue', difficulty: 'Medium', pattern: 'Monotonic Stack', frequency: 'High', challengeId: 'ch-nge' },
    ],
  },
  {
    company: 'Microsoft',
    focus: 'Linked Lists, Binary Search Trees, Recursion & Clean Code',
    questions: [
      { title: 'K-th Smallest in BST', topicId: 'trees', difficulty: 'Medium', pattern: 'Inorder Traversal', frequency: 'Very High', challengeId: 'ch-bst-kth' },
      { title: 'K-th Element From End & Reversal', topicId: 'linked-list', difficulty: 'Easy', pattern: 'Two Pointers / 3-Pointer Flip', frequency: 'Core', challengeId: 'ch-kth-from-end' },
      { title: 'Balanced Brackets Validator', topicId: 'stack-queue', difficulty: 'Easy', pattern: 'LIFO Stack', frequency: 'Very High', challengeId: 'ch-valid-parens' },
      { title: 'Coin Change Minimum Coins', topicId: 'dp-greedy', difficulty: 'Medium', pattern: 'Bottom-Up Tabulation', frequency: 'High', challengeId: 'ch-coin-change' },
    ],
  },
  {
    company: 'Meta',
    focus: 'Fast Execution on Arrays, Hashing, Trees & BFS/DFS',
    questions: [
      { title: 'Subarray Sum Equals K', topicId: 'hashing', difficulty: 'Hard', pattern: 'Prefix Map', frequency: 'Very High', challengeId: 'ch-subarray-sum-k' },
      { title: 'Two Sum Indices', topicId: 'hashing', difficulty: 'Easy', pattern: 'HashMap Complement', frequency: 'Core', challengeId: 'ch-two-sum' },
      { title: 'K-th Largest Element (Min-Heap)', topicId: 'heap', difficulty: 'Medium', pattern: 'Quickselect / Min-Heap', frequency: 'Very High', challengeId: 'ch-kth-largest' },
      { title: 'Balanced Brackets Validator', topicId: 'stack-queue', difficulty: 'Easy', pattern: 'Stack Counter / LIFO', frequency: 'High', challengeId: 'ch-valid-parens' },
    ],
  },
  {
    company: 'Flipkart',
    focus: 'Graphs, Monotonic Structures, Greedy & DP Optimization',
    questions: [
      { title: 'Activity Selection (Greedy)', topicId: 'dp-greedy', difficulty: 'Easy', pattern: 'Sort by Finish Time', frequency: 'Core', challengeId: 'ch-activity' },
      { title: 'Next Greater Element', topicId: 'stack-queue', difficulty: 'Medium', pattern: 'Monotonic Stack', frequency: 'Very High', challengeId: 'ch-nge' },
      { title: 'Coin Change Minimum Coins', topicId: 'dp-greedy', difficulty: 'Medium', pattern: '1D DP Table', frequency: 'Very High', challengeId: 'ch-coin-change' },
      { title: 'Maximum Subarray Sum (Kadane)', topicId: 'arrays', difficulty: 'Easy', pattern: 'Kadane Scan', frequency: 'Core', challengeId: 'ch-kadane' },
    ],
  },
  {
    company: 'TCS / Infosys',
    focus: 'Core Fundamentals: Arrays, Searching, Strings & Stacks',
    questions: [
      { title: 'Binary Search First Occurrence', topicId: 'arrays', difficulty: 'Easy', pattern: 'Lower Bound Binary Search', frequency: 'Core', challengeId: 'ch-binary-search' },
      { title: 'K-th Element From End & Reversal', topicId: 'linked-list', difficulty: 'Easy', pattern: 'Pointer Reversal', frequency: 'Core', challengeId: 'ch-kth-from-end' },
      { title: 'Activity Selection (Greedy)', topicId: 'dp-greedy', difficulty: 'Easy', pattern: 'Greedy Intervals', frequency: 'High', challengeId: 'ch-activity' },
      { title: 'Two Sum Indices', topicId: 'hashing', difficulty: 'Easy', pattern: 'HashMap Complement', frequency: 'Core', challengeId: 'ch-two-sum' },
    ],
  },
  {
    company: 'Wipro',
    focus: 'Arrays, Bitwise/Strings, Recursion & Linked Lists',
    questions: [
      { title: 'Maximum Subarray Sum (Kadane)', topicId: 'arrays', difficulty: 'Easy', pattern: 'Linear Prefix Scan', frequency: 'Core', challengeId: 'ch-kadane' },
      { title: 'Balanced Brackets Validator', topicId: 'stack-queue', difficulty: 'Easy', pattern: 'Stack Matching', frequency: 'Very High', challengeId: 'ch-valid-parens' },
      { title: 'Binary Search First Occurrence', topicId: 'arrays', difficulty: 'Easy', pattern: 'Sorted Index Search', frequency: 'High', challengeId: 'ch-binary-search' },
      { title: 'K-th Element From End & Reversal', topicId: 'linked-list', difficulty: 'Easy', pattern: 'Fast/Slow Pointers', frequency: 'High', challengeId: 'ch-kth-from-end' },
    ],
  },
  {
    company: 'Accenture',
    focus: 'Problem Solving, HashMaps, Greedy & Core CS',
    questions: [
      { title: 'Two Sum Indices', topicId: 'hashing', difficulty: 'Easy', pattern: 'HashMap Lookup', frequency: 'Very High', challengeId: 'ch-two-sum' },
      { title: 'Activity Selection (Greedy)', topicId: 'dp-greedy', difficulty: 'Easy', pattern: 'Interval Scheduling', frequency: 'High', challengeId: 'ch-activity' },
      { title: 'Next Greater Element', topicId: 'stack-queue', difficulty: 'Medium', pattern: 'Monotonic Stack', frequency: 'High', challengeId: 'ch-nge' },
      { title: 'Coin Change Minimum Coins', topicId: 'dp-greedy', difficulty: 'Medium', pattern: '1D Dynamic Programming', frequency: 'High', challengeId: 'ch-coin-change' },
    ],
  },
  {
    company: 'Cognizant',
    focus: 'GenC / GenC Next: Strings, Stacks, Trees & SQL',
    questions: [
      { title: 'Balanced Brackets Validator', topicId: 'stack-queue', difficulty: 'Easy', pattern: 'LIFO Stack', frequency: 'Core', challengeId: 'ch-valid-parens' },
      { title: 'K-th Smallest in BST', topicId: 'trees', difficulty: 'Medium', pattern: 'Inorder Traversal', frequency: 'High', challengeId: 'ch-bst-kth' },
      { title: 'Maximum Subarray Sum (Kadane)', topicId: 'arrays', difficulty: 'Easy', pattern: 'Kadane DP', frequency: 'Core', challengeId: 'ch-kadane' },
      { title: 'Trie Prefix & Word Search', topicId: 'trie', difficulty: 'Medium', pattern: 'Prefix Trie', frequency: 'High', challengeId: 'ch-trie-prefix' },
    ],
  },
  {
    company: 'Capgemini',
    focus: 'Coding + Pseudo-Code, Sorting, Hashing & Trees',
    questions: [
      { title: 'Binary Search First Occurrence', topicId: 'arrays', difficulty: 'Easy', pattern: 'Binary Search', frequency: 'Core', challengeId: 'ch-binary-search' },
      { title: 'Two Sum Indices', topicId: 'hashing', difficulty: 'Easy', pattern: 'Frequency / Index Map', frequency: 'Core', challengeId: 'ch-two-sum' },
      { title: 'K-th Largest Element (Min-Heap)', topicId: 'heap', difficulty: 'Medium', pattern: 'Priority Queue', frequency: 'High', challengeId: 'ch-kth-largest' },
      { title: 'K-th Element From End & Reversal', topicId: 'linked-list', difficulty: 'Easy', pattern: 'Pointer Manipulation', frequency: 'High', challengeId: 'ch-kth-from-end' },
    ],
  },
];

export function getDailyChallenge(dateIso = new Date().toISOString().slice(0, 10)): CodingChallenge {
  let hash = 0;
  for (let i = 0; i < dateIso.length; i++) {
    hash = (hash * 31 + dateIso.charCodeAt(i)) >>> 0;
  }
  return CODING_CHALLENGES[hash % CODING_CHALLENGES.length];
}
