import React, { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Eye, RotateCcw } from 'lucide-react';
import {
  buildStackPeekSteps,
  buildStackPopSteps,
  buildStackPushSteps,
  createStackItems,
} from '../../dsa/stackEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, CodeLanguage, StackStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { StackScene3D } from '../three/StackScene3D';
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

function makeIdleStep(items: { id: string; value: number }[]): AlgorithmStep<StackStepState> {
  return {
    id: 0,
    description:
      items.length > 0
        ? `Stack ready (size ${items.length}/8). TOP = ${items[items.length - 1].value}.`
        : 'Stack is empty (TOP = -1). Push a value to begin.',
    state: {
      items,
      topIndex: items.length - 1,
      activeIndex: null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary:
      items.length > 0
        ? `[${items.map((i) => i.value).join(', ')}] · TOP index = ${items.length - 1}`
        : 'Empty Stack (TOP = -1)',
    tone: 'idle',
  };
}

export const StackWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialItems = React.useMemo(() => createStackItems([12, 27, 45, 63]), []);
  const [valueInput, setValueInput] = useState('84');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<'stack-push' | 'stack-pop' | 'stack-peek'>('stack-push');

  const playback = useStepPlayback<StackStepState>(
    [makeIdleStep(initialItems)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestItems = playback.steps[playback.steps.length - 1]?.state.items ?? [];

  function handlePush() {
    const val = Number(valueInput.trim());
    if (!Number.isInteger(val) || val < -999 || val > 999) {
      setErrorMsg('Enter an integer between -999 and 999.');
      return;
    }
    setErrorMsg(null);
    setOpKey('stack-push');
    playback.loadSteps(buildStackPushSteps(latestItems, val, 8));
    onInspect?.('Push', `Pushed ${val} onto stack`);
    recordVisualizationOp('stack', `Stack Push ${val}`);
  }

  function handlePop() {
    setErrorMsg(null);
    setOpKey('stack-pop');
    playback.loadSteps(buildStackPopSteps(latestItems));
    onInspect?.('Pop', `Popped TOP element (size was ${latestItems.length})`);
    recordVisualizationOp('stack', `Stack Pop`);
  }

  function handlePeek() {
    setErrorMsg(null);
    setOpKey('stack-peek');
    playback.loadSteps(buildStackPeekSteps(latestItems));
    onInspect?.('Peek', `Inspected TOP element (size ${latestItems.length})`);
    recordVisualizationOp('stack', `Stack Peek`);
  }

  function handleResetStack() {
    setErrorMsg(null);
    playback.loadSteps([makeIdleStep(createStackItems([12, 27, 45, 63]))], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="stack-val" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Value
              </label>
              <input
                id="stack-val"
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="w-20 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handlePush}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>Push</span>
              </button>
              <button
                type="button"
                onClick={handlePop}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Pop</span>
              </button>
              <button
                type="button"
                onClick={handlePeek}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Peek</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Capacity: {curr.state.items.length} / 8 · TOP = {curr.state.topIndex}
              </span>
              <button
                type="button"
                onClick={handleResetStack}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[3.2, 2.8, 9.2]}
            cameraTarget={[0, 0.8, 0]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Stack is empty (TOP = -1). Click Push to add a block."
          >
            <StackScene3D state={curr.state} />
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
        moduleName="Stack (LIFO)"
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          size: curr.state.items.length,
          topIndex: curr.state.topIndex,
          topValue: curr.state.items[curr.state.topIndex]?.value ?? 'empty',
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
