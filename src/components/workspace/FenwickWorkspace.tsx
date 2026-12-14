import React, { useState } from 'react';
import { PlusCircle, Search, RotateCcw } from 'lucide-react';
import {
  buildFenwickQuerySteps,
  buildFenwickUpdateSteps,
  makeFenwickIdleStep,
} from '../../dsa/fenwickEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, FenwickStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { FenwickScene3D } from '../three/FenwickScene3D';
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

export const FenwickWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialArr = React.useMemo(() => [3, 2, 5, 1, 6, 4, 8, 2], []);
  const [queryIdx, setQueryIdx] = useState('7');
  const [updateIdx, setUpdateIdx] = useState('3');
  const [deltaInput, setDeltaInput] = useState('4');
  const [opKey, setOpKey] = useState<'fenwick-query' | 'fenwick-update' | 'fenwick-build'>('fenwick-query');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playback = useStepPlayback<FenwickStepState>(
    [makeFenwickIdleStep(initialArr)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const currentArr = playback.steps[playback.steps.length - 1]?.state.baseArray ?? initialArr;

  function handleQuery() {
    const idx = Number(queryIdx);
    if (!Number.isInteger(idx) || idx < 1 || idx > currentArr.length) {
      setErrorMsg(`1-indexed query i must be between 1 and ${currentArr.length}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('fenwick-query');
    playback.loadSteps(buildFenwickQuerySteps(currentArr, idx));
    onInspect?.('Fenwick Prefix Query', `PrefixSum(1..${idx})`);
    recordVisualizationOp('fenwick-tree', `Fenwick PrefixSum(${idx})`);
  }

  function handleUpdate() {
    const idx = Number(updateIdx);
    const delta = Number(deltaInput);
    if (!Number.isInteger(idx) || idx < 1 || idx > currentArr.length || !Number.isInteger(delta)) {
      setErrorMsg(`Index must be 1..${currentArr.length} and delta an integer.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('fenwick-update');
    playback.loadSteps(buildFenwickUpdateSteps(currentArr, idx, delta));
    onInspect?.('Fenwick Point Add', `add(${idx}, ${delta})`);
    recordVisualizationOp('fenwick-tree', `Fenwick Add(${idx}, ${delta})`);
  }

  function handleReset() {
    setErrorMsg(null);
    playback.loadSteps([makeFenwickIdleStep(initialArr)], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Prefix i (1..8)</span>
              <input
                type="number"
                value={queryIdx}
                onChange={(e) => setQueryIdx(e.target.value)}
                className="w-14 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={handleQuery}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Prefix Sum</span>
              </button>

              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500">Idx</span>
                <input
                  type="number"
                  value={updateIdx}
                  onChange={(e) => setUpdateIdx(e.target.value)}
                  className="w-12 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <span className="text-xs text-slate-500">Δ</span>
                <input
                  type="number"
                  value={deltaInput}
                  onChange={(e) => setDeltaInput(e.target.value)}
                  className="w-14 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleUpdate}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add Delta</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-cyan-400">{curr.state.binaryLabel}</span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            </div>
          </div>
          {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 2.2, 11.6]}
            caption={curr.description}
          >
            <FenwickScene3D state={curr.state} />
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
        moduleName="Fenwick Tree (BIT)"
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
