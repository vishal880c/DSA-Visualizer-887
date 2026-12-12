import type { AlgorithmStep, DpAlgorithm, DpStepState } from './types';

function cloneTable(table: (number | null)[][]): (number | null)[][] {
  return table.map((row) => [...row]);
}

export function makeDpIdleStep(algorithm: DpAlgorithm): AlgorithmStep<DpStepState> {
  if (algorithm === 'fibonacci') {
    return {
      id: 0,
      description: 'Fibonacci DP Tabulation ready (n = 7). Click Run DP Table to fill dp[0..7] bottom-up.',
      state: {
        algorithm,
        rowLabels: ['dp[i]'],
        colLabels: ['0', '1', '2', '3', '4', '5', '6', '7'],
        table: [[null, null, null, null, null, null, null, null]],
        activeCell: null,
        dependencyCells: [],
        tracebackCells: [],
        answerLabel: 'Pending',
      },
      activeLineJava: 1,
      activeLinePython: 1,
      stateSummary: 'Bottom-up Fibonacci (n=7)',
      tone: 'idle',
      variables: { n: 7, cellsFilled: 0 },
    };
  }
  if (algorithm === 'knapsack') {
    return {
      id: 0,
      description: '0/1 Knapsack ready: weights=[1,3,4], values=[15,20,30], capacity=4.',
      state: {
        algorithm,
        rowLabels: ['0 items', 'Item1 (w1,v15)', 'Item2 (w3,v20)', 'Item3 (w4,v30)'],
        colLabels: ['W=0', 'W=1', 'W=2', 'W=3', 'W=4'],
        table: Array.from({ length: 4 }, () => Array(5).fill(null)),
        activeCell: null,
        dependencyCells: [],
        tracebackCells: [],
        answerLabel: 'Max value pending',
      },
      activeLineJava: 1,
      activeLinePython: 1,
      stateSummary: '3 items · capacity = 4',
      tone: 'idle',
      variables: { items: 3, capacity: 4 },
    };
  }
  if (algorithm === 'lcs') {
    return {
      id: 0,
      description: 'Longest Common Subsequence ready for "ABCE" vs "ACDE".',
      state: {
        algorithm,
        rowLabels: ['""', 'A', 'B', 'C', 'E'],
        colLabels: ['""', 'A', 'C', 'D', 'E'],
        table: Array.from({ length: 5 }, () => Array(5).fill(null)),
        activeCell: null,
        dependencyCells: [],
        tracebackCells: [],
        answerLabel: 'LCS pending',
      },
      activeLineJava: 1,
      activeLinePython: 1,
      stateSummary: 's1="ABCE" · s2="ACDE"',
      tone: 'idle',
      variables: { s1: 'ABCE', s2: 'ACDE' },
    };
  }
  return {
    id: 0,
    description: 'Coin Change (min coins) ready: coins=[1,3,4], target amount=6.',
    state: {
      algorithm: 'coin-change',
      rowLabels: ['minCoins[a]'],
      colLabels: ['0', '1', '2', '3', '4', '5', '6'],
      table: [[0, null, null, null, null, null, null]],
      activeCell: null,
      dependencyCells: [],
      tracebackCells: [],
      answerLabel: 'Min coins pending',
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: 'coins=[1,3,4] · amount=6',
    tone: 'idle',
    variables: { coins: '[1,3,4]', amount: 6 },
  };
}

export function buildDpSteps(
  algorithm: DpAlgorithm,
  params?: { n?: number; s1?: string; s2?: string; amount?: number },
): AlgorithmStep<DpStepState>[] {
  const steps: AlgorithmStep<DpStepState>[] = [];
  let stepId = 0;

  if (algorithm === 'fibonacci') {
    const n = Math.max(4, Math.min(9, params?.n ?? 7));
    const colLabels = Array.from({ length: n + 1 }, (_, i) => String(i));
    const table: (number | null)[][] = [Array(n + 1).fill(null)];

    const push = (
      desc: string,
      activeCell: [number, number] | null,
      deps: [number, number][],
      tb: [number, number][],
      lJ: number,
      lP: number,
      tone: AlgorithmStep<DpStepState>['tone'],
      variables: Record<string, string | number>,
      ans: string,
    ) => {
      steps.push({
        id: stepId++,
        description: desc,
        state: {
          algorithm: 'fibonacci',
          rowLabels: ['dp[i]'],
          colLabels,
          table: cloneTable(table),
          activeCell,
          dependencyCells: deps,
          tracebackCells: tb,
          answerLabel: ans,
        },
        activeLineJava: lJ,
        activeLinePython: lP,
        stateSummary: `dp = [${table[0].map((v) => (v === null ? '·' : v)).join(', ')}]`,
        tone,
        variables,
      });
    };

    table[0][0] = 0;
    table[0][1] = 1;
    push(
      'Base cases: dp[0] = 0 and dp[1] = 1.',
      [0, 1],
      [],
      [],
      3,
      3,
      'insert',
      { 'dp[0]': 0, 'dp[1]': 1 },
      'Base cases initialized',
    );

    for (let i = 2; i <= n; i++) {
      const a = table[0][i - 1] ?? 0;
      const b = table[0][i - 2] ?? 0;
      table[0][i] = a + b;
      push(
        `dp[${i}] = dp[${i - 1}] (${a}) + dp[${i - 2}] (${b}) = ${a + b}.`,
        [0, i],
        [
          [0, i - 1],
          [0, i - 2],
        ],
        [],
        5,
        5,
        'active',
        { i, [`dp[${i - 1}]`]: a, [`dp[${i - 2}]`]: b, [`dp[${i}]`]: a + b },
        `dp[${i}] = ${a + b}`,
      );
    }

    push(
      `Fibonacci DP complete! F(${n}) = ${table[0][n]}.`,
      [0, n],
      [],
      [[0, n]],
      7,
      6,
      'found',
      { n, answer: table[0][n] ?? 0 },
      `F(${n}) = ${table[0][n]}`,
    );
    return steps;
  }

  if (algorithm === 'knapsack') {
    const weights = [1, 3, 4];
    const values = [15, 20, 30];
    const W = 4;
    const n = weights.length;
    const rowLabels = ['0 items', 'Item1 (w1,v15)', 'Item2 (w3,v20)', 'Item3 (w4,v30)'];
    const colLabels = ['W=0', 'W=1', 'W=2', 'W=3', 'W=4'];
    const table: (number | null)[][] = Array.from({ length: n + 1 }, () => Array(W + 1).fill(null));

    const push = (
      desc: string,
      activeCell: [number, number] | null,
      deps: [number, number][],
      tb: [number, number][],
      lJ: number,
      lP: number,
      tone: AlgorithmStep<DpStepState>['tone'],
      variables: Record<string, string | number>,
      ans: string,
    ) => {
      steps.push({
        id: stepId++,
        description: desc,
        state: {
          algorithm: 'knapsack',
          rowLabels,
          colLabels,
          table: cloneTable(table),
          activeCell,
          dependencyCells: deps,
          tracebackCells: tb,
          answerLabel: ans,
        },
        activeLineJava: lJ,
        activeLinePython: lP,
        stateSummary: ans,
        tone,
        variables,
      });
    };

    for (let i = 0; i <= n; i++) table[i][0] = 0;
    for (let w = 0; w <= W; w++) table[0][w] = 0;
    push(
      'Initialize row 0 and column 0 to 0 (0 items or 0 capacity yields value 0).',
      [0, 0],
      [],
      [],
      3,
      2,
      'active',
      { initialized: 'row 0 & col 0 = 0' },
      'Base row & col = 0',
    );

    for (let i = 1; i <= n; i++) {
      const wt = weights[i - 1];
      const val = values[i - 1];
      for (let w = 1; w <= W; w++) {
        const skipVal = table[i - 1][w] ?? 0;
        if (wt <= w) {
          const takeVal = val + (table[i - 1][w - wt] ?? 0);
          table[i][w] = Math.max(skipVal, takeVal);
          push(
            `Item ${i} (w=${wt}, v=${val}) fits in cap ${w}: max(skip=${skipVal}, take=${val}+${table[i - 1][w - wt]}=${takeVal}) = ${table[i][w]}.`,
            [i, w],
            [
              [i - 1, w],
              [i - 1, w - wt],
            ],
            [],
            6,
            6,
            'insert',
            { item: i, cap: w, skip: skipVal, take: takeVal, [`dp[${i}][${w}]`]: table[i][w]! },
            `dp[${i}][${w}] = ${table[i][w]}`,
          );
        } else {
          table[i][w] = skipVal;
          push(
            `Item ${i} (w=${wt}) exceeds cap ${w}: copy skip value dp[${i - 1}][${w}] = ${skipVal}.`,
            [i, w],
            [[i - 1, w]],
            [],
            7,
            7,
            'compare',
            { item: i, cap: w, weight: wt, [`dp[${i}][${w}]`]: skipVal },
            `dp[${i}][${w}] = ${skipVal}`,
          );
        }
      }
    }

    // Traceback chosen items
    const tb: [number, number][] = [];
    let remW = W;
    for (let i = n; i >= 1; i--) {
      tb.push([i, remW]);
      if (table[i][remW] !== table[i - 1][remW]) {
        remW -= weights[i - 1];
      }
    }

    push(
      `0/1 Knapsack complete! Maximum value for capacity ${W} is ${table[n][W]}.`,
      [n, W],
      [],
      tb,
      9,
      8,
      'found',
      { maxValue: table[n][W] ?? 0, capacity: W },
      `Optimal Value = ${table[n][W]}`,
    );
    return steps;
  }

  if (algorithm === 'lcs') {
    const s1 = (params?.s1 || 'ABCE').toUpperCase().slice(0, 5);
    const s2 = (params?.s2 || 'ACDE').toUpperCase().slice(0, 5);
    const m = s1.length;
    const n = s2.length;
    const rowLabels = ['""', ...s1.split('')];
    const colLabels = ['""', ...s2.split('')];
    const table: (number | null)[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));

    const push = (
      desc: string,
      activeCell: [number, number] | null,
      deps: [number, number][],
      tb: [number, number][],
      lJ: number,
      lP: number,
      tone: AlgorithmStep<DpStepState>['tone'],
      variables: Record<string, string | number>,
      ans: string,
    ) => {
      steps.push({
        id: stepId++,
        description: desc,
        state: {
          algorithm: 'lcs',
          rowLabels,
          colLabels,
          table: cloneTable(table),
          activeCell,
          dependencyCells: deps,
          tracebackCells: tb,
          answerLabel: ans,
        },
        activeLineJava: lJ,
        activeLinePython: lP,
        stateSummary: ans,
        tone,
        variables,
      });
    };

    for (let i = 0; i <= m; i++) table[i][0] = 0;
    for (let j = 0; j <= n; j++) table[0][j] = 0;
    push(
      `Initialize empty-string row and column to 0 for "${s1}" vs "${s2}".`,
      [0, 0],
      [],
      [],
      2,
      2,
      'active',
      { s1, s2 },
      'Base row & col = 0',
    );

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          table[i][j] = 1 + (table[i - 1][j - 1] ?? 0);
          push(
            `Match '${s1[i - 1]}' == '${s2[j - 1]}': dp[${i}][${j}] = 1 + dp[${i - 1}][${j - 1}] = ${table[i][j]}.`,
            [i, j],
            [[i - 1, j - 1]],
            [],
            5,
            5,
            'insert',
            { i, j, match: s1[i - 1], val: table[i][j]! },
            `LCS len so far: ${table[i][j]}`,
          );
        } else {
          const top = table[i - 1][j] ?? 0;
          const left = table[i][j - 1] ?? 0;
          table[i][j] = Math.max(top, left);
          push(
            `Mismatch '${s1[i - 1]}' != '${s2[j - 1]}': max(top=${top}, left=${left}) = ${table[i][j]}.`,
            [i, j],
            [
              [i - 1, j],
              [i, j - 1],
            ],
            [],
            6,
            6,
            'compare',
            { i, j, c1: s1[i - 1], c2: s2[j - 1], val: table[i][j]! },
            `dp[${i}][${j}] = ${table[i][j]}`,
          );
        }
      }
    }

    const tb: [number, number][] = [];
    let ci = m;
    let cj = n;
    let lcsStr = '';
    while (ci > 0 && cj > 0) {
      tb.push([ci, cj]);
      if (s1[ci - 1] === s2[cj - 1]) {
        lcsStr = s1[ci - 1] + lcsStr;
        ci--;
        cj--;
      } else if ((table[ci - 1][cj] ?? 0) >= (table[ci][cj - 1] ?? 0)) {
        ci--;
      } else {
        cj--;
      }
    }

    push(
      `LCS complete! Length = ${table[m][n]}, Subsequence = "${lcsStr}".`,
      [m, n],
      [],
      tb,
      8,
      8,
      'found',
      { lcsLength: table[m][n] ?? 0, lcs: lcsStr },
      `LCS = "${lcsStr}" (len ${table[m][n]})`,
    );
    return steps;
  }

  // Coin Change (minimum coins)
  const coins = [1, 3, 4];
  const amount = Math.max(3, Math.min(8, params?.amount ?? 6));
  const colLabels = Array.from({ length: amount + 1 }, (_, i) => String(i));
  const table: (number | null)[][] = [Array(amount + 1).fill(null)];
  table[0][0] = 0;

  const pushCoin = (
    desc: string,
    activeCell: [number, number] | null,
    deps: [number, number][],
    tb: [number, number][],
    lJ: number,
    lP: number,
    tone: AlgorithmStep<DpStepState>['tone'],
    variables: Record<string, string | number>,
    ans: string,
  ) => {
    steps.push({
      id: stepId++,
      description: desc,
      state: {
        algorithm: 'coin-change',
        rowLabels: ['minCoins[a]'],
        colLabels,
        table: cloneTable(table),
        activeCell,
        dependencyCells: deps,
        tracebackCells: tb,
        answerLabel: ans,
      },
      activeLineJava: lJ,
      activeLinePython: lP,
      stateSummary: `dp = [${table[0].map((v) => (v === null ? '∞' : v)).join(', ')}]`,
      tone,
      variables,
    });
  };

  pushCoin(
    `Base case: dp[0] = 0 coins needed to make amount 0. Coins = [${coins.join(', ')}].`,
    [0, 0],
    [],
    [],
    3,
    3,
    'active',
    { 'dp[0]': 0, coins: `[${coins.join(',')}]` },
    'dp[0] = 0',
  );

  for (let a = 1; a <= amount; a++) {
    let best = Infinity;
    const deps: [number, number][] = [];
    for (const c of coins) {
      if (a - c >= 0 && table[0][a - c] !== null) {
        deps.push([0, a - c]);
        best = Math.min(best, 1 + (table[0][a - c] as number));
      }
    }
    table[0][a] = Number.isFinite(best) ? best : -1;
    pushCoin(
      `Amount ${a}: min over coins [${coins.filter((c) => c <= a).join(', ')}] gives dp[${a}] = ${table[0][a]}.`,
      [0, a],
      deps,
      [],
      6,
      6,
      'insert',
      { amount: a, [`dp[${a}]`]: table[0][a]! },
      `dp[${a}] = ${table[0][a]}`,
    );
  }

  pushCoin(
    `Coin Change complete! Minimum coins for ${amount} is ${table[0][amount]}.`,
    [0, amount],
    [],
    [[0, amount]],
    9,
    8,
    'found',
    { target: amount, minCoins: table[0][amount] ?? -1 },
    `Min Coins = ${table[0][amount]}`,
  );

  return steps;
}
