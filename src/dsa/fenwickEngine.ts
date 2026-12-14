import type { AlgorithmStep, FenwickStepState } from './types';

function computeBit(arr: number[]): number[] {
  const n = arr.length;
  const bit = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    let idx = i;
    while (idx <= n) {
      bit[idx] += arr[i - 1];
      idx += idx & -idx;
    }
  }
  return bit;
}

function toBin(x: number): string {
  return x.toString(2).padStart(4, '0');
}

export function makeFenwickIdleStep(arr: number[]): AlgorithmStep<FenwickStepState> {
  const bit = computeBit(arr);
  return {
    id: 0,
    description: `Fenwick Tree (BIT) ready for [${arr.join(', ')}]. Run Prefix Sum(i) or Point Add(i, delta).`,
    state: {
      baseArray: [...arr],
      bitArray: bit,
      activeIndex: null,
      coveredIndices: [],
      binaryLabel: 'LSB = i & -i',
      runningSum: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `BIT = [${bit.slice(1).join(', ')}]`,
    tone: 'idle',
    variables: { n: arr.length },
  };
}

export function buildFenwickQuerySteps(arr: number[], queryIdx: number): AlgorithmStep<FenwickStepState>[] {
  const bit = computeBit(arr);
  const clamped = Math.max(1, Math.min(arr.length, queryIdx));
  const steps: AlgorithmStep<FenwickStepState>[] = [];
  const covered: number[] = [];
  let sum = 0;
  let i = clamped;
  let stepId = 0;

  while (i > 0) {
    const lsb = i & -i;
    sum += bit[i];
    covered.push(i);
    steps.push({
      id: stepId++,
      description: `Add BIT[${i}] = ${bit[i]} (binary ${toBin(i)}, LSB = ${lsb}). Running prefix sum = ${sum}. Next i = ${i} - ${lsb} = ${i - lsb}.`,
      state: {
        baseArray: [...arr],
        bitArray: [...bit],
        activeIndex: i,
        coveredIndices: [...covered],
        binaryLabel: `${i} (${toBin(i)}) & -${i} = ${lsb}`,
        runningSum: sum,
      },
      activeLineJava: 4,
      activeLinePython: 4,
      stateSummary: `i=${i} · BIT[${i}]=${bit[i]} · sum=${sum}`,
      tone: 'active',
      variables: { i, binary: toBin(i), lsb, 'bit[i]': bit[i], sum },
    });
    i -= lsb;
  }

  steps.push({
    id: stepId++,
    description: `Prefix Sum(1..${clamped}) complete = ${sum}! Touched only ${covered.length} BIT cell(s).`,
    state: {
      baseArray: [...arr],
      bitArray: [...bit],
      activeIndex: null,
      coveredIndices: covered,
      binaryLabel: `Prefix(1..${clamped}) = ${sum}`,
      runningSum: sum,
    },
    activeLineJava: 7,
    activeLinePython: 6,
    stateSummary: `PrefixSum(${clamped}) = ${sum}`,
    tone: 'found',
    variables: { queryIdx: clamped, result: sum },
  });

  return steps;
}

export function buildFenwickUpdateSteps(
  initialArr: number[],
  updateIdx: number,
  delta: number,
): AlgorithmStep<FenwickStepState>[] {
  const arr = [...initialArr];
  const n = arr.length;
  const clamped = Math.max(1, Math.min(n, updateIdx));
  const bit = computeBit(arr);
  arr[clamped - 1] += delta;

  const steps: AlgorithmStep<FenwickStepState>[] = [];
  const covered: number[] = [];
  let i = clamped;
  let stepId = 0;

  while (i <= n) {
    const lsb = i & -i;
    bit[i] += delta;
    covered.push(i);
    steps.push({
      id: stepId++,
      description: `Add delta (${delta >= 0 ? `+${delta}` : delta}) to BIT[${i}] -> ${bit[i]}. Jump i += (${i} & -${i}) = ${i + lsb}.`,
      state: {
        baseArray: [...arr],
        bitArray: [...bit],
        activeIndex: i,
        coveredIndices: [...covered],
        binaryLabel: `${i} (${toBin(i)}) + ${lsb} -> ${i + lsb}`,
        runningSum: null,
      },
      activeLineJava: 3,
      activeLinePython: 3,
      stateSummary: `Updated BIT[${i}] = ${bit[i]}`,
      tone: 'insert',
      variables: { i, binary: toBin(i), lsb, 'bit[i]': bit[i], delta },
    });
    i += lsb;
  }

  steps.push({
    id: stepId++,
    description: `Point Add complete! arr[${clamped}] += ${delta}, propagated to ${covered.length} BIT ancestors.`,
    state: {
      baseArray: [...arr],
      bitArray: [...bit],
      activeIndex: null,
      coveredIndices: covered,
      binaryLabel: `Updated ${covered.length} cell(s)`,
      runningSum: null,
    },
    activeLineJava: 5,
    activeLinePython: 4,
    stateSummary: `BIT = [${bit.slice(1).join(', ')}]`,
    tone: 'found',
    variables: { updatedIndex: clamped, delta },
  });

  return steps;
}
