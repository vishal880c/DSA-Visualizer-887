import React, { useState } from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';
import {
  buildQueueDequeueSteps,
  buildQueueEnqueueSteps,
  createQueueItems,
} from '../../dsa/queueEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, CodeLanguage, QueueStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { QueueScene3D } from '../three/QueueScene3D';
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

function makeIdleStep(items: { id: string; value: number }[]): AlgorithmStep<QueueStepState> {
  return {
    id: 0,
    description:
      items.length > 0
        ? `Queue ready (length ${items.length}/10). FRONT=${items[0].value}, REAR=${items[items.length - 1].value}.`
        : 'Queue is empty. Enqueue an element to start.',
    state: {
      items,
      frontIndex: items.length > 0 ? 0 : -1,
      rearIndex: items.length - 1,
      activeIndex: null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary:
      items.length > 0
        ? `[${items.map((i) => i.value).join(', ')}] · FRONT=0, REAR=${items.length - 1}`
        : 'Empty Queue (FRONT=-1, REAR=-1)',
    tone: 'idle',
  };
}

export const QueueWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialItems = React.useMemo(() => createQueueItems([10, 25, 40, 55]), []);
  const [valueInput, setValueInput] = useState('70');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<'queue-enqueue' | 'queue-dequeue'>('queue-enqueue');

  const playback = useStepPlayback<QueueStepState>(
    [makeIdleStep(initialItems)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestItems = playback.steps[playback.steps.length - 1]?.state.items ?? [];

  function handleEnqueue() {
    const val = Number(valueInput.trim());
    if (!Number.isInteger(val) || val < -999 || val > 999) {
      setErrorMsg('Enter an integer between -999 and 999.');
      return;
    }
    setErrorMsg(null);
    setOpKey('queue-enqueue');
    playback.loadSteps(buildQueueEnqueueSteps(latestItems, val, 10));
    onInspect?.('Enqueue', `Enqueued ${val} at REAR`);
    recordVisualizationOp('queue', `Queue Enqueue ${val}`);
  }

  function handleDequeue() {
    setErrorMsg(null);
    setOpKey('queue-dequeue');
    playback.loadSteps(buildQueueDequeueSteps(latestItems));
    onInspect?.('Dequeue', `Dequeued FRONT element (length was ${latestItems.length})`);
    recordVisualizationOp('queue', `Queue Dequeue`);
  }

  function handleResetQueue() {
    setErrorMsg(null);
    playback.loadSteps([makeIdleStep(createQueueItems([10, 25, 40, 55]))], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="queue-val" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Value
              </label>
              <input
                id="queue-val"
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="w-20 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleEnqueue}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enqueue</span>
              </button>
              <button
                type="button"
                onClick={handleDequeue}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>Dequeue</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                FRONT = {curr.state.frontIndex} · REAR = {curr.state.rearIndex}
              </span>
              <button
                type="button"
                onClick={handleResetQueue}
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
            cameraPosition={[0, 3.2, 10.2]}
            caption={curr.description}
            isEmpty={curr.state.items.length === 0}
            emptyMessage="Queue is empty. Click Enqueue to insert at REAR."
          >
            <QueueScene3D state={curr.state} />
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
        moduleName="Queue (FIFO)"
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
          frontIndex: curr.state.frontIndex,
          rearIndex: curr.state.rearIndex,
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
