import type { CodeLanguage } from '../dsa/types';

export interface DebugChallenge {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  language: CodeLanguage;
  buggyCode: string;
  bugLine: number; // 1-indexed
  predictPrompt: string;
  predictOptions: string[];
  correctPredictIndex: number;
  hint: string;
  explanation: string;
  testCases: { stdin: string; expectedOutput: string }[];
}

export const DEBUG_CHALLENGES: DebugChallenge[] = [
  {
    id: 'dbg-binary-search-oob',
    title: 'Off-by-One Binary Search Bug',
    difficulty: 'Easy',
    topic: 'Searching',
    language: 'python',
    buggyCode: `arr = list(map(int, input().split()))
target = int(input())
low, high = 0, len(arr) - 1
ans = -1
while low < high:
    mid = (low + high) // 2
    if arr[mid] == target:
        ans = mid
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print(ans)`,
    bugLine: 5,
    predictPrompt: 'With buggy code, what does input "5 10 15" and target "15" print?',
    predictOptions: ['2', '-1', '1', 'IndexError'],
    correctPredictIndex: 1,
    hint: 'Check what happens when low equals high on the final candidate element.',
    explanation: 'Changing `while low < high:` to `while low <= high:` ensures the single remaining element at low == high is checked.',
    testCases: [
      { stdin: '5 10 15\n15', expectedOutput: '2' },
      { stdin: '4 8 12 20\n4', expectedOutput: '0' },
      { stdin: '7\n7', expectedOutput: '0' },
    ],
  },
  {
    id: 'dbg-kadane-neg',
    title: "Kadane's Algorithm All-Negative Array Bug",
    difficulty: 'Easy',
    topic: 'Arrays / DP',
    language: 'python',
    buggyCode: `nums = list(map(int, input().split()))
best = 0
cur = 0
for x in nums:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)`,
    bugLine: 2,
    predictPrompt: 'With input "-8 -3 -5 -2", what does the buggy code incorrectly output?',
    predictOptions: ['-2', '0', '-3', '-18'],
    correctPredictIndex: 1,
    hint: 'Look at the initial value of best when every array element is negative.',
    explanation: 'Initializing `best = nums[0]` (and `cur = nums[0]` starting loop from `nums[1:]`) handles all-negative arrays properly.',
    testCases: [
      { stdin: '-8 -3 -5 -2', expectedOutput: '-2' },
      { stdin: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
    ],
  },
  {
    id: 'dbg-two-sum-self',
    title: 'Two Sum Reusing Same Element Bug',
    difficulty: 'Easy',
    topic: 'HashMap',
    language: 'python',
    buggyCode: `nums = list(map(int, input().split()))
target = int(input())
pos = {v: i for i, v in enumerate(nums)}
res = "-1 -1"
for i, v in enumerate(nums):
    need = target - v
    if need in pos:
        res = f"{i} {pos[need]}"
        break
print(res)`,
    bugLine: 7,
    predictPrompt: 'On input "3 2 4" and target "6", what buggy output is printed?',
    predictOptions: ['1 2', '0 0', '-1 -1', '0 1'],
    correctPredictIndex: 1,
    hint: 'On i = 0, v = 3 and need = 3. Is pos[3] != 0 checked?',
    explanation: 'Require `if need in pos and pos[need] != i:` (or build the map incrementally in a single pass) so index 0 is never paired with itself.',
    testCases: [
      { stdin: '3 2 4\n6', expectedOutput: '1 2' },
      { stdin: '3 3\n6', expectedOutput: '0 1' },
    ],
  },
  {
    id: 'dbg-recursion-base',
    title: 'Missing Base Case in Power Recursion',
    difficulty: 'Easy',
    topic: 'Recursion',
    language: 'java',
    buggyCode: `import java.util.*;

public class Main {
    static int power(int x, int n) {
        if (n == 1) return x;
        return x * power(x, n - 1);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int x = sc.nextInt();
        int n = sc.nextInt();
        System.out.println(power(x, n));
    }
}`,
    bugLine: 5,
    predictPrompt: 'What happens when input is "5 0" (5^0)?',
    predictOptions: ['Prints 1', 'Prints 5', 'Infinite recursion / StackOverflow', 'Prints 0'],
    correctPredictIndex: 2,
    hint: 'What if the exponent n starts at 0?',
    explanation: 'When n == 0, `n - 1` becomes -1, -2, ... infinitely! Use `if (n == 0) return 1;` as the base case.',
    testCases: [
      { stdin: '5 0', expectedOutput: '1' },
      { stdin: '2 5', expectedOutput: '32' },
    ],
  },
  {
    id: 'dbg-sliding-window',
    title: 'Fixed Sliding Window Boundary Bug',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    language: 'java',
    buggyCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int k = sc.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextInt();
        int sum = 0;
        for (int i = 0; i < k; i++) sum += a[i];
        int best = sum;
        for (int i = k; i < n - 1; i++) {
            sum += a[i] - a[i - k];
            best = Math.max(best, sum);
        }
        System.out.println(best);
    }
}`,
    bugLine: 13,
    predictPrompt: 'For array [1, 2, 3, 10] and k = 2, what does the buggy code print?',
    predictOptions: ['13', '5', '12', '3'],
    correctPredictIndex: 1,
    hint: 'Does the second loop reach the last index n - 1?',
    explanation: 'Changing `i < n - 1` to `i < n` includes the final window ending at index n - 1.',
    testCases: [
      { stdin: '4 2\n1 2 3 10', expectedOutput: '13' },
      { stdin: '5 3\n2 1 5 1 3', expectedOutput: '9' },
    ],
  },
  {
    id: 'dbg-quicksort-pivot',
    title: 'QuickSort Partition Range Bug',
    difficulty: 'Medium',
    topic: 'Sorting',
    language: 'python',
    buggyCode: `def partition(arr, lo, hi):
    pivot = arr[hi]
    i = lo - 1
    for j in range(lo, hi):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[hi] = arr[hi], arr[i + 1]
    return i + 1

def qs(arr, lo, hi):
    if lo < hi:
        p = partition(arr, lo, hi)
        qs(arr, lo, p)
        qs(arr, p + 1, hi)

nums = list(map(int, input().split()))
qs(nums, 0, len(nums) - 1)
print(" ".join(map(str, nums)))`,
    bugLine: 14,
    predictPrompt: 'Why does qs(arr, lo, p) risk infinite recursion when pivot lands at hi?',
    predictOptions: [
      'p is sorted so left subcall should be qs(arr, lo, p - 1)',
      'pivot should be arr[lo]',
      'range(lo, hi) skips index lo',
      'i starts at lo instead of lo - 1',
    ],
    correctPredictIndex: 0,
    hint: 'After partition, index p already holds the pivot in its final position.',
    explanation: 'Calling `qs(arr, lo, p)` includes the pivot itself; if p == hi, the recursive call has identical bounds [lo, hi] forever! Fix to `qs(arr, lo, p - 1)`.',
    testCases: [
      { stdin: '5 1 4 2 8', expectedOutput: '1 2 4 5 8' },
      { stdin: '10 3 7', expectedOutput: '3 7 10' },
    ],
  },
  {
    id: 'dbg-bfs-visited',
    title: 'BFS Duplicate Queue Push Bug',
    difficulty: 'Medium',
    topic: 'Graphs',
    language: 'python',
    buggyCode: `from collections import deque
n = int(input())
adj = [list(map(int, input().split())) for _ in range(n)]
q = deque([0])
vis = set()
order = []
while q:
    u = q.popleft()
    vis.add(u)
    order.append(str(u))
    for v in adj[u]:
        if v != -1 and v not in vis:
            q.append(v)
print(" ".join(order))`,
    bugLine: 9,
    predictPrompt: 'If 0 connects to [1, 2] and 1 connects to [2], what duplicate does buggy BFS print?',
    predictOptions: ['0 1 2 2', '0 1 2', '0 2 1', '0 1'],
    correctPredictIndex: 0,
    hint: 'Should nodes be marked visited when popped or when enqueued?',
    explanation: 'Mark `vis.add(0)` before the loop and mark `vis.add(v)` immediately when pushing `v` into `q` (and also check `if u in vis` if needed), preventing duplicate pushes of node 2.',
    testCases: [
      { stdin: '3\n1 2\n2\n-1', expectedOutput: '0 1 2' },
    ],
  },
  {
    id: 'dbg-knapsack-1d',
    title: '0/1 Knapsack 1D DP Loop Direction Bug',
    difficulty: 'Hard',
    topic: 'Dynamic Programming',
    language: 'python',
    buggyCode: `n, W = map(int, input().split())
wt = list(map(int, input().split()))
val = list(map(int, input().split()))
dp = [0] * (W + 1)
for i in range(n):
    for w in range(wt[i], W + 1):
        dp[w] = max(dp[w], val[i] + dp[w - wt[i]])
print(dp[W])`,
    bugLine: 6,
    predictPrompt: 'What does ascending inner loop `range(wt[i], W + 1)` accidentally compute instead of 0/1 Knapsack?',
    predictOptions: [
      'Unbounded Knapsack (reuses same item multiple times)',
      'Fractional Knapsack',
      'Always prints 0',
      'Minimum weight path',
    ],
    correctPredictIndex: 0,
    hint: 'To prevent reusing item i in the same iteration, iterate capacity backwards.',
    explanation: 'Iterate capacity descending: `for w in range(W, wt[i] - 1, -1):` so `dp[w - wt[i]]` reads from the previous item row.',
    testCases: [
      { stdin: '2 4\n2 3\n3 4', expectedOutput: '4' },
      { stdin: '3 5\n1 2 3\n10 15 40', expectedOutput: '55' },
    ],
  },
  {
    id: 'dbg-java-string-cmp',
    title: 'Java String Reference Equality Bug',
    difficulty: 'Easy',
    topic: 'Strings / Java',
    language: 'java',
    buggyCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String a = sc.next();
        String b = new StringBuilder(a).reverse().toString();
        if (a == b) {
            System.out.println("PALINDROME");
        } else {
            System.out.println("NOT");
        }
    }
}`,
    bugLine: 8,
    predictPrompt: 'What happens in standard Java when comparing two distinct String objects with `==` on input "madam"?',
    predictOptions: ['Prints PALINDROME', 'Prints NOT because == checks reference identity', 'Compilation error', 'NullPointerException'],
    correctPredictIndex: 1,
    hint: 'Compare string contents in Java using `.equals(...)`.',
    explanation: 'Use `if (a.equals(b))` instead of `a == b` so value equality is checked rather than object memory references.',
    testCases: [
      { stdin: 'madam', expectedOutput: 'PALINDROME' },
      { stdin: 'hello', expectedOutput: 'NOT' },
    ],
  },
  {
    id: 'dbg-coin-change',
    title: 'Coin Change Unreachable Amount Bug',
    difficulty: 'Hard',
    topic: 'Dynamic Programming',
    language: 'python',
    buggyCode: `coins = list(map(int, input().split()))
amt = int(input())
INF = amt + 1
dp = [INF] * (amt + 1)
dp[0] = 0
for x in range(1, amt + 1):
    for c in coins:
        if x - c >= 0:
            dp[x] = min(dp[x], 1 + dp[x - c])
print(dp[amt])`,
    bugLine: 10,
    predictPrompt: 'When coins = [2] and amt = 3 (impossible), what does the buggy code print instead of -1?',
    predictOptions: ['0', '4', '3', '-1'],
    correctPredictIndex: 1,
    hint: 'Check the sentinel value INF when dp[amt] was never reachable.',
    explanation: 'Return `-1` when `dp[amt] == INF`: `print(-1 if dp[amt] > amt else dp[amt])`.',
    testCases: [
      { stdin: '2\n3', expectedOutput: '-1' },
      { stdin: '1 2 5\n11', expectedOutput: '3' },
    ],
  },
];
