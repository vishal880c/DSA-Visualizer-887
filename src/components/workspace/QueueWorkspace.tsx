import React, { useState } from 'react';
import { Plus, Minus, RotateCcw } from 'lucide-react';
import {
  buildCircularDequeueSteps,
  buildCircularEnqueueSteps,
  buildQueueDequeueSteps,
  buildQueueEnqueueSteps,
  createCircularQueueSnapshot,
  createQueueItems,
  type CircularQueueSnapshot,
} from '../../dsa/queueEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, CodeLanguage, QueueMode, QueueStepState } from '../../dsa/types';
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
      mode: 'linear',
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

function makeCircularIdleStep(snap: CircularQueueSnapshot): AlgorithmStep<QueueStepState> {
  const items = snap.slots.filter((x): x is { id: string; value: number } => Boolean(x));
  return {
    id: 0,
    description: `Circular Queue ring ready (cap=${snap.capacity}). FRONT=${snap.frontIndex}, REAR=${snap.rearIndex}.`,
    state: {
      mode: 'circular',
      capacity: snap.capacity,
      slots: snap.slots,
      items,
      frontIndex: snap.frontIndex,
      rearIndex: snap.rearIndex,
      activeIndex: null,
      enteringId: null,
      leavingItem: null,
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary: `Ring cap=${snap.capacity} · FRONT=${snap.frontIndex}, REAR=${snap.rearIndex}`,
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
  const [queueMode, setQueueMode] = useState<QueueMode>('linear');
  const [valueInput, setValueInput] = useState('70');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<
    'queue-enqueue' | 'queue-dequeue' | 'queue-circular-enqueue' | 'queue-circular-dequeue'
  >('queue-enqueue');

  const playback = useStepPlayback<QueueStepState>(
    [makeIdleStep(initialItems)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestState = playback.steps[playback.steps.length - 1]?.state;
  const latestItems = latestState?.items ?? [];

  function handleModeSwitch(mode: QueueMode) {
    setQueueMode(mode);
    setErrorMsg(null);
    if (mode === 'circular') {
      setOpKey('queue-circular-enqueue');
      playback.loadSteps([makeCircularIdleStep(createCircularQueueSnapshot([10, 25, 40, 55], 8))], false);
    } else {
      setOpKey('queue-enqueue');
      playback.loadSteps([makeIdleStep(createQueueItems([10, 25, 40, 55]))], false);
    }
  }

  function handleEnqueue() {
    const val = Number(valueInput.trim());
    if (!Number.isInteger(val) || val < -999 || val > 999) {
      setErrorMsg('Enter an integer between -999 and 999.');
      return;
    }
    setErrorMsg(null);
    if (queueMode === 'circular') {
      setOpKey('queue-circular-enqueue');
      const snap: CircularQueueSnapshot = {
        slots: latestState?.slots ?? Array.from({ length: 8 }, () => null),
        frontIndex: latestState?.frontIndex ?? -1,
        rearIndex: latestState?.rearIndex ?? -1,
        capacity: latestState?.capacity ?? 8,
      };
      playback.loadSteps(buildCircularEnqueueSteps(snap, val));
      onInspect?.('Circular Enqueue', `Enqueued ${val} in Circular Queue`);
      recordVisualizationOp('queue', `Circular Queue Enqueue ${val}`);
      return;
    }
    setOpKey('queue-enqueue');
    playback.loadSteps(buildQueueEnqueueSteps(latestItems, val, 10));
    onInspect?.('Enqueue', `Enqueued ${val} at REAR`);
    recordVisualizationOp('queue', `Queue Enqueue ${val}`);
  }

  function handleDequeue() {
    setErrorMsg(null);
    if (queueMode === 'circular') {
      setOpKey('queue-circular-dequeue');
      const snap: CircularQueueSnapshot = {
        slots: latestState?.slots ?? Array.from({ length: 8 }, () => null),
        frontIndex: latestState?.frontIndex ?? -1,
        rearIndex: latestState?.rearIndex ?? -1,
        capacity: latestState?.capacity ?? 8,
      };
      playback.loadSteps(buildCircularDequeueSteps(snap));
      onInspect?.('Circular Dequeue', `Dequeued FRONT in Circular Queue`);
      recordVisualizationOp('queue', `Circular Queue Dequeue`);
      return;
    }
    setOpKey('queue-dequeue');
    playback.loadSteps(buildQueueDequeueSteps(latestItems));
    onInspect?.('Dequeue', `Dequeued FRONT element (length was ${latestItems.length})`);
    recordVisualizationOp('queue', `Queue Dequeue`);
  }

  function handleResetQueue() {
    setErrorMsg(null);
    if (queueMode === 'circular') {
      playback.loadSteps([makeCircularIdleStep(createCircularQueueSnapshot([10, 25, 40, 55], 8))], false);
    } else {
      playback.loadSteps([makeIdleStep(createQueueItems([10, 25, 40, 55]))], false);
    }
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900">
                {(['linear', 'circular'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeSwitch(m)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      queueMode === m
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-cyan-400'
                    }`}
                  >
                    {m === 'linear' ? 'Linear Queue' : 'Circular Queue'}
                  </button>
                ))}
              </div>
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
            cameraPosition={queueMode === 'circular' ? [0, 5.2, 10.5] : [0, 3.2, 10.2]}
            caption={curr.description}
            isEmpty={queueMode === 'linear' && curr.state.items.length === 0}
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
        moduleName={queueMode === 'circular' ? 'Circular Queue (Ring)' : 'Queue (FIFO)'}
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          mode: queueMode,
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
