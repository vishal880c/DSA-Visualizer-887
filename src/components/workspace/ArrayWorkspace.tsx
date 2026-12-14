import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Search, Shuffle } from 'lucide-react';
import {
  buildArrayDeleteSteps,
  buildArrayInsertSteps,
  buildArraySearchSteps,
  buildArrayUpdateSteps,
  createArrayItems,
  parseCustomArrayInput,
} from '../../dsa/arrayEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, ArrayStepState, CodeLanguage } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { ArrayScene3D } from '../three/ArrayScene3D';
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

function makeIdleStep(items: { id: string; value: number }[]): AlgorithmStep<ArrayStepState> {
  return {
    id: 0,
    description: `Array ready with ${items.length} elements. Choose Insert, Delete, Update, or Search.`,
    state: {
      items,
      activeIndex: null,
      secondaryIndex: null,
      foundIndex: null,
      shiftingIndices: [],
      insertedIndex: null,
      deletedIndex: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `[${items.map((i) => i.value).join(', ')}] (length ${items.length})`,
    tone: 'idle',
  };
}

export const ArrayWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialItems = React.useMemo(() => createArrayItems([14, 28, 7, 42, 19, 35]), []);
  const [customInput, setCustomInput] = useState('14, 28, 7, 42, 19, 35');
  const [valueInput, setValueInput] = useState('55');
  const [indexInput, setIndexInput] = useState('2');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<'array-insert' | 'array-delete' | 'array-update' | 'array-search'>('array-insert');

  const playback = useStepPlayback<ArrayStepState>(
    [makeIdleStep(initialItems)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestItems = playback.steps[playback.steps.length - 1]?.state.items ?? [];

  function handleApplyCustomArray() {
    const { values, error } = parseCustomArrayInput(customInput, 12);
    if (error) {
      setErrorMsg(error);
      return;
    }
    setErrorMsg(null);
    const next = createArrayItems(values);
    playback.loadSteps([makeIdleStep(next)], false);
    onInspect?.('Set Array', `Values [${values.join(', ')}]`);
  }

  function handleRandomize() {
    setErrorMsg(null);
    const len = 6;
    const vals = Array.from({ length: len }, () => Math.floor(Math.random() * 90) + 5);
    setCustomInput(vals.join(', '));
    const next = createArrayItems(vals);
    playback.loadSteps([makeIdleStep(next)], false);
  }

  function parseIntVal(raw: string, label: string): number | null {
    const num = Number(raw.trim());
    if (!Number.isInteger(num) || num < -999 || num > 999) {
      setErrorMsg(`${label} must be an integer between -999 and 999.`);
      return null;
    }
    return num;
  }

  function handleInsert() {
    if (latestItems.length >= 12) {
      setErrorMsg('Maximum 12 elements reached for clear 3D layout.');
      return;
    }
    const val = parseIntVal(valueInput, 'Value');
    if (val === null) return;
    const idx = Number(indexInput.trim());
    if (!Number.isInteger(idx) || idx < 0 || idx > latestItems.length) {
      setErrorMsg(`Insert index must be between 0 and ${latestItems.length}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('array-insert');
    playback.loadSteps(buildArrayInsertSteps(latestItems, idx, val));
    onInspect?.('Insert', `Inserted ${val} at index ${idx}`);
    recordVisualizationOp('arrays', `Array Insert ${val} at [${idx}]`);
  }

  function handleDelete() {
    if (latestItems.length === 0) {
      setErrorMsg('Array is already empty.');
      return;
    }
    const idx = Number(indexInput.trim());
    if (!Number.isInteger(idx) || idx < 0 || idx >= latestItems.length) {
      setErrorMsg(`Delete index must be between 0 and ${latestItems.length - 1}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('array-delete');
    playback.loadSteps(buildArrayDeleteSteps(latestItems, idx));
    onInspect?.('Delete', `Deleted element at index ${idx}`);
    recordVisualizationOp('arrays', `Array Delete at [${idx}]`);
  }

  function handleUpdate() {
    if (latestItems.length === 0) {
      setErrorMsg('Array is empty. Insert an element first.');
      return;
    }
    const val = parseIntVal(valueInput, 'Value');
    if (val === null) return;
    const idx = Number(indexInput.trim());
    if (!Number.isInteger(idx) || idx < 0 || idx >= latestItems.length) {
      setErrorMsg(`Update index must be between 0 and ${latestItems.length - 1}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('array-update');
    playback.loadSteps(buildArrayUpdateSteps(latestItems, idx, val));
    onInspect?.('Update', `Updated index ${idx} to ${val}`);
    recordVisualizationOp('arrays', `Array Update [${idx}] = ${val}`);
  }

  function handleSearch() {
    if (latestItems.length === 0) {
      setErrorMsg('Array is empty. Add elements before searching.');
      return;
    }
    const val = parseIntVal(valueInput, 'Search target');
    if (val === null) return;
    setErrorMsg(null);
    setOpKey('array-search');
    playback.loadSteps(buildArraySearchSteps(latestItems, val));
    onInspect?.('Search', `Linear scan for ${val} in array`);
    recordVisualizationOp('arrays', `Array Search for ${val}`);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-3 sm:gap-4 p-3 sm:p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      {/* Center Visualization Column */}
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[460px] sm:min-h-[540px] xl:min-h-0">
        {/* Operation Toolbar */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1 min-w-0">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="e.g. 14, 28, 7, 42"
                aria-label="Custom array values"
                className="flex-1 min-w-[120px] px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={handleApplyCustomArray}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors cursor-pointer whitespace-nowrap"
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
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Val</span>
                <input
                  type="number"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  aria-label="Array value"
                  className="w-16 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Idx</span>
                <input
                  type="number"
                  value={indexInput}
                  onChange={(e) => setIndexInput(e.target.value)}
                  aria-label="Array index"
                  className="w-14 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={handleInsert}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Insert</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Update</span>
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        {/* 3D Scene */}
        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 3.2, 10.5]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Array is empty. Enter values or click Insert to create 3D blocks."
          >
            <ArrayScene3D state={curr.state} />
          </VisualizerCanvas>
        </div>

        {/* Playback Controls */}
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

      {/* Right Code & AI Inspector */}
      <InspectorPanel
        moduleName="Arrays"
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          length: curr.state.items.length,
          activeIndex: curr.state.activeIndex ?? 'none',
          foundIndex: curr.state.foundIndex ?? 'none',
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
