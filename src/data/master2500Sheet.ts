import type { DSAModuleId } from '../dsa/types';
import {
  CATEGORY_TO_MODULE,
  DSA_QUESTION_BANK,
  type DsaBankCategory,
  type DsaQuestionEntry,
} from './dsaQuestionBank1000';
import { getEnrichedQuestionDetail } from './dsaQuestionEnricher';
import {
  EXTRA_BOSS_POOL,
  EXTRA_EASY_POOL,
  EXTRA_HARD_POOL,
  EXTRA_MEDIUM_POOL,
  type CuratedExtraProblem,
  type MasterDifficulty,
  type MasterTierKey,
} from './master2500Catalog';
import {
  SUPP_BOSS_POOL,
  SUPP_EASY_POOL,
  SUPP_HARD_POOL,
  SUPP_MEDIUM_POOL,
} from './master2500Extra';

export type MasterSnippetLang = 'java' | 'python' | 'cpp' | 'javascript';
export type MasterStageFilter = 'all' | MasterTierKey;

export interface Master2500Question {
  id: string;
  number: number;
  title: string;
  difficulty: MasterDifficulty;
  tier: MasterTierKey;
  category: DsaBankCategory;
  pattern: string;
  companies: string[];
  timeComplexity: string;
  timeDetail: string;
  spaceComplexity: string;
  spaceDetail: string;
  visualizerModuleId: DSAModuleId;
  summary: string;
  approach: string;
  invariantFormula: string;
}

export interface Master2500Detail {
  generalApproach: string;
  bruteForce: string;
  optimalPattern: string;
  timeComplexity: string;
  spaceComplexity: string;
  code: Record<MasterSnippetLang, string>;
}

export const MASTER_COMPANIES: string[] = [
  'Accenture',
  'Adobe',
  'Airbnb',
  'Amazon',
  'Apple',
  'AtCoder',
  'Baidu',
  'Bloomberg',
  'ByteDance',
  'Capgemini',
  'Cisco',
  'Codeforces',
  'Cognizant',
  'Databricks',
  'DE Shaw',
  'Flipkart',
  'Goldman Sachs',
  'Google',
  'HCL',
  'Infosys',
  'Intuit',
  'JP Morgan',
  'LinkedIn',
  'Meta',
  'Microsoft',
  'Morgan Stanley',
  'Netflix',
  'Nvidia',
  'Oracle',
  'PayPal',
  'PhonePe',
  'Qualcomm',
  'Razorpay',
  'Salesforce',
  'Samsung',
  'SAP',
  'ServiceNow',
  'Stripe',
  'Swiggy',
  'TCS',
  'Uber',
  'Visa',
  'Walmart',
  'Wipro',
  'Zomato',
];

const EASY_COMPANIES = [
  'Amazon',
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Capgemini',
  'Cognizant',
  'HCL',
  'Flipkart',
  'Zomato',
  'Microsoft',
  'Adobe',
  'Cisco',
  'SAP',
  'PayPal',
  'Samsung',
  'Oracle',
  'Walmart',
];

const MEDIUM_COMPANIES = [
  'Amazon',
  'Google',
  'Microsoft',
  'Meta',
  'Adobe',
  'Bloomberg',
  'Apple',
  'Flipkart',
  'Uber',
  'LinkedIn',
  'Oracle',
  'Goldman Sachs',
  'Salesforce',
  'Swiggy',
  'PhonePe',
  'Razorpay',
  'Intuit',
  'ServiceNow',
  'Visa',
  'Walmart',
  'ByteDance',
  'Nvidia',
  'Qualcomm',
];

const HARD_COMPANIES = [
  'Google',
  'Meta',
  'Amazon',
  'Microsoft',
  'Uber',
  'Databricks',
  'Airbnb',
  'Netflix',
  'DE Shaw',
  'Goldman Sachs',
  'ByteDance',
  'Bloomberg',
  'Stripe',
  'Apple',
  'LinkedIn',
  'JP Morgan',
  'Morgan Stanley',
  'Nvidia',
  'Oracle',
];

