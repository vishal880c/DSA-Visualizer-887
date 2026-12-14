import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Gauge,
  Play,
  Pause,
  RotateCcw,
  Shuffle,
  Trophy,
  ArrowDownUp,
} from 'lucide-react';
import type { AlgorithmStep, SortingAlgorithm, SortingStepState } from '../../dsa/types';
import { buildSortingSteps, createSortingItems } from '../../dsa/sortingEngine';

const ALGORITHMS: {
  id: SortingAlgorithm;
  name: string;
  best: string;
  avg: string;
  worst: string;
  space: string;
}[] = [
  { id: 'bubble', name: 'Bubble Sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  { id: 'selection', name: 'Selection Sort', best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  { id: 'insertion', name: 'Insertion Sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
  { id: 'merge', name: 'Merge Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
  { id: 'quick', name: 'Quick Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
  { id: 'heap', name: 'Heap Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
  { id: 'counting', name: 'Counting Sort', best: 'O(n + k)', avg: 'O(n + k)', worst: 'O(n + k)', space: 'O(k)' },
  { id: 'radix', name: 'Radix Sort', best: 'O(d(n+k))', avg: 'O(d(n+k))', worst: 'O(d(n+k))', space: 'O(n+k)' },
];

function generateArray(size: number, mode: 'random' | 'reversed' | 'nearly'): number[] {
  if (mode === 'reversed') {
    return Array.from({ length: size }, (_, i) => Math.round(10 + ((size - 1 - i) / Math.max(1, size - 1)) * 85));
  }
  if (mode === 'nearly') {
    const arr = Array.from({ length: size }, (_, i) => Math.round(10 + (i / Math.max(1, size - 1)) * 85));
    const swaps = Math.max(1, Math.floor(size / 5));
    for (let s = 0; s < swaps; s++) {
      const a = Math.floor(Math.random() * size);
      const b = Math.min(size - 1, a + 1);
      [arr[a], arr[b]] = [arr[b], arr[a]];
    }
    return arr;
  }
  return Array.from({ length: size }, () => 8 + Math.floor(Math.random() * 88));
}

interface RaceArenaViewProps {
  onInspect?: (action: string, details: string) => void;
}

export const RaceArenaView: React.FC<RaceArenaViewProps> = ({ onInspect }) => {
  const [size, setSize] = useState(18);
  const [arrayMode, setArrayMode] = useState<'random' | 'reversed' | 'nearly'>('random');
  const [baseValues, setBaseValues] = useState<number[]>(() => generateArray(18, 'random'));
  const [leftAlgo, setLeftAlgo] = useState<SortingAlgorithm>('bubble');
  const [rightAlgo, setRightAlgo] = useState<SortingAlgorithm>('quick');
  const [speed, setSpeed] = useState(1.5);
  const [isPlaying, setIsPlaying] = useState(false);

  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(0);
  const [leftTimeMs, setLeftTimeMs] = useState<number | null>(null);
  const [rightTimeMs, setRightTimeMs] = useState<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const leftSteps: AlgorithmStep<SortingStepState>[] = useMemo(
    () => buildSortingSteps(createSortingItems(baseValues), leftAlgo),
    [baseValues, leftAlgo],
  );
  const rightSteps: AlgorithmStep<SortingStepState>[] = useMemo(
    () => buildSortingSteps(createSortingItems(baseValues), rightAlgo),
    [baseValues, rightAlgo],
  );

  const leftFinished = leftIdx >= leftSteps.length - 1;
  const rightFinished = rightIdx >= rightSteps.length - 1;

  useEffect(() => {
    setLeftIdx(0);
    setRightIdx(0);
    setLeftTimeMs(null);
    setRightTimeMs(null);
    setIsPlaying(false);
  }, [baseValues, leftAlgo, rightAlgo]);

  useEffect(() => {
    if (!isPlaying) return;
    if (startTimeRef.current === 0) {
      startTimeRef.current = performance.now();
    }
    const intervalMs = Math.max(45, Math.round(240 / speed));
    const timer = window.setInterval(() => {
      let bothDone = true;
      setLeftIdx((prev) => {
        if (prev < leftSteps.length - 1) {
          bothDone = false;
          const next = prev + 1;
          if (next === leftSteps.length - 1) {
            setLeftTimeMs(Math.round(performance.now() - startTimeRef.current));
          }
          return next;
        }
        return prev;
      });
      setRightIdx((prev) => {
        if (prev < rightSteps.length - 1) {
          bothDone = false;
          const next = prev + 1;
          if (next === rightSteps.length - 1) {
            setRightTimeMs(Math.round(performance.now() - startTimeRef.current));
          }
          return next;
        }
        return prev;
      });
      if (bothDone) {
        setIsPlaying(false);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, leftSteps.length, rightSteps.length]);

  function regenerate(nextSize = size, nextMode = arrayMode) {
    setSize(nextSize);
    setArrayMode(nextMode);
    setBaseValues(generateArray(nextSize, nextMode));
    startTimeRef.current = 0;
  }

  function handleStartOrPause() {
    if (leftFinished && rightFinished) {
      setLeftIdx(0);
      setRightIdx(0);
      setLeftTimeMs(null);
      setRightTimeMs(null);
      startTimeRef.current = performance.now();
      setIsPlaying(true);
      onInspect?.('Algorithm Race', `${leftAlgo} vs ${rightAlgo} (${size} items)`);
      return;
    }
    if (!isPlaying && leftIdx === 0 && rightIdx === 0) {
      startTimeRef.current = performance.now();
      onInspect?.('Algorithm Race', `${leftAlgo} vs ${rightAlgo} (${size} items)`);
    }
    setIsPlaying((p) => !p);
  }

  function handleReset() {
    setIsPlaying(false);
    setLeftIdx(0);
    setRightIdx(0);
    setLeftTimeMs(null);
    setRightTimeMs(null);
    startTimeRef.current = 0;
  }

  const leftMeta = ALGORITHMS.find((a) => a.id === leftAlgo)!;
  const rightMeta = ALGORITHMS.find((a) => a.id === rightAlgo)!;

  const leftStep = leftSteps[Math.min(leftIdx, leftSteps.length - 1)];
  const rightStep = rightSteps[Math.min(rightIdx, rightSteps.length - 1)];

  const maxVal = Math.max(100, ...baseValues);

  let winnerLabel: string | null = null;
  if (leftFinished && rightFinished) {
    if (leftSteps.length < rightSteps.length) {
      winnerLabel = `${leftMeta.name} won in ${leftSteps.length} steps vs ${rightSteps.length} steps`;
    } else if (rightSteps.length < leftSteps.length) {
      winnerLabel = `${rightMeta.name} won in ${rightSteps.length} steps vs ${leftSteps.length} steps`;
    } else {
      winnerLabel = `Tie! Both completed in ${leftSteps.length} steps`;
    }
  }

  const renderLane = (
    title: string,
    algo: SortingAlgorithm,
    onAlgoChange: (a: SortingAlgorithm) => void,
    meta: (typeof ALGORITHMS)[number],
    step: AlgorithmStep<SortingStepState>,
    idx: number,
    totalSteps: number,
    finished: boolean,
    elapsedMs: number | null,
    accent: 'cyan' | 'purple',
  ) => {
    const pct = totalSteps > 1 ? Math.round((idx / (totalSteps - 1)) * 100) : 100;
    const state = step.state;
    return (
      <div className="rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 max-w-full">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{title}</span>
            <select
              value={algo}
              onChange={(e) => onAlgoChange(e.target.value as SortingAlgorithm)}
              aria-label={title}
              className="block max-w-full min-w-0 mt-0.5 px-2.5 py-1.5 rounded-lg text-sm font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              {ALGORITHMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-right font-mono text-xs tabular-nums">
            <span
              className={`font-semibold ${
                finished ? 'text-emerald-500' : accent === 'cyan' ? 'text-cyan-500' : 'text-purple-500'
              }`}
            >
              {finished ? 'Finished' : `${pct}%`}
            </span>
            <p className="text-[11px] text-slate-500">
              Step {idx + 1}/{totalSteps}
              {elapsedMs !== null ? ` · ${elapsedMs}ms` : ''}
            </p>
          </div>
        </div>

        {/* Live Bar Chart */}
        <div className="h-52 p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-end gap-1">
          {state.items.map((item, barIdx) => {
            const isSorted = state.sorted.includes(barIdx);
            const isSwapping = state.swapping.includes(barIdx);
            const isComparing = state.comparing.includes(barIdx);
            const isPivot = state.pivotIndex === barIdx;
            const heightPct = Math.max(8, Math.round((item.value / maxVal) * 100));

            let barColor = accent === 'cyan' ? 'bg-cyan-500/80' : 'bg-purple-500/80';
            if (isSorted) barColor = 'bg-emerald-400';
            else if (isSwapping) barColor = 'bg-rose-500';
            else if (isPivot) barColor = 'bg-fuchsia-400';
            else if (isComparing) barColor = 'bg-amber-400';

            return (
              <div
                key={`${item.id}-${barIdx}`}
                className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
                title={`[${barIdx}] = ${item.value}`}
              >
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t transition-all duration-75 ${barColor}`}
                />
              </div>
            );
          })}
        </div>

        {/* Live Metrics & Complexity */}
        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/80">
            <span className="text-[10px] text-slate-500 block">Comparisons</span>
            <span className="font-bold text-slate-900 dark:text-white">{state.comparisons}</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/80">
            <span className="text-[10px] text-slate-500 block">Writes / Swaps</span>
            <span className="font-bold text-slate-900 dark:text-white">{state.swaps}</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/80">
            <span className="text-[10px] text-slate-500 block">Avg / Space</span>
            <span className="font-bold text-cyan-600 dark:text-cyan-400">
              {meta.avg} · {meta.space}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Header & Quick Matchups */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-cyan-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Algorithm Race Arena
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Compare two sorting algorithms side-by-side on the exact same input array.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Bubble vs Selection', l: 'bubble' as const, r: 'selection' as const },
            { label: 'Merge vs Quick', l: 'merge' as const, r: 'quick' as const },
            { label: 'Insertion vs Heap', l: 'insertion' as const, r: 'heap' as const },
            { label: 'Counting vs Radix', l: 'counting' as const, r: 'radix' as const },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setLeftAlgo(preset.l);
                setRightAlgo(preset.r);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 ${
                leftAlgo === preset.l && rightAlgo === preset.r
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Winner Banner */}
      {winnerLabel && (
        <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Race Result: {winnerLabel}</span>
          </div>
          <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            {leftMeta.name}: {leftStep.state.comparisons} cmp / {leftStep.state.swaps} writes · {rightMeta.name}:{' '}
            {rightStep.state.comparisons} cmp / {rightStep.state.swaps} writes
          </span>
        </div>
      )}

      {/* Dual Race Lanes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderLane(
          'Lane A Algorithm',
          leftAlgo,
          setLeftAlgo,
          leftMeta,
          leftStep,
          leftIdx,
          leftSteps.length,
          leftFinished,
          leftTimeMs,
          'cyan',
        )}
        {renderLane(
          'Lane B Algorithm',
          rightAlgo,
          setRightAlgo,
          rightMeta,
          rightStep,
          rightIdx,
          rightSteps.length,
          rightFinished,
          rightTimeMs,
          'purple',
        )}
      </div>

      {/* Controls Bar */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartOrPause}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-600 to-purple-600 text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Pause Race' : leftFinished && rightFinished ? 'Replay Race' : 'Start Race'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => regenerate(size, 'random')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Randomize</span>
          </button>
          <button
            type="button"
            onClick={() => regenerate(size, 'reversed')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            <span>Reversed</span>
          </button>
          <button
            type="button"
            onClick={() => regenerate(size, 'nearly')}
            className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            Nearly Sorted
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <label className="inline-flex items-center gap-2">
            <span className="tabular-nums">Size ({size})</span>
            <input
              type="range"
              min={8}
              max={36}
              value={size}
              onChange={(e) => regenerate(Number(e.target.value), arrayMode)}
            />
          </label>
          <label className="inline-flex items-center gap-2">
            <span className="tabular-nums">Speed ({speed.toFixed(1)}x)</span>
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.5}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
