import React, { useMemo, useState } from 'react';
import {
  Table2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';
import {
  DRY_RUN_ALGORITHMS,
  buildDryRunSteps,
  type DryRunAlgoId,
} from '../../dsa/dryRunEngine';
import { useStepPlayback } from '../../hooks/useStepPlayback';

interface DryRunViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

export const DryRunView: React.FC<DryRunViewProps> = ({ defaultLanguage, onInspect }) => {
  const [algoId, setAlgoId] = useState<DryRunAlgoId>('two-sum');
  const [codeLang, setCodeLang] = useState<CodeLanguage>(defaultLanguage);

  const meta = useMemo(
    () => DRY_RUN_ALGORITHMS.find((a) => a.id === algoId) ?? DRY_RUN_ALGORITHMS[0],
    [algoId],
  );

  const [arrayInput, setArrayInput] = useState(meta.defaultArray);
  const [targetInput, setTargetInput] = useState(meta.defaultTarget);

  const initialSteps = useMemo(
    () => buildDryRunSteps(algoId, arrayInput, targetInput),
    [algoId, arrayInput, targetInput],
  );

  const playback = useStepPlayback(initialSteps, 1, false);

  function selectAlgorithm(nextId: DryRunAlgoId) {
    const nextMeta = DRY_RUN_ALGORITHMS.find((a) => a.id === nextId) ?? DRY_RUN_ALGORITHMS[0];
    setAlgoId(nextId);
    setArrayInput(nextMeta.defaultArray);
    setTargetInput(nextMeta.defaultTarget);
    playback.loadSteps(buildDryRunSteps(nextId, nextMeta.defaultArray, nextMeta.defaultTarget), false);
    onInspect?.('Dry Run Selected', nextMeta.title);
  }

  function handleRegenerate() {
    playback.loadSteps(buildDryRunSteps(algoId, arrayInput, targetInput), false);
    onInspect?.('Dry Run Generated', `${meta.title} (${arrayInput})`);
  }

  const codeLines = codeLang === 'java' ? meta.javaCode : meta.pythonCode;
  const activeLine =
    codeLang === 'java' ? playback.currentStep?.activeLineJava : playback.currentStep?.activeLinePython;
  const curState = playback.currentStep?.state;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Header & Input Configurator */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Table2 className="w-5 h-5 text-cyan-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Dry Run Table Generator
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Trace every iteration, variable mutation, condition check, and call stack frame row-by-row.
            </p>
          </div>

          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCodeLang('java')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                codeLang === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-500'
              }`}
            >
              Java
            </button>
            <button
              type="button"
              onClick={() => setCodeLang('python')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                codeLang === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-500'
              }`}
            >
              Python
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-auto sm:min-w-[200px]">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
              Algorithm
            </label>
            <select
              value={algoId}
              onChange={(e) => selectAlgorithm(e.target.value as DryRunAlgoId)}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              {DRY_RUN_ALGORITHMS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto flex-1 sm:min-w-[200px]">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
              {algoId === 'factorial-rec'
                ? 'Input n (1..6)'
                : algoId === 'knapsack-dp'
                  ? 'Item Weights (comma-separated)'
                  : 'Input Array'}
            </label>
            <input
              type="text"
              value={arrayInput}
              onChange={(e) => setArrayInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-xs font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          {meta.needsTarget && (
            <div className="w-32">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {meta.targetLabel}
              </label>
              <input
                type="text"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs font-mono border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleRegenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate Table</span>
          </button>
        </div>
      </div>

      {/* Synced Trace Table + Code + Variable Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left/Center: Interactive Dry Run Trace Table */}
        <div className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 dark:text-white">
              Execution Trace Matrix ({playback.steps.length} rows)
            </span>
            <span className="font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
              Active Row: #{playback.currentIndex + 1}
            </span>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Step</th>
                  <th className="py-2.5 px-3">Iter / Index</th>
                  <th className="py-2.5 px-3">Condition</th>
                  <th className="py-2.5 px-3">Variables</th>
                  <th className="py-2.5 px-3">Array / State</th>
                  <th className="py-2.5 px-3">Output</th>
                </tr>
              </thead>
              <tbody>
                {playback.steps.map((st, idx) => {
                  const isActive = idx === playback.currentIndex;
                  return (
                    <tr
                      key={st.id}
                      onClick={() => playback.seek(idx)}
                      className={`border-b border-slate-100 dark:border-slate-800/70 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-cyan-500/15 text-slate-950 dark:text-white'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <td className="py-2 px-3 font-bold text-cyan-600 dark:text-cyan-400">{idx + 1}</td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {st.state.iteration} · {st.state.indexLabel}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">{st.state.condition}</td>
                      <td className="py-2 px-3 max-w-[220px] truncate">
                        {Object.entries(st.state.variables)
                          .map(([k, v]) => `${k}=${v}`)
                          .join(', ')}
                      </td>
                      <td className="py-2 px-3 max-w-[180px] truncate">{st.state.arrayState}</td>
                      <td className="py-2 px-3 font-semibold text-emerald-600 dark:text-emerald-400">
                        {st.state.output}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Synced Code & Variable State Inspector */}
        <div className="xl:col-span-4 space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 space-y-3">
            <span className="text-xs font-semibold text-slate-800 dark:text-white block">
              Synced Code ({codeLang === 'java' ? 'Java' : 'Python'})
            </span>
            <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs space-y-1 border border-slate-800">
              {codeLines.map((line, idx) => {
                const ln = idx + 1;
                const active = activeLine === ln;
                return (
                  <div
                    key={ln}
                    className={`flex items-start gap-2 px-2 py-1 rounded ${
                      active ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40' : 'text-slate-300'
                    }`}
                  >
                    <span className="w-4 text-right text-slate-500 select-none">{ln}</span>
                    <span className="whitespace-pre-wrap">{line}</span>
                  </div>
                );
              })}
            </div>
            <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-200">
              {playback.currentStep?.description}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-purple-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 space-y-2.5">
            <span className="text-xs font-semibold text-slate-800 dark:text-white block">
              Active Variable State
            </span>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              {curState &&
                Object.entries(curState.variables).map(([k, v]) => (
                  <div
                    key={k}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <span className="text-[10px] text-slate-500 block">{k}</span>
                    <span className="font-semibold text-purple-600 dark:text-purple-300 break-all">{String(v)}</span>
                  </div>
                ))}
            </div>
            {curState && (
              <div className="p-2 rounded-lg bg-slate-950 text-cyan-300 font-mono text-[11px]">
                Call Stack: {curState.callStack}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step Controls */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playback.reset}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={playback.prev}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Previous row"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={playback.isPlaying ? playback.pause : playback.play}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
          >
            {playback.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{playback.isPlaying ? 'Pause' : 'Auto Trace'}</span>
          </button>
          <button
            type="button"
            onClick={playback.next}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Next row"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Speed ({playback.speed.toFixed(1)}x)</span>
          <input
            type="range"
            min={0.5}
            max={3}
            step={0.5}
            value={playback.speed}
            onChange={(e) => playback.setSpeed(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
};