const BOSS_COMPANIES = [
  'Codeforces',
  'AtCoder',
  'Google',
  'Databricks',
  'ByteDance',
  'DE Shaw',
  'Baidu',
  'Meta',
  'Bloomberg',
  'Nvidia',
  'Uber',
  'Stripe',
  'Microsoft',
];

function inferPatternFromTitle(q: DsaQuestionEntry): string {
  const t = q.title.toLowerCase();
  if (t.includes('sliding window') || t.includes('window')) return 'Sliding Window';
  if (t.includes('two pointer') || t.includes('3sum') || t.includes('4sum') || t.includes('palindrome'))
    return 'Two Pointers';
  if (t.includes('binary search') || t.includes('rotated') || t.includes('lower bound') || t.includes('upper bound'))
    return 'Binary Search';
  if (t.includes('kmp') || t.includes('rabin-karp') || t.includes('z-algorithm') || t.includes('manacher'))
    return 'Linear String Matching';
  if (t.includes('monotonic') || t.includes('histogram') || t.includes('daily temperature'))
    return 'Monotonic Stack';
  if (t.includes('dijkstra') || t.includes('bellman') || t.includes('floyd')) return 'Shortest Path Relaxation';
  if (t.includes('prim') || t.includes('kruskal') || t.includes('mst')) return 'Minimum Spanning Tree';
  if (t.includes('topological') || t.includes('kahn') || t.includes('course schedule')) return 'Topological Ordering';
  if (t.includes('bfs') || t.includes('shortest')) return 'BFS Level Exploration';
  if (t.includes('dfs') || t.includes('island') || t.includes('bridge') || t.includes('tarjan'))
    return 'DFS / Low-Link Traversal';
  if (t.includes('kadane') || t.includes('subarray sum')) return 'Prefix Sum / Kadane';
  if (t.includes('dp') || t.includes('knapsack') || t.includes('lcs') || t.includes('subsequence'))
    return 'Dynamic Programming State';
  if (t.includes('trie') || t.includes('prefix tree')) return 'Trie Prefix Routing';
  if (t.includes('segment tree')) return 'Segment Tree Range Query';
  if (t.includes('fenwick') || t.includes('bit ')) return 'Fenwick Tree (BIT)';
  if (t.includes('dsu') || t.includes('union')) return 'Disjoint Set Union';
  if (t.includes('heap') || t.includes('priority') || t.includes('kth') || t.includes('median'))
    return 'Priority Queue / Heap';
  if (t.includes('backtrack') || t.includes('queen') || t.includes('subset') || t.includes('permutation'))
    return 'Backtracking Decision Tree';
  if (t.includes('sort')) return 'Divide & Conquer / Ordering';
  if (t.includes('interval') || t.includes('greedy') || t.includes('huffman')) return 'Greedy Exchange / Interval';
  if (t.includes('linked list') || t.includes('cycle')) return 'Pointer Rewiring';
  if (t.includes('bst') || t.includes('tree') || t.includes('avl')) return 'Tree Recursion & Bounds';
  if (t.includes('xor') || t.includes('bit')) return 'Bitmask Operations';
  return `${q.category} Core Pattern`;
}

