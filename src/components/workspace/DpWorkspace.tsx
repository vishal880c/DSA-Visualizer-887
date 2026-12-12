import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { buildDpSteps, makeDpIdleStep } from '../../dsa/dpEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, DpAlgorithm, DpStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { DpScene3D } from '../three/DpScene3D';
import { PlaybackControls } from './PlaybackControls';
import { InspectorPanel } from './InspectorPanel';

interface WorkspaceSharedProps {
  isDark: boolean;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
  defaultSpeed: number;
  autoPlay: boolean;
  onStepAdvance: () => void;
  onQuizSolved: () => void;
  onInspect?: (action: string, details: string) => void;
}

const DP_OPTIONS: { id: DpAlgorithm; label: string; opKey: string }[] = [
  { id: 'fibonacci', label: 'Fibonacci DP', opKey: 'dp-fib' },
  { id: 'knapsack', label: '0/1 Knapsack', opKey: 'dp-knapsack' },
  { id: 'lcs', label: 'LCS (Strings)', opKey: 'dp-lcs' },
  { id: 'coin-change', label: 'Coin Change', opKey: 'dp-coin' },
];

export const DpWorkspace: React.FC<WorkspaceSharedProps> = ({
  isDark,
  language,
  onLanguageChange,
  defaultSpeed,
  autoPlay,
  onStepAdvance,
  onQuizSolved,
  onInspect,
}) => {
  const { recordVisualizationOp } = useProgress();
  const [algorithm, setAlgorithm] = useState<DpAlgorithm>('knapsack');
  const [s1Input, setS1Input] = useState('ABCE');
  const [s2Input, setS2Input] = useState('ACDE');
  const [fibN, setFibN] = useState(7);

  const playback = useStepPlayback<DpStepState>(
    [makeDpIdleStep('knapsack')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  function switchAlg(nextAlg: DpAlgorithm) {
    setAlgorithm(nextAlg);
    playback.loadSteps([makeDpIdleStep(nextAlg)], false);
  }

  function handleRun(alg: DpAlgorithm = algorithm) {
    const steps = buildDpSteps(alg, { n: fibN, s1: s1Input, s2: s2Input, amount: 6 });
    playback.loadSteps(steps);
    const label = DP_OPTIONS.find((o) => o.id === alg)?.label ?? alg;
    onInspect?.('Dynamic Programming', label);
    recordVisualizationOp('dp', `Ran ${label} DP table`);
  }

  const opKey = DP_OPTIONS.find((o) => o.id === algorithm)?.opKey ?? 'dp-knapsack';
  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {DP_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => switchAlg(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    algorithm === opt.id
                      ? 'bg-cyan-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {algorithm === 'fibonacci' && (
                <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span>n =</span>
                  <input
                    type="number"
                    min={4}
                    max={9}
                    value={fibN}
                    onChange={(e) => setFibN(Number(e.target.value) || 7)}
                    className="w-14 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </label>
              )}

              {algorithm === 'lcs' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={5}
                    value={s1Input}
                    onChange={(e) => setS1Input(e.target.value)}
                    aria-label="LCS string 1"
                    className="w-16 px-2 py-1 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    maxLength={5}
                    value={s2Input}
                    onChange={(e) => setS2Input(e.target.value)}
                    aria-label="LCS string 2"
                    className="w-16 px-2 py-1 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => handleRun(algorithm)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run DP Table</span>
              </button>

              <button
                type="button"
                onClick={() => playback.loadSteps([makeDpIdleStep(algorithm)], false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
            <span>Result: {curr.state.answerLabel}</span>
            <span className="text-slate-500 dark:text-slate-400">
              Cyan: Active Cell · Purple: Dependencies · Emerald: Optimal Traceback
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 5.4, 7.6]}
            cameraTarget={[0, -0.2, 0]}
            caption={curr.description}
          >
            <DpScene3D state={curr.state} />
          </VisualizerCanvas>
        </div>

        <PlaybackControls
          isPlaying={playback.isPlaying}
          currentStepIndex={playback.currentIndex}
          totalSteps={playback.steps.length}
          speed={playback.speed}
          onPlay={playback.play}
          onPause={playback.pause}
          onNext={playback.next}
          onPrev={playback.prev}
          onReset={playback.reset}
          onSeek={playback.seek}
          onSpeedChange={playback.setSpeed}
        />
      </div>

      <InspectorPanel
        moduleName="Dynamic Programming"
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables}
        steps={playback.steps}
        currentStepIndex={playback.currentIndex}
        onSeekStep={playback.seek}
        onQuizSolved={onQuizSolved}
        onInspect={onInspect}
      />
    </div>
  );
};
