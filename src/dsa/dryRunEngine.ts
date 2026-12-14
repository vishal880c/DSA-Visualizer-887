import type { AlgorithmStep } from './types';

export type DryRunAlgoId =
  | 'two-sum'
  | 'binary-search'
  | 'bubble-sort'
  | 'merge-sort'
  | 'factorial-rec'
  | 'knapsack-dp'
  | 'linked-list-traverse';

export interface DryRunStepState {
  iteration: string;
  indexLabel: string;
  condition: string;
  variables: Record<string, string | number>;
  arrayState: string;
  callStack: string;
  output: string;
}

export interface DryRunAlgorithmMeta {
  id: DryRunAlgoId;
  title: string;
  defaultArray: string;
  defaultTarget: string;
  needsTarget: boolean;
  targetLabel: string;
  javaCode: string[];
  pythonCode: string[];
}

export const DRY_RUN_ALGORITHMS: DryRunAlgorithmMeta[] = [
  {
    id: 'two-sum',
    title: 'Two Sum (HashMap)',
    defaultArray: '2, 7, 11, 15',
    defaultTarget: '9',
    needsTarget: true,
    targetLabel: 'Target Sum',
    javaCode: [
      'Map<Integer, Integer> seen = new HashMap<>();',
      'for (int i = 0; i < nums.length; i++) {',
      '    int need = target - nums[i];',
      '    if (seen.containsKey(need)) {',
      '        return new int[]{seen.get(need), i};',
      '    }',
      '    seen.put(nums[i], i);',
      '}',
    ],
    pythonCode: [
      'seen = {}',
      'for i, val in enumerate(nums):',
      '    need = target - val',
      '    if need in seen:',
      '        return [seen[need], i]',
      '    seen[val] = i',
    ],
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    defaultArray: '4, 10, 18, 25, 34, 49, 62',
    defaultTarget: '34',
    needsTarget: true,
    targetLabel: 'Search Target',
    javaCode: [
      'int low = 0, high = arr.length - 1;',
      'while (low <= high) {',
      '    int mid = low + (high - low) / 2;',
      '    if (arr[mid] == target) return mid;',
      '    if (arr[mid] < target) low = mid + 1;',
      '    else high = mid - 1;',
      '}',
      'return -1;',
    ],
    pythonCode: [
      'low, high = 0, len(arr) - 1',
      'while low <= high:',
      '    mid = (low + high) // 2',
      '    if arr[mid] == target: return mid',
      '    if arr[mid] < target: low = mid + 1',
      '    else: high = mid - 1',
      'return -1',
    ],
  },
  {
    id: 'bubble-sort',
    title: 'Bubble Sort',
    defaultArray: '19, 7, 25, 4, 12',
    defaultTarget: '',
    needsTarget: false,
    targetLabel: '',
    javaCode: [
      'for (int i = 0; i < n - 1; i++) {',
      '    for (int j = 0; j < n - i - 1; j++) {',
      '        if (arr[j] > arr[j + 1]) {',
      '            swap(arr, j, j + 1);',
      '        }',
      '    }',
      '}',
    ],
    pythonCode: [
      'for i in range(n - 1):',
      '    for j in range(n - i - 1):',
      '        if arr[j] > arr[j + 1]:',
      '            arr[j], arr[j + 1] = arr[j + 1], arr[j]',
    ],
  },
  {
    id: 'merge-sort',
    title: 'Merge Sort Trace',
    defaultArray: '38, 27, 43, 3, 9',
    defaultTarget: '',
    needsTarget: false,
    targetLabel: '',
    javaCode: [
      'void mergeSort(int[] a, int l, int r) {',
      '    if (l >= r) return;',
      '    int mid = (l + r) / 2;',
      '    mergeSort(a, l, mid);',
      '    mergeSort(a, mid + 1, r);',
      '    merge(a, l, mid, r);',
      '}',
    ],
    pythonCode: [
      'def merge_sort(a, l, r):',
      '    if l >= r: return',
      '    mid = (l + r) // 2',
      '    merge_sort(a, l, mid)',
      '    merge_sort(a, mid + 1, r)',
      '    merge(a, l, mid, r)',
    ],
  },
  {
    id: 'factorial-rec',
    title: 'Recursion Factorial',
    defaultArray: '4',
    defaultTarget: '',
    needsTarget: false,
    targetLabel: '',
    javaCode: [
      'int fact(int n) {',
      '    if (n <= 1) return 1;',
      '    int sub = fact(n - 1);',
      '    return n * sub;',
      '}',
    ],
    pythonCode: [
      'def fact(n):',
      '    if n <= 1: return 1',
      '    sub = fact(n - 1)',
      '    return n * sub',
    ],
  },
  {
    id: 'knapsack-dp',
    title: '0/1 Knapsack DP',
    defaultArray: '1, 3, 4',
    defaultTarget: '5',
    needsTarget: true,
    targetLabel: 'Capacity W',
    javaCode: [
      'int[][] dp = new int[n + 1][W + 1];',
      'for (int i = 1; i <= n; i++) {',
      '    for (int w = 0; w <= W; w++) {',
      '        dp[i][w] = dp[i - 1][w];',
      '        if (wt[i - 1] <= w) dp[i][w] = Math.max(dp[i][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);',
      '    }',
      '}',
    ],
    pythonCode: [
      'dp = [[0] * (W + 1) for _ in range(n + 1)]',
      'for i in range(1, n + 1):',
      '    for w in range(W + 1):',
      '        dp[i][w] = dp[i - 1][w]',
      '        if wt[i - 1] <= w: dp[i][w] = max(dp[i][w], val[i - 1] + dp[i - 1][w - wt[i - 1]])',
    ],
  },
  {
    id: 'linked-list-traverse',
    title: 'Linked List Traversal & Sum',
    defaultArray: '12, 25, 8, 41, 16',
    defaultTarget: '41',
    needsTarget: true,
    targetLabel: 'Find Value',
    javaCode: [
      'Node curr = head; int sum = 0, idx = 0;',
      'while (curr != null) {',
      '    sum += curr.val;',
      '    if (curr.val == target) found = idx;',
      '    curr = curr.next; idx++;',
      '}',
    ],
    pythonCode: [
      'curr, total, idx = head, 0, 0',
      'while curr is not None:',
      '    total += curr.val',
      '    if curr.val == target: found = idx',
      '    curr = curr.next; idx += 1',
    ],
  },
];