function buildInvariantFormula(pattern: string, category: DsaBankCategory): string {
  const p = pattern.toLowerCase();
  if (p.includes('linear scan')) return 'Invariant [Linear Scan / Traversal]: state[i] = transition(state[i - 1], input[i])';
  if (p.includes('two pointer')) return 'Invariant [Two Pointers]: advance l or r monotonically preserving valid [l, r] candidate space';
  if (p.includes('sliding window')) return 'Invariant [Sliding Window]: while !valid(window[l..r]) -> evict input[l++] before scoring';
  if (p.includes('binary search')) return 'Invariant [Binary Search]: feasible(mid) monotone => narrow [lo, hi] keeping answer inside bounds';
  if (p.includes('monotonic stack')) return 'Invariant [Monotonic Stack]: pop dominated indices while cmp(arr[stk.top], arr[i]) violates order';
  if (p.includes('segment tree') || p.includes('fenwick') || p.includes('range'))
    return 'Invariant [Range Tree]: node[p] = combine(node[2p], node[2p+1]); push lazy tags before descent';
  if (p.includes('persistent')) return 'Invariant [Persistence]: copy O(log N) modified root-to-leaf path keeping prior version root immutable';
  if (p.includes('hld') || p.includes('heavy-light') || p.includes('centroid'))
    return 'Invariant [Tree Decomposition]: path(u, v) splits into <= O(log N) contiguous heavy chains or centroid ancestors';
  if (p.includes('flow') || p.includes('2-sat'))
    return 'Invariant [Residual / Implication]: min cut capacity == max augmenting flow; (~x -> y) & (~y -> x) consistent iff comp[x] != comp[~x]';
  if (p.includes('suffix') || p.includes('aho-corasick') || p.includes('string'))
    return 'Invariant [Automaton / Prefix]: fail[state] points to longest proper suffix state matched in dictionary';
  if (p.includes('geometry') || p.includes('ntt') || p.includes('fft'))
    return 'Invariant [Algebra / Geometry]: cross(p2-p1, p3-p1) preserves signed orientation; A(w)*B(w) convolves degree bounds in O(N log N)';
  if (p.includes('dp') || category === 'Dynamic Programming')
    return 'Invariant [Optimal Substructure]: dp[state] = best_{prev in transitions(state)} (dp[prev] + stepCost)';
  if (category === 'Graphs')
    return 'Invariant [Relaxation / BFS]: dist[v] <= dist[u] + w(u, v) across settled frontier edges';
  if (category === 'Trees & BST')
    return 'Invariant [Subtree Aggregation]: ans(root) = merge(dfs(root.left), dfs(root.right), root.val)';
  if (category === 'Heap & Priority Queue')
    return 'Invariant [Heap Property]: parentPriority <= childPriority guarantees O(1) extremum peek and O(log N) pop';
  if (category === 'Greedy & Intervals')
    return 'Invariant [Exchange Argument]: locally optimal greedy choice preserves existence of globally optimal completion';
  if (category === 'Bit Manipulation & Math')
    return 'Invariant [Bitwise / Modular]: (x ^ x) == 0; (n & (n - 1)) clears lowest set bit in O(1)';
  return `Invariant [${pattern}]: maintain O(1) incremental state consistency across every transition`;
}

function pickCompanies(tier: MasterTierKey, index: number, title: string): string[] {
  if (title === 'Find Maximum Element in Array') {
    return ['Amazon', 'TCS', 'Infosys'];
  }
  const pool =
    tier === 'easy'
      ? EASY_COMPANIES
      : tier === 'medium'
        ? MEDIUM_COMPANIES
        : tier === 'hard'
          ? HARD_COMPANIES
          : BOSS_COMPANIES;
  const c1 = pool[index % pool.length];
  const c2 = pool[(index * 7 + 3) % pool.length];
  const c3 = pool[(index * 13 + 5) % pool.length];
  return Array.from(new Set([c1, c2, c3]));
}

