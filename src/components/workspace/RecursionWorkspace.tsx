import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { buildRecursionSteps, makeRecursionIdleStep } from '../../dsa/recursionEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, RecursionAlgorithm, RecursionStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { RecursionScene3D } from '../three/RecursionScene3D';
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

const REC_OPTIONS: { id: RecursionAlgorithm; label: string; opKey: string }[] = [
  { id: 'nqueens', label: 'N-Queens', opKey: 'rec-nqueens' },
  { id: 'subsets', label: 'Subsets (Power Set)', opKey: 'rec-subsets' },
  { id: 'permutations', label: 'Permutations', opKey: 'rec-permutations' },
];

export const RecursionWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [algorithm, setAlgorithm] = useState<RecursionAlgorithm>('nqueens');
  const [nVal, setNVal] = useState(4);

  const playback = useStepPlayback<RecursionStepState>(
    [makeRecursionIdleStep('nqueens', 4)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  function switchAlgorithm(nextAlg: RecursionAlgorithm) {
    const defaultN = nextAlg === 'nqueens' ? 4 : 3;
    setAlgorithm(nextAlg);
    setNVal(defaultN);
    playback.loadSteps([makeRecursionIdleStep(nextAlg, defaultN)], false);
  }

  function handleRun(alg: RecursionAlgorithm = algorithm) {
    const steps = buildRecursionSteps(alg, nVal);
    playback.loadSteps(steps);
    const label = REC_OPTIONS.find((o) => o.id === alg)?.label ?? alg;
    onInspect?.('Recursion & Backtracking', `${label} (N=${nVal})`);
    recordVisualizationOp('recursion', `Ran ${label} (N=${nVal})`);
  }

  const opKey = REC_OPTIONS.find((o) => o.id === algorithm)?.opKey ?? 'rec-nqueens';
  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {REC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => switchAlgorithm(opt.id)}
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

            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>N =</span>
                <select
                  value={nVal}
                  onChange={(e) => setNVal(Number(e.target.value))}
                  className="px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {algorithm === 'nqueens' ? (
                    <>
                      <option value={4}>4</option>
                      <option value={5}>5</option>
                    </>
                  ) : algorithm === 'subsets' ? (
                    <>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                      <option value={4}>4</option>
                    </>
                  ) : (
                    <>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                    </>
                  )}
                </select>
              </label>

              <button
                type="button"
                onClick={() => handleRun(algorithm)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Backtracking</span>
              </button>

              <button
                type="button"
                onClick={() => playback.loadSteps([makeRecursionIdleStep(algorithm, nVal)], false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-[11px] font-mono text-purple-700 dark:text-purple-300 truncate">
            Call Stack ({curr.state.callStack.length}): {curr.state.callStack.join(' → ') || 'empty'}
          </div>
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={algorithm === 'nqueens' ? [0, 5.2, 6.2] : [0, 1.0, 10.6]}
            cameraTarget={[0, 0, 0]}
            caption={curr.description}
          >
            <RecursionScene3D state={curr.state} />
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
        moduleName="Recursion & Backtracking"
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