function parseNumberList(raw: string, fallback: number[]): number[] {
  const nums = raw
    .split(/[\s,]+/)
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isFinite(n))
    .slice(0, 12);
  return nums.length > 0 ? nums : fallback;
}

export function buildDryRunSteps(
  algoId: DryRunAlgoId,
  arrayInput: string,
  targetInput: string,
): AlgorithmStep<DryRunStepState>[] {
  const steps: AlgorithmStep<DryRunStepState>[] = [];
  let sid = 0;

  if (algoId === 'two-sum') {
    const nums = parseNumberList(arrayInput, [2, 7, 11, 15]);
    const target = Number.isFinite(Number(targetInput)) ? Number(targetInput) : 9;
    const seen = new Map<number, number>();
    let found = false;

    for (let i = 0; i < nums.length; i++) {
      const val = nums[i];
      const need = target - val;
      const hit = seen.has(need);
      steps.push({
        id: sid++,
        description: hit
          ? `Found complement ${need} at index ${seen.get(need)}! Pair [${seen.get(need)}, ${i}] sums to ${target}.`
          : `Check nums[${i}] = ${val}: need ${need}, not in map -> store seen[${val}] = ${i}.`,
        activeLineJava: hit ? 5 : 4,
        activeLinePython: hit ? 5 : 4,
        tone: hit ? 'found' : 'compare',
        stateSummary: `i=${i}, val=${val}, need=${need}`,
        variables: { i, val, need, mapSize: seen.size },
        state: {
          iteration: `iter ${i + 1}`,
          indexLabel: `i = ${i}`,
          condition: `${need} in seen -> ${hit ? 'TRUE' : 'FALSE'}`,
          variables: { i, val, need, seen: JSON.stringify(Object.fromEntries(seen)) },
          arrayState: `[${nums.join(', ')}]`,
          callStack: 'twoSum()',
          output: hit ? `[${seen.get(need)}, ${i}]` : '-',
        },
      });
      if (hit) {
        found = true;
        break;
      }
      seen.set(val, i);
    }

    if (!found) {
      steps.push({
        id: sid++,
        description: `Loop ended without finding two elements summing to ${target}.`,
        activeLineJava: 8,
        activeLinePython: 6,
        tone: 'idle',
        stateSummary: 'No pair found',
        state: {
          iteration: 'done',
          indexLabel: '-',
          condition: 'loop finished',
          variables: { target, seenCount: seen.size },
          arrayState: `[${nums.join(', ')}]`,
          callStack: 'twoSum()',
          output: '[]',
        },
      });
    }
    return steps;
  }

  if (algoId === 'binary-search') {
    const arr = [...parseNumberList(arrayInput, [4, 10, 18, 25, 34, 49, 62])].sort((a, b) => a - b);
    const target = Number.isFinite(Number(targetInput)) ? Number(targetInput) : 34;
    let low = 0;
    let high = arr.length - 1;
    let iter = 1;
    let foundIdx = -1;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const midVal = arr[mid];
      const cond = midVal === target ? `arr[${mid}] == ${target}` : midVal < target ? `${midVal} < ${target}` : `${midVal} > ${target}`;
      steps.push({
        id: sid++,
        description:
          midVal === target
            ? `Match! arr[${mid}] == ${target}. Return index ${mid}.`
            : midVal < target
              ? `arr[${mid}] (${midVal}) < ${target}: move low = ${mid + 1}.`
              : `arr[${mid}] (${midVal}) > ${target}: move high = ${mid - 1}.`,
        activeLineJava: midVal === target ? 4 : midVal < target ? 5 : 6,
        activeLinePython: midVal === target ? 4 : midVal < target ? 5 : 6,
        tone: midVal === target ? 'found' : 'compare',
        stateSummary: `low=${low}, mid=${mid}, high=${high}`,
        variables: { low, mid, high, 'arr[mid]': midVal, target },
        state: {
          iteration: `pass ${iter++}`,
          indexLabel: `mid = ${mid}`,
          condition: cond,
          variables: { low, mid, high, 'arr[mid]': midVal },
          arrayState: `[${arr.join(', ')}]`,
          callStack: 'binarySearch()',
          output: midVal === target ? String(mid) : '-',
        },
      });
      if (midVal === target) {
        foundIdx = mid;
        break;
      }
      if (midVal < target) low = mid + 1;
      else high = mid - 1;
    }

    if (foundIdx === -1) {
      steps.push({
        id: sid++,
        description: `low (${low}) > high (${high}). Target ${target} not found; return -1.`,
        activeLineJava: 8,
        activeLinePython: 7,
        tone: 'idle',
        stateSummary: 'Not found -> -1',
        state: {
          iteration: 'done',
          indexLabel: '-',
          condition: `${low} <= ${high} -> FALSE`,
          variables: { low, high, target },
          arrayState: `[${arr.join(', ')}]`,
          callStack: 'binarySearch()',
          output: '-1',
        },
      });
    }
    return steps;
  }

  if (algoId === 'bubble-sort') {
    const arr = parseNumberList(arrayInput, [19, 7, 25, 4, 12]).slice(0, 7);
    const n = arr.length;
    let iter = 1;
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - i - 1; j++) {
        const cmp = arr[j] > arr[j + 1];
        if (cmp) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swapped = true;
        }
        steps.push({
          id: sid++,
          description: cmp
            ? `Pass ${i + 1}: swapped indices ${j} & ${j + 1} because ${arr[j + 1]} > ${arr[j]}.`
            : `Pass ${i + 1}: ${arr[j]} <= ${arr[j + 1]}, no swap.`,
          activeLineJava: cmp ? 4 : 3,
          activeLinePython: cmp ? 4 : 3,
          tone: cmp ? 'swap' : 'compare',
          stateSummary: `[${arr.join(', ')}]`,
          variables: { i, j, swapped: swapped ? 'true' : 'false' },
          state: {
            iteration: `step ${iter++}`,
            indexLabel: `i=${i}, j=${j}`,
            condition: `${arr[j]} > ${arr[j + 1]} -> ${cmp ? 'SWAP' : 'OK'}`,
            variables: { i, j, 'arr[j]': arr[j], 'arr[j+1]': arr[j + 1] },
            arrayState: `[${arr.join(', ')}]`,
            callStack: 'bubbleSort()',
            output: '-',
          },
        });
      }
      if (!swapped) break;
    }
    steps.push({
      id: sid++,
      description: `Sorting complete: [${arr.join(', ')}].`,
      activeLineJava: 7,
      activeLinePython: 4,
      tone: 'found',
      stateSummary: `Sorted: [${arr.join(', ')}]`,
      state: {
        iteration: 'done',
        indexLabel: '-',
        condition: 'sorted',
        variables: { n },
        arrayState: `[${arr.join(', ')}]`,
        callStack: 'bubbleSort()',
        output: `[${arr.join(', ')}]`,
      },
    });
    return steps;
  }

  if (algoId === 'merge-sort') {
    const arr = parseNumberList(arrayInput, [38, 27, 43, 3, 9]).slice(0, 8);
    const stack: string[] = [];
    let iter = 1;

    function ms(l: number, r: number) {
      stack.push(`ms(${l},${r})`);
      if (l >= r) {
        steps.push({
          id: sid++,
          description: `Base case ms(${l}, ${r}): single element [${arr[l]}].`,
          activeLineJava: 2,
          activeLinePython: 2,
          tone: 'active',
          stateSummary: `base ms(${l},${r})`,
          state: {
            iteration: `call ${iter++}`,
            indexLabel: `[${l}..${r}]`,
            condition: `${l} >= ${r} -> TRUE`,
            variables: { l, r },
            arrayState: `[${arr.join(', ')}]`,
            callStack: stack.join(' -> '),
            output: '-',
          },
        });
        stack.pop();
        return;
      }
      const mid = Math.floor((l + r) / 2);
      steps.push({
        id: sid++,
        description: `Split [${l}..${r}] at mid=${mid} -> left [${l}..${mid}], right [${mid + 1}..${r}].`,
        activeLineJava: 3,
        activeLinePython: 3,
        tone: 'compare',
        stateSummary: `split [${l}..${r}] @ ${mid}`,
        state: {
          iteration: `call ${iter++}`,
          indexLabel: `l=${l}, m=${mid}, r=${r}`,
          condition: `l < r`,
          variables: { l, mid, r },
          arrayState: `[${arr.join(', ')}]`,
          callStack: stack.join(' -> '),
          output: '-',
        },
      });
      ms(l, mid);
      ms(mid + 1, r);

      const merged = arr.slice(l, r + 1).sort((a, b) => a - b);
      for (let k = 0; k < merged.length; k++) arr[l + k] = merged[k];
      steps.push({
        id: sid++,
        description: `Merged range [${l}..${r}] into [${merged.join(', ')}].`,
        activeLineJava: 6,
        activeLinePython: 6,
        tone: 'insert',
        stateSummary: `merged [${l}..${r}]`,
        state: {
          iteration: `merge ${iter++}`,
          indexLabel: `[${l}..${r}]`,
          condition: 'merge complete',
          variables: { l, mid, r, slice: `[${merged.join(', ')}]` },
          arrayState: `[${arr.join(', ')}]`,
          callStack: stack.join(' -> '),
          output: l === 0 && r === arr.length - 1 ? `[${arr.join(', ')}]` : '-',
        },
      });
      stack.pop();
    }

    ms(0, arr.length - 1);
    return steps;
  }

  if (algoId === 'factorial-rec') {
    const nums = parseNumberList(arrayInput, [4]);
    const n = Math.min(6, Math.max(1, Math.round(nums[0] ?? 4)));
    const stack: string[] = [];

    function fact(k: number): number {
      stack.push(`fact(${k})`);
      if (k <= 1) {
        steps.push({
          id: sid++,
          description: `Base case reached: fact(${k}) returns 1.`,
          activeLineJava: 2,
          activeLinePython: 2,
          tone: 'found',
          stateSummary: `fact(${k}) = 1`,
          state: {
            iteration: `push ${stack.length}`,
            indexLabel: `n = ${k}`,
            condition: `${k} <= 1 -> TRUE`,
            variables: { n: k, returnVal: 1 },
            arrayState: '-',
            callStack: stack.join(' -> '),
            output: '1',
          },
        });
        stack.pop();
        return 1;
      }
      steps.push({
        id: sid++,
        description: `Call fact(${k}): pushes frame and invokes fact(${k - 1}).`,
        activeLineJava: 3,
        activeLinePython: 3,
        tone: 'active',
        stateSummary: `call fact(${k - 1})`,
        state: {
          iteration: `push ${stack.length}`,
          indexLabel: `n = ${k}`,
          condition: `${k} <= 1 -> FALSE`,
          variables: { n: k },
          arrayState: '-',
          callStack: stack.join(' -> '),
          output: '-',
        },
      });
      const sub = fact(k - 1);
      const res = k * sub;
      steps.push({
        id: sid++,
        description: `Unwind fact(${k}): sub = ${sub}, returns ${k} * ${sub} = ${res}.`,
        activeLineJava: 4,
        activeLinePython: 4,
        tone: k === n ? 'found' : 'insert',
        stateSummary: `fact(${k}) -> ${res}`,
        state: {
          iteration: `pop`,
          indexLabel: `n = ${k}`,
          condition: `return ${k} * ${sub}`,
          variables: { n: k, sub, result: res },
          arrayState: '-',
          callStack: stack.join(' -> '),
          output: String(res),
        },
      });
      stack.pop();
      return res;
    }

    fact(n);
    return steps;
  }

  if (algoId === 'knapsack-dp') {
    const weights = parseNumberList(arrayInput, [1, 3, 4]).slice(0, 4);
    const values = weights.map((w, idx) => w * 5 + (idx + 1) * 4);
    const W = Math.min(8, Math.max(2, Number(targetInput) || 5));
    const n = weights.length;
    const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
    let iter = 1;

    for (let i = 1; i <= n; i++) {
      for (let w = 1; w <= W; w++) {
        const wt = weights[i - 1];
        const val = values[i - 1];
        const canTake = wt <= w;
        const skipVal = dp[i - 1][w];
        const takeVal = canTake ? val + dp[i - 1][w - wt] : 0;
        dp[i][w] = Math.max(skipVal, takeVal);
        steps.push({
          id: sid++,
          description: canTake
            ? `Item ${i} (wt=${wt}, val=${val}) fits cap ${w}: max(skip=${skipVal}, take=${takeVal}) = ${dp[i][w]}.`
            : `Item ${i} (wt=${wt}) > cap ${w}: carry forward skip=${skipVal}.`,
          activeLineJava: canTake ? 5 : 4,
          activeLinePython: canTake ? 5 : 4,
          tone: takeVal > skipVal ? 'insert' : 'compare',
          stateSummary: `dp[${i}][${w}] = ${dp[i][w]}`,
          state: {
            iteration: `cell ${iter++}`,
            indexLabel: `i=${i}, w=${w}`,
            condition: `${wt} <= ${w} -> ${canTake ? 'TAKE/MAX' : 'SKIP'}`,
            variables: { i, w, wt, val, skipVal, takeVal },
            arrayState: `[${dp[i].join(', ')}]`,
            callStack: 'knapsackDP()',
            output: i === n && w === W ? String(dp[n][W]) : '-',
          },
        });
      }
    }
    return steps;
  }

  // linked-list-traverse
  const nodes = parseNumberList(arrayInput, [12, 25, 8, 41, 16]).slice(0, 8);
  const target = Number.isFinite(Number(targetInput)) ? Number(targetInput) : 41;
  let sum = 0;
  let found = -1;
  for (let idx = 0; idx < nodes.length; idx++) {
    sum += nodes[idx];
    const hit = nodes[idx] === target;
    if (hit && found === -1) found = idx;
    steps.push({
      id: sid++,
      description: hit
        ? `Visited node[${idx}] = ${nodes[idx]} (matches target ${target}!). Running sum = ${sum}.`
        : `Visited node[${idx}] = ${nodes[idx]}, updated running sum = ${sum}, advancing curr = curr.next.`,
      activeLineJava: hit ? 4 : 3,
      activeLinePython: hit ? 4 : 3,
      tone: hit ? 'found' : 'active',
      stateSummary: `idx=${idx}, val=${nodes[idx]}, sum=${sum}`,
      state: {
        iteration: `node ${idx + 1}`,
        indexLabel: `idx = ${idx}`,
        condition: `curr != null (${nodes[idx]} == ${target} ? ${hit})`,
        variables: { idx, 'curr.val': nodes[idx], sum, found },
        arrayState: nodes.map((v, k) => (k === idx ? `[${v}]` : String(v))).join(' -> '),
        callStack: 'traverse()',
        output: `sum=${sum}, found=${found}`,
      },
    });
  }
  return steps;
}
