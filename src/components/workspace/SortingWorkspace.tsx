import React, { useState } from 'react';
import { PlayCircle, Shuffle } from 'lucide-react';
import { parseCustomArrayInput } from '../../dsa/arrayEngine';
import { buildSortingSteps, createSortingItems } from '../../dsa/sortingEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, CodeLanguage, SortingAlgorithm, SortingStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { SortingScene3D } from '../three/SortingScene3D';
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

const ALGO_OPTIONS: { id: SortingAlgorithm; label: string; codeKey: string }[] = [
  { id: 'bubble', label: 'Bubble Sort', codeKey: 'sort-bubble' },
  { id: 'selection', label: 'Selection Sort', codeKey: 'sort-selection' },
  { id: 'insertion', label: 'Insertion Sort', codeKey: 'sort-insertion' },
  { id: 'merge', label: 'Merge Sort', codeKey: 'sort-merge' },
  { id: 'quick', label: 'Quick Sort', codeKey: 'sort-quick' },
  { id: 'heap', label: 'Heap Sort', codeKey: 'sort-heap' },
  { id: 'counting', label: 'Counting Sort', codeKey: 'sort-counting' },
  { id: 'radix', label: 'Radix Sort', codeKey: 'sort-radix' },
];

function makeIdleStep(items: { id: string; value: number }[], algoLabel: string): AlgorithmStep<SortingStepState> {
  return {
    id: 0,
    description: `${algoLabel} ready on [${items.map((x) => x.value).join(', ')}]. Click Sort Now or step through.`,
    state: {
      items,
      comparing: [],
      swapping: [],
      sorted: [],
      activeRange: null,
      writingIndex: null,
      comparisons: 0,
      swaps: 0,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `[${items.map((x) => x.value).join(', ')}] · length ${items.length}`,
    tone: 'idle',
  };
}

export const SortingWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const defaultValues = [42, 18, 75, 29, 64, 11, 53, 37];
  const [algorithm, setAlgorithm] = useState<SortingAlgorithm>('bubble');
  const [customInput, setCustomInput] = useState(defaultValues.join(', '));
  const [baseItems, setBaseItems] = useState(() => createSortingItems(defaultValues));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeMeta = ALGO_OPTIONS.find((a) => a.id === algorithm) ?? ALGO_OPTIONS[0];

  const playback = useStepPlayback<SortingStepState>(
    buildSortingSteps(baseItems, 'bubble'),
    defaultSpeed,
    false,
    onStepAdvance,
  );

  function runSortWith(items: { id: string; value: number }[], algo: SortingAlgorithm, shouldPlay: boolean) {
    const steps = buildSortingSteps(items, algo);
    playback.loadSteps(steps, shouldPlay);
  }

  function handleSelectAlgorithm(algo: SortingAlgorithm) {
    setAlgorithm(algo);
    setErrorMsg(null);
    runSortWith(baseItems, algo, false);
  }

  function handleApplyCustom() {
    const { values, error } = parseCustomArrayInput(customInput, 12);
    if (error) {
      setErrorMsg(error);
      return;
    }
    setErrorMsg(null);
    const fresh = createSortingItems(values);
    setBaseItems(fresh);
    runSortWith(fresh, algorithm, false);
  }

  function handleRandomize() {
    setErrorMsg(null);
    const vals = Array.from({ length: 8 }, () => Math.floor(Math.random() * 85) + 10);
    setCustomInput(vals.join(', '));
    const fresh = createSortingItems(vals);
    setBaseItems(fresh);
    runSortWith(fresh, algorithm, false);
  }

  function handleSortNow() {
    setErrorMsg(null);
    runSortWith(baseItems, algorithm, true);
    onInspect?.('Run Sort', `${activeMeta.label} on [${baseItems.map((i) => i.value).join(', ')}]`);
    recordVisualizationOp('sorting', `Ran ${activeMeta.label}`);
  }

  const snippet = CODE_CATALOG[activeMeta.codeKey];
  const curr = playback.currentStep ?? makeIdleStep(baseItems, activeMeta.label);

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Algorithm selector */}
            <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {ALGO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectAlgorithm(opt.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    algorithm === opt.id
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              <span>Comparisons: {curr.state.comparisons}</span>
              <span>Writes: {curr.state.swaps}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              aria-label="Custom sorting array"
              placeholder="e.g. 42, 18, 75, 29"
              className="w-full sm:w-auto flex-1 min-w-0 sm:min-w-[180px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleApplyCustom}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Set Array
            </button>
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Randomize</span>
            </button>
            <button
              type="button"
              onClick={handleSortNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Run {activeMeta.label}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 3.6, 11.4]}
            cameraTarget={[0, 0.4, 0]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Add numbers above to visualize sorting."
          >
            <SortingScene3D state={curr.state} />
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
        moduleName="Sorting Algorithms"
        operationName={activeMeta.label}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          comparisons: curr.state.comparisons,
          writes: curr.state.swaps,
          sortedCount: curr.state.sorted.length,
        }}
        steps={playback.steps}
        currentStepIndex={playback.currentIndex}
        onSeekStep={playback.seek}
        onQuizSolved={onQuizSolved}
        onInspect={onInspect}
      />
    </div>
  );
};
