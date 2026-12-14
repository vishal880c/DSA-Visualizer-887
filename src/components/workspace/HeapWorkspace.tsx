import React, { useState } from 'react';
import { Plus, ArrowUpFromLine, Hammer, RotateCcw } from 'lucide-react';
import {
  buildHeapExtractSteps,
  buildHeapInsertSteps,
  buildHeapifyArraySteps,
  createHeapItems,
  heapifyRaw,
  makeHeapIdleStep,
} from '../../dsa/heapEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, HeapMode, HeapStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { HeapScene3D } from '../three/HeapScene3D';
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

const DEFAULT_VALUES = [12, 24, 19, 38, 45, 31, 52];

export const HeapWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [mode, setMode] = useState<HeapMode>('min');
  const [valueInput, setValueInput] = useState('9');
  const [arrayInput, setArrayInput] = useState('40, 15, 28, 7, 52, 19, 11');
  const [opKey, setOpKey] = useState<'heap-insert' | 'heap-extract' | 'heap-build'>('heap-insert');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initialItems = React.useMemo(() => createHeapItems(heapifyRaw(DEFAULT_VALUES, 'min')), []);
  const playback = useStepPlayback<HeapStepState>(
    [makeHeapIdleStep(initialItems, 'min')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestItems = playback.steps[playback.steps.length - 1]?.state.items ?? [];

  function switchMode(nextMode: HeapMode) {
    setMode(nextMode);
    setErrorMsg(null);
    const rebuilt = createHeapItems(heapifyRaw(latestItems.map((i) => i.value), nextMode));
    playback.loadSteps([makeHeapIdleStep(rebuilt, nextMode)], false);
  }

  function handlePush() {
    const val = Number(valueInput.trim());
    if (!Number.isInteger(val) || val < -999 || val > 999) {
      setErrorMsg('Enter an integer between -999 and 999.');
      return;
    }
    setErrorMsg(null);
    setOpKey('heap-insert');
    playback.loadSteps(buildHeapInsertSteps(latestItems, val, mode));
    onInspect?.('Heap Push', `Pushed ${val} into ${mode}-heap`);
    recordVisualizationOp('heap', `Pushed ${val} into ${mode === 'min' ? 'Min' : 'Max'}-Heap`);
  }

  function handleExtract() {
    if (latestItems.length === 0) {
      setErrorMsg('Heap is empty.');
      return;
    }
    setErrorMsg(null);
    setOpKey('heap-extract');
    playback.loadSteps(buildHeapExtractSteps(latestItems, mode));
    onInspect?.('Heap Extract', `Extracted root from ${mode}-heap`);
    recordVisualizationOp('heap', `Extracted root from ${mode === 'min' ? 'Min' : 'Max'}-Heap`);
  }

  function handleBuildHeap() {
    const nums = arrayInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= -999 && n <= 999)
      .slice(0, 15);
    if (nums.length < 2) {
      setErrorMsg('Provide 2 to 15 comma-separated integers.');
      return;
    }
    setErrorMsg(null);
    setOpKey('heap-build');
    playback.loadSteps(buildHeapifyArraySteps(nums, mode));
    onInspect?.('Build Heap', `Floyd heapify (${nums.length} items)`);
    recordVisualizationOp('heap', `Ran Floyd's O(n) Build-Heap`);
  }

  function handleReset() {
    setErrorMsg(null);
    const items = createHeapItems(heapifyRaw(DEFAULT_VALUES, mode));
    playback.loadSteps([makeHeapIdleStep(items, mode)], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => switchMode('min')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'min' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Min-Heap (PQ)
              </button>
              <button
                type="button"
                onClick={() => switchMode('max')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  mode === 'max' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Max-Heap (PQ)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                aria-label="Heap push value"
                className="w-16 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handlePush}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Push (Sift Up)</span>
              </button>
              <button
                type="button"
                onClick={handleExtract}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer whitespace-nowrap"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Extract {mode === 'min' ? 'Min' : 'Max'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex flex-wrap flex-1 w-full sm:w-auto min-w-0 items-center gap-2">
              <input
                type="text"
                value={arrayInput}
                onChange={(e) => setArrayInput(e.target.value)}
                aria-label="Custom heap array"
                className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleBuildHeap}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer whitespace-nowrap"
              >
                <Hammer className="w-3.5 h-3.5" />
                <span>Build Heap O(n)</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
          {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.4, 11.4]}
            cameraTarget={[0, 0.2, 0]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Heap is empty. Push a value or run Build Heap."
          >
            <HeapScene3D state={curr.state} />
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
        moduleName="Heap & Priority Queue"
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
