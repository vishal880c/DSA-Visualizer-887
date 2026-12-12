import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { buildGreedySteps, makeGreedyIdleStep } from '../../dsa/greedyEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, GreedyAlgorithm, GreedyStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { GreedyScene3D } from '../three/GreedyScene3D';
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

const GREEDY_OPTIONS: { id: GreedyAlgorithm; label: string; opKey: string }[] = [
  { id: 'activity', label: 'Activity Selection', opKey: 'greedy-activity' },
  { id: 'fractional-knapsack', label: 'Fractional Knapsack', opKey: 'greedy-knapsack' },
  { id: 'huffman', label: 'Huffman Coding', opKey: 'greedy-huffman' },
];

export const GreedyWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [algorithm, setAlgorithm] = useState<GreedyAlgorithm>('activity');
  const [capacity, setCapacity] = useState(50);

  const playback = useStepPlayback<GreedyStepState>(
    [makeGreedyIdleStep('activity')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  function switchAlg(nextAlg: GreedyAlgorithm) {
    setAlgorithm(nextAlg);
    playback.loadSteps([makeGreedyIdleStep(nextAlg)], false);
  }

  function handleRun(alg: GreedyAlgorithm = algorithm) {
    const steps = buildGreedySteps(alg, capacity);
    playback.loadSteps(steps);
    const label = GREEDY_OPTIONS.find((o) => o.id === alg)?.label ?? alg;
    onInspect?.('Greedy Algorithm', label);
    recordVisualizationOp('greedy', `Ran Greedy ${label}`);
  }

  const opKey = GREEDY_OPTIONS.find((o) => o.id === algorithm)?.opKey ?? 'greedy-activity';
  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {GREEDY_OPTIONS.map((opt) => (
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

            <div className="flex items-center gap-2">
              {algorithm === 'fractional-knapsack' && (
                <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span>Capacity =</span>
                  <input
                    type="number"
                    min={15}
                    max={60}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value) || 50)}
                    className="w-16 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </label>
              )}

              <button
                type="button"
                onClick={() => handleRun(algorithm)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Greedy</span>
              </button>

              <button
                type="button"
                onClick={() => playback.loadSteps([makeGreedyIdleStep(algorithm)], false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {algorithm === 'huffman' && Object.keys(curr.state.huffmanCodes).length > 0 && (
            <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Codes: {Object.entries(curr.state.huffmanCodes).map(([k, v]) => `${k}:${v}`).join(' · ')}
            </div>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.5, 10.6]}
            cameraTarget={[0, 0.2, 0]}
            caption={curr.description}
          >
            <GreedyScene3D state={curr.state} />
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
        moduleName="Greedy Algorithms"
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