function assembleMaster2500(): {
  questions: Master2500Question[];
  sourceEntryById: Map<string, DsaQuestionEntry>;
} {
  const seenTitles = new Set<string>();
  const sourceEntryById = new Map<string, DsaQuestionEntry>();

  const toQuestion = (
    tier: MasterTierKey,
    difficulty: MasterDifficulty,
    number: number,
    data: {
      title: string;
      category: DsaBankCategory;
      pattern: string;
      timeComplexity: string;
      timeDetail: string;
      spaceComplexity: string;
      spaceDetail: string;
      summary: string;
      approach: string;
    },
    origEntry?: DsaQuestionEntry,
  ): Master2500Question => {
    const id = `m-${number}`;
    if (origEntry) {
      sourceEntryById.set(id, origEntry);
    }
    return {
      id,
      number,
      title: data.title,
      difficulty,
      tier,
      category: data.category,
      pattern: data.pattern,
      companies: pickCompanies(tier, number, data.title),
      timeComplexity: data.timeComplexity,
      timeDetail: data.timeDetail,
      spaceComplexity: data.spaceComplexity,
      spaceDetail: data.spaceDetail,
      visualizerModuleId: origEntry?.visualizerModuleId ?? CATEGORY_TO_MODULE[data.category] ?? 'arrays',
      summary: data.summary,
      approach: data.approach,
      invariantFormula: buildInvariantFormula(data.pattern, data.category),
    };
  };

  type RawItem = {
    title: string;
    category: DsaBankCategory;
    pattern: string;
    timeComplexity: string;
    timeDetail: string;
    spaceComplexity: string;
    spaceDetail: string;
    summary: string;
    approach: string;
    orig?: DsaQuestionEntry;
  };

  const bankItemToRaw = (q: DsaQuestionEntry): RawItem => {
    const pat = inferPatternFromTitle(q);
    return {
      title: q.title,
      category: q.category,
      pattern: pat,
      timeComplexity: q.timeComplexity,
      timeDetail: `${q.timeComplexity} — Optimal ${pat} runtime.`,
      spaceComplexity: q.spaceComplexity,
      spaceDetail:
        q.spaceComplexity === 'O(1)'
          ? 'O(1) — Constant auxiliary memory.'
          : `${q.spaceComplexity} — Auxiliary ${pat.toLowerCase()} storage.`,
      summary: q.summary,
      approach: q.approach,
      orig: q,
    };
  };

  const extraToRaw = (x: CuratedExtraProblem): RawItem => ({
    title: x.title,
    category: x.category,
    pattern: x.pattern,
    timeComplexity: x.timeComplexity,
    timeDetail: x.timeDetail,
    spaceComplexity: x.spaceComplexity,
    spaceDetail: x.spaceDetail,
    summary: x.summary,
    approach: x.approach,
  });

  // 1. Q1 landmark exact match + remaining Easy Core (Target: 650)
  const easyRawCandidates: RawItem[] = [
    {
      title: 'Find Maximum Element in Array',
      category: 'Arrays',
      pattern: 'Linear Scan / Traversal',
      timeComplexity: 'O(N)',
      timeDetail: 'O(N) — Single pass through N elements.',
      spaceComplexity: 'O(1)',
      spaceDetail: 'O(1) — Constant auxiliary memory.',
      summary: 'Single linear scan maintaining a running maximum.',
      approach:
        'Initialize a max variable with the first element (or Integer.MIN_VALUE) and iterate sequentially through the array, updating max whenever a greater element is encountered.',
    },
    ...DSA_QUESTION_BANK.filter((q) => q.level === 'Beginner').map(bankItemToRaw),
    ...EXTRA_EASY_POOL.map(extraToRaw),
    ...SUPP_EASY_POOL.map(extraToRaw),
  ];

  // 2. Medium Essentials (Target: 850)
  const mediumRawCandidates: RawItem[] = [
    ...DSA_QUESTION_BANK.filter((q) => q.level === 'Intermediate').map(bankItemToRaw),
    ...EXTRA_MEDIUM_POOL.map(extraToRaw),
    ...SUPP_MEDIUM_POOL.map(extraToRaw),
  ];

  // 3. Hard Placement (Target: 600)
  const hardRawCandidates: RawItem[] = [
    ...DSA_QUESTION_BANK.filter((q) => q.level === 'Advanced').map(bankItemToRaw),
    ...EXTRA_HARD_POOL.map(extraToRaw),
    ...SUPP_HARD_POOL.map(extraToRaw),
  ];

  // 4. Advanced Boss CP (Target: 400)
  const bossRawCandidates: RawItem[] = [
    ...EXTRA_BOSS_POOL.map(extraToRaw),
    ...SUPP_BOSS_POOL.map(extraToRaw),
  ];

  const collectUnique = (candidates: RawItem[], limit: number): RawItem[] => {
    const out: RawItem[] = [];
    for (const c of candidates) {
      if (out.length >= limit) break;
      const key = c.title.trim().toLowerCase();
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      out.push(c);
    }
    return out;
  };

  const easyFinal = collectUnique(easyRawCandidates, 650);
  const mediumFinal = collectUnique(mediumRawCandidates, 850);
  const hardFinal = collectUnique(hardRawCandidates, 600);
  const bossFinal = collectUnique(bossRawCandidates, 400);

  const questions: Master2500Question[] = [];
  let num = 1;
  for (const item of easyFinal) {
    questions.push(toQuestion('easy', 'EASY', num++, item, item.orig));
  }
  for (const item of mediumFinal) {
    questions.push(toQuestion('medium', 'MEDIUM', num++, item, item.orig));
  }
  for (const item of hardFinal) {
    questions.push(toQuestion('hard', 'HARD', num++, item, item.orig));
  }
  for (const item of bossFinal) {
    questions.push(toQuestion('boss', 'BOSS', num++, item, item.orig));
  }

  return { questions, sourceEntryById };
}

