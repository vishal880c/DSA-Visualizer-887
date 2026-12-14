import React, { useState } from 'react';
import { Search, Shuffle } from 'lucide-react';
import { parseCustomArrayInput } from '../../dsa/arrayEngine';
import { buildSearchingSteps, createSearchingItems } from '../../dsa/searchingEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, SearchingAlgorithm, SearchingStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { SearchingScene3D } from '../three/SearchingScene3D';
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

export const SearchingWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const defaultValues = [8, 15, 23, 34, 42, 56, 71, 89];
  const [algorithm, setAlgorithm] = useState<SearchingAlgorithm>('binary');
  const [customInput, setCustomInput] = useState(defaultValues.join(', '));
  const [targetInput, setTargetInput] = useState('56');
  const [baseItems, setBaseItems] = useState(() => createSearchingItems(defaultValues));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playback = useStepPlayback<SearchingStepState>(
    buildSearchingSteps(baseItems, 56, 'binary'),
    defaultSpeed,
    false,
    onStepAdvance,
  );

  function executeSearch(items: { id: string; value: number }[], target: number, algo: SearchingAlgorithm, playNow: boolean) {
    const steps = buildSearchingSteps(items, target, algo);
    playback.loadSteps(steps, playNow);
  }

  function handleSelectAlgo(algo: SearchingAlgorithm) {
    setAlgorithm(algo);
    setErrorMsg(null);
    const t = Number(targetInput.trim());
    const safeTarget = Number.isInteger(t) ? t : baseItems[0]?.value ?? 0;
    executeSearch(baseItems, safeTarget, algo, false);
  }

  function handleApplyCustom() {
    const { values, error } = parseCustomArrayInput(customInput, 12);
    if (error) {
      setErrorMsg(error);
      return;
    }
    setErrorMsg(null);
    const fresh = createSearchingItems(values);
    setBaseItems(fresh);
    const t = Number(targetInput.trim());
    const safeTarget = Number.isInteger(t) ? t : values[0];
    executeSearch(fresh, safeTarget, algorithm, false);
  }

  function handleRandomize() {
    setErrorMsg(null);
    const vals = Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5);
    if (algorithm === 'binary') vals.sort((a, b) => a - b);
    setCustomInput(vals.join(', '));
    const chosenTarget = vals[Math.floor(Math.random() * vals.length)];
    setTargetInput(String(chosenTarget));
    const fresh = createSearchingItems(vals);
    setBaseItems(fresh);
    executeSearch(fresh, chosenTarget, algorithm, false);
  }

  function handleSearchNow() {
    const t = Number(targetInput.trim());
    if (!Number.isInteger(t) || t < -999 || t > 999) {
      setErrorMsg('Target must be an integer between -999 and 999.');
      return;
    }
    setErrorMsg(null);
    executeSearch(baseItems, t, algorithm, true);
    onInspect?.(
      algorithm === 'linear' ? 'Linear Search' : 'Binary Search',
      `Searched for target ${t} in [${baseItems.map((i) => i.value).join(', ')}]`,
    );
    recordVisualizationOp(
      'searching',
      `Ran ${algorithm === 'linear' ? 'Linear' : 'Binary'} Search for ${t}`,
    );
  }

  const codeKey = algorithm === 'linear' ? 'search-linear' : 'search-binary';
  const snippet = CODE_CATALOG[codeKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleSelectAlgo('linear')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  algorithm === 'linear'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Linear Search
              </button>
              <button
                type="button"
                onClick={() => handleSelectAlgo('binary')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  algorithm === 'binary'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Binary Search
              </button>
            </div>

            {algorithm === 'binary' && (
              <span className="text-xs text-slate-500 dark:text-cyan-400/90 font-mono">
                Sorted invariant enforced automatically
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              aria-label="Search array input"
              placeholder="e.g. 8, 15, 23, 34, 42"
              className="w-full sm:w-auto flex-1 min-w-0 sm:min-w-[160px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Random</span>
            </button>

            <div className="flex items-center gap-1.5">
              <label htmlFor="search-target" className="text-xs text-slate-500 dark:text-slate-400">
                Target
              </label>
              <input
                id="search-target"
                type="number"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-16 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={handleSearchNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 3.2, 11.2]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Add numbers above to visualize searching."
          >
            <SearchingScene3D state={curr.state} />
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
        moduleName="Searching Algorithms"
        operationName={algorithm === 'linear' ? 'Linear Search' : 'Binary Search'}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          target: curr.state.target,
          low: curr.state.low ?? '—',
          mid: curr.state.mid ?? '—',
          high: curr.state.high ?? '—',
          foundIndex: curr.state.foundIndex ?? '—',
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