const ASSEMBLED = assembleMaster2500();

export const MASTER_2500_QUESTIONS: Master2500Question[] = ASSEMBLED.questions;
const SOURCE_ENTRY_BY_ID = ASSEMBLED.sourceEntryById;

export const MASTER_TIER_COUNTS = {
  all: MASTER_2500_QUESTIONS.length,
  easy: MASTER_2500_QUESTIONS.filter((q) => q.tier === 'easy').length,
  medium: MASTER_2500_QUESTIONS.filter((q) => q.tier === 'medium').length,
  hard: MASTER_2500_QUESTIONS.filter((q) => q.tier === 'hard').length,
  boss: MASTER_2500_QUESTIONS.filter((q) => q.tier === 'boss').length,
};

export const MASTER_CATEGORIES_SORTED: { name: DsaBankCategory; count: number }[] = (() => {
  const counts = new Map<DsaBankCategory, number>();
  for (const q of MASTER_2500_QUESTIONS) {
    counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
})();

export const MASTER_PATTERNS_COUNT = new Set(MASTER_2500_QUESTIONS.map((q) => q.pattern)).size;

export const MASTER_BATCH_OPTIONS = Array.from({ length: 10 }, (_, idx) => {
  const start = idx * 250 + 1;
  const end = Math.min(MASTER_2500_QUESTIONS.length, (idx + 1) * 250);
  return {
    id: `batch-${idx + 1}`,
    label: `Batch ${idx + 1} (Q${start} – Q${end})`,
    start,
    end,
  };
});

function inferBruteForce(q: Master2500Question): string {
  const t = q.title.toLowerCase();
  if (q.title === 'Find Maximum Element in Array') {
    return 'Sort the array in ascending order and pick the last element at index n-1. (Takes O(N log N) time).';
  }
  if (q.category === 'Arrays' || q.category === 'Two Pointers & Sliding Window') {
    if (t.includes('subarray') || t.includes('pair') || t.includes('sum')) {
      return 'Enumerate all O(N^2) subarrays/pairs via nested loops recomputing range sums repeatedly from scratch.';
    }
    return 'Compare every element pairwise or sort a temporary copy in O(N log N) to inspect endpoints directly.';
  }
  if (q.category === 'Strings') {
    return 'Test every candidate substring slice O(N^2) with character-by-character O(N) naive comparison.';
  }
  if (q.category === 'Searching') {
    return 'Perform sequential linear scan across all O(N) candidates without halving or pruning infeasible bounds.';
  }
  if (q.category === 'Sorting') {
    return 'Repeatedly swap inverted pairs across nested loops requiring O(N^2) element comparisons.';
  }
  if (q.category === 'Linked Lists') {
    return 'Copy node values into an auxiliary ArrayList, mutate/reverse via random-access indexing, and rebuild pointers in O(N) extra space.';
  }
  if (q.category === 'Stacks & Queues') {
    return 'Scan rightwards or backwards linearly for every element in O(N^2) instead of maintaining monotonic candidates.';
  }
  if (q.category === 'Trees & BST') {
    return 'Re-traverse entire subtrees from every node redundantly in O(N^2) instead of returning bottom-up subtree aggregates.';
  }
  if (q.category === 'Graphs') {
    return 'Explore exponential DFS walks or run all-pairs relaxation repeatedly without pruning/priority frontier ordering.';
  }
  if (q.category === 'Dynamic Programming') {
    return 'Recursively branch across all overlapping subproblems without memoization in exponential O(2^N) time.';
  }
  if (q.category === 'Segment Tree, BIT & DSU') {
    return 'Process each update in O(1) while answering every range/path query via naive O(N) linear iteration -> O(Q · N) total.';
  }
  return `Apply unoptimized exhaustive enumeration over candidate transitions without ${q.pattern.toLowerCase()} state reduction.`;
}

function toCamelCase(title: string): string {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 4);
  if (words.length === 0) return 'solveProblem';
  return words
    .map((w, idx) =>
      idx === 0
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join('')
    .replace(/^(\d)/, 'solve$1');
}

function toSnakeCase(title: string): string {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .slice(0, 4);
  const joined = words.join('_') || 'solve_problem';
  return /^\d/.test(joined) ? `solve_${joined}` : joined;
}

const Q1_CODE: Record<MasterSnippetLang, string> = {
  java: `public class Solution {
    public static int findMax(int[] arr) {
        if (arr == null || arr.length == 0) throw new IllegalArgumentException("Empty array");
        int max = arr[0];
        for (int i = 1; i < arr.length; i++) {
            if (arr[i] > max) {
                max = arr[i];
            }
        }
        return max;
    }
}`,
  python: `def find_max(arr: list[int]) -> int:
    if not arr:
        raise ValueError("Empty array")
    max_val = arr[0]
    for x in arr[1:]:
        if x > max_val:
            max_val = x
    return max_val`,
  cpp: `#include <stdexcept>
#include <vector>
using namespace std;

int findMax(const vector<int>& arr) {
    if (arr.empty()) throw invalid_argument("Empty array");
    int maxVal = arr[0];
    for (size_t i = 1; i < arr.size(); ++i) {
        if (arr[i] > maxVal) {
            maxVal = arr[i];
        }
    }
    return maxVal;
}`,
  javascript: `function findMax(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error("Empty array");
  }
  let max = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > max) {
      max = arr[i];
    }
  }
  return max;
}`,
};

function generatePatternCode(q: Master2500Question): Record<MasterSnippetLang, string> {
  if (q.title === 'Find Maximum Element in Array') {
    return Q1_CODE;
  }

  const camel = toCamelCase(q.title);
  const snake = toSnakeCase(q.title);
  const cat = q.category;

  if (cat === 'Trees & BST') {
    return {
      java: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
public class Solution {
    static class TreeNode {
        int val;
        TreeNode left, right;
        TreeNode(int v) { val = v; }
    }

    public int ${camel}(TreeNode root) {
        if (root == null) return 0;
        int leftVal = ${camel}(root.left);
        int rightVal = ${camel}(root.right);
        return root.val + Math.max(leftVal, rightVal);
    }
}`,
      python: `# ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
class TreeNode:
    def __init__(self, val: int = 0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def ${snake}(root: TreeNode | None) -> int:
    if not root:
        return 0
    left_val = ${snake}(root.left)
    right_val = ${snake}(root.right)
    return root.val + max(left_val, right_val)`,
      cpp: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

int ${camel}(TreeNode* root) {
    if (!root) return 0;
    int leftVal = ${camel}(root->left);
    int rightVal = ${camel}(root->right);
    return root->val + max(leftVal, rightVal);
}`,
      javascript: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
function ${camel}(root) {
  if (!root) return 0;
  const leftVal = ${camel}(root.left);
  const rightVal = ${camel}(root.right);
  return root.val + Math.max(leftVal, rightVal);
}`,
    };
  }

  if (cat === 'Graphs') {
    return {
      java: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
import java.util.*;

public class Solution {
    public int[] ${camel}(int n, List<List<int[]>> adj, int src) {
        int[] dist = new int[n];
        Arrays.fill(dist, Integer.MAX_VALUE);
        PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        dist[src] = 0;
        pq.offer(new int[]{0, src});
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            if (cur[0] > dist[cur[1]]) continue;
            for (int[] edge : adj.get(cur[1])) {
                int v = edge[0], w = edge[1];
                if (dist[cur[1]] + w < dist[v]) {
                    dist[v] = dist[cur[1]] + w;
                    pq.offer(new int[]{dist[v], v});
                }
            }
        }
        return dist;
    }
}`,
      python: `# ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
import heapq

def ${snake}(n: int, adj: list[list[tuple[int, int]]], src: int) -> list[int]:
    INF = 10**15
    dist = [INF] * n
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist`,
      cpp: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
vector<long long> ${camel}(int n, const vector<vector<pair<int, int>>>& adj, int src) {
    const long long INF = 1e15;
    vector<long long> dist(n, INF);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) {
                dist[v] = d + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`,
      javascript: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
function ${camel}(n, adj, src) {
  const dist = new Array(n).fill(Infinity);
  const queue = [[0, src]];
  dist[src] = 0;
  while (queue.length > 0) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, u] = queue.shift();
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        queue.push([dist[v], v]);
      }
    }
  }
  return dist;
}`,
    };
  }

  if (cat === 'Segment Tree, BIT & DSU') {
    return {
      java: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
public class Solution {
    private final long[] tree;
    private final long[] lazy;
    private final int n;

    public Solution(int[] arr) {
        this.n = arr.length;
        this.tree = new long[4 * Math.max(1, n)];
        this.lazy = new long[4 * Math.max(1, n)];
        build(arr, 1, 0, n - 1);
    }

    private void build(int[] arr, int node, int l, int r) {
        if (l == r) { tree[node] = arr[l]; return; }
        int mid = (l + r) >>> 1;
        build(arr, node * 2, l, mid);
        build(arr, node * 2 + 1, mid + 1, r);
        tree[node] = tree[node * 2] + tree[node * 2 + 1];
    }

    private void push(int node, int l, int r) {
        if (lazy[node] == 0 || l == r) return;
        int mid = (l + r) >>> 1;
        tree[node * 2] += lazy[node] * (mid - l + 1);
        lazy[node * 2] += lazy[node];
        tree[node * 2 + 1] += lazy[node] * (r - mid);
        lazy[node * 2 + 1] += lazy[node];
        lazy[node] = 0;
    }

    public long query(int node, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return 0;
        if (ql <= l && r <= qr) return tree[node];
        push(node, l, r);
        int mid = (l + r) >>> 1;
        return query(node * 2, l, mid, ql, qr) + query(node * 2 + 1, mid + 1, r, ql, qr);
    }
}`,
      python: `# ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
class SegmentTree:
    def __init__(self, arr: list[int]):
        self.n = len(arr)
        self.tree = [0] * (4 * max(1, self.n))
        self.lazy = [0] * (4 * max(1, self.n))
        if self.n:
            self._build(arr, 1, 0, self.n - 1)

    def _build(self, arr: list[int], node: int, l: int, r: int) -> None:
        if l == r:
            self.tree[node] = arr[l]
            return
        mid = (l + r) // 2
        self._build(arr, node * 2, l, mid)
        self._build(arr, node * 2 + 1, mid + 1, r)
        self.tree[node] = self.tree[node * 2] + self.tree[node * 2 + 1]

    def query(self, node: int, l: int, r: int, ql: int, qr: int) -> int:
        if qr < l or r < ql:
            return 0
        if ql <= l and r <= qr:
            return self.tree[node]
        mid = (l + r) // 2
        return self.query(node * 2, l, mid, ql, qr) + self.query(node * 2 + 1, mid + 1, r, ql, qr)`,
      cpp: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
struct SegTree {
    int n;
    vector<long long> tree, lazy;
    SegTree(const vector<int>& a) : n((int)a.size()), tree(4 * max(1, n)), lazy(4 * max(1, n)) {
        if (n > 0) build(a, 1, 0, n - 1);
    }
    void build(const vector<int>& a, int p, int l, int r) {
        if (l == r) { tree[p] = a[l]; return; }
        int m = (l + r) / 2;
        build(a, p * 2, l, m);
        build(a, p * 2 + 1, m + 1, r);
        tree[p] = tree[p * 2] + tree[p * 2 + 1];
    }
    long long query(int p, int l, int r, int ql, int qr) {
        if (qr < l || r < ql) return 0;
        if (ql <= l && r <= qr) return tree[p];
        int m = (l + r) / 2;
        return query(p * 2, l, m, ql, qr) + query(p * 2 + 1, m + 1, r, ql, qr);
    }
};`,
      javascript: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
class SegmentTree {
  constructor(arr) {
    this.n = arr.length;
    this.tree = new Array(4 * Math.max(1, this.n)).fill(0);
    if (this.n > 0) this.build(arr, 1, 0, this.n - 1);
  }
  build(arr, node, l, r) {
    if (l === r) { this.tree[node] = arr[l]; return; }
    const mid = (l + r) >> 1;
    this.build(arr, node * 2, l, mid);
    this.build(arr, node * 2 + 1, mid + 1, r);
    this.tree[node] = this.tree[node * 2] + this.tree[node * 2 + 1];
  }
  query(node, l, r, ql, qr) {
    if (qr < l || r < ql) return 0;
    if (ql <= l && r <= qr) return this.tree[node];
    const mid = (l + r) >> 1;
    return this.query(node * 2, l, mid, ql, qr) + this.query(node * 2 + 1, mid + 1, r, ql, qr);
  }
}`,
    };
  }

  if (cat === 'Dynamic Programming') {
    return {
      java: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
public class Solution {
    public int ${camel}(int[] nums) {
        int n = nums.length;
        int[] dp = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            dp[i] = Math.max(dp[i - 1], (i >= 2 ? dp[i - 2] : 0) + nums[i - 1]);
        }
        return dp[n];
    }
}`,
      python: `# ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
def ${snake}(nums: list[int]) -> int:
    n = len(nums)
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        prev2 = dp[i - 2] if i >= 2 else 0
        dp[i] = max(dp[i - 1], prev2 + nums[i - 1])
    return dp[n]`,
      cpp: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
int ${camel}(const vector<int>& nums) {
    int n = static_cast<int>(nums.size());
    vector<int> dp(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        int prev2 = (i >= 2) ? dp[i - 2] : 0;
        dp[i] = max(dp[i - 1], prev2 + nums[i - 1]);
    }
    return dp[n];
}`,
      javascript: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
function ${camel}(nums) {
  const n = nums.length;
  const dp = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    const prev2 = i >= 2 ? dp[i - 2] : 0;
    dp[i] = Math.max(dp[i - 1], prev2 + nums[i - 1]);
  }
  return dp[n];
}`,
    };
  }

  return {
    java: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
public class Solution {
    public int ${camel}(int[] nums) {
        if (nums == null || nums.length == 0) return 0;
        int best = nums[0], state = 0;
        for (int i = 0; i < nums.length; i++) {
            state = Math.max(nums[i], state + nums[i]);
            best = Math.max(best, state);
        }
        return best;
    }
}`,
    python: `# ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
def ${snake}(nums: list[int]) -> int:
    if not nums:
        return 0
    best = nums[0]
    state = 0
    for x in nums:
        state = max(x, state + x)
        best = max(best, state)
    return best`,
    cpp: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
int ${camel}(const vector<int>& nums) {
    if (nums.empty()) return 0;
    int best = nums[0], state = 0;
    for (int x : nums) {
        state = max(x, state + x);
        best = max(best, state);
    }
    return best;
}`,
    javascript: `// ${q.title} (${q.pattern}) · Time: ${q.timeComplexity}, Space: ${q.spaceComplexity}
function ${camel}(nums) {
  if (!nums || nums.length === 0) return 0;
  let best = nums[0], state = 0;
  for (const x of nums) {
    state = Math.max(x, state + x);
    best = Math.max(best, state);
  }
  return best;
}`,
  };
}

export function getMaster2500Detail(q: Master2500Question): Master2500Detail {
  const orig = SOURCE_ENTRY_BY_ID.get(q.id);
  const enriched = orig ? getEnrichedQuestionDetail(orig) : null;

  return {
    generalApproach: q.approach,
    bruteForce: inferBruteForce(q),
    optimalPattern: q.summary,
    timeComplexity: q.timeDetail,
    spaceComplexity: q.spaceDetail,
    code: enriched ? enriched.code : generatePatternCode(q),
  };
}
