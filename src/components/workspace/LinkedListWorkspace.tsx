import React, { useState } from 'react';
import { Plus, Trash2, Search, RotateCcw } from 'lucide-react';
import {
  buildLLDeleteSteps,
  buildLLInsertAtSteps,
  buildLLInsertHeadSteps,
  buildLLInsertTailSteps,
  buildLLSearchSteps,
  createLinkedList,
} from '../../dsa/linkedListEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type {
  AlgorithmStep,
  CodeLanguage,
  LinkedListMode,
  LinkedListNodeData,
  LinkedListStepState,
} from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { LinkedListScene3D } from '../three/LinkedListScene3D';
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

function makeIdleStep(
  nodes: LinkedListNodeData[],
  mode: LinkedListMode = 'singly',
): AlgorithmStep<LinkedListStepState> {
  const modeLabel = mode === 'doubly' ? 'Doubly' : mode === 'circular' ? 'Circular' : 'Singly';
  return {
    id: 0,
    description:
      nodes.length > 0
        ? `${modeLabel} Linked List ready (${nodes.length} nodes). HEAD=${nodes[0].value}, TAIL=${nodes[nodes.length - 1].value}.`
        : `${modeLabel} Linked List is empty. Insert a node to begin.`,
    state: {
      mode,
      nodes,
      headId: nodes[0]?.id ?? null,
      tailId: nodes[nodes.length - 1]?.id ?? null,
      activeNodeId: null,
      prevNodeId: null,
      foundNodeId: null,
      newNodeId: null,
      deletingNodeId: null,
      visitedIds: [],
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary:
      nodes.length > 0
        ? mode === 'doubly'
          ? `null <- ${nodes.map((n) => n.value).join(' <-> ')} -> null`
          : mode === 'circular'
            ? `${nodes.map((n) => n.value).join(' -> ')} -> HEAD`
            : `${nodes.map((n) => n.value).join(' -> ')} -> null`
        : 'HEAD -> null',
    tone: 'idle',
  };
}

export const LinkedListWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [listMode, setListMode] = useState<LinkedListMode>('singly');
  const initialNodes = React.useMemo(() => createLinkedList([15, 32, 48, 64], 'singly'), []);
  const [valueInput, setValueInput] = useState('24');
  const [posInput, setPosInput] = useState('2');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<
    | 'll-insert-head'
    | 'll-insert-tail'
    | 'll-insert-pos'
    | 'll-delete'
    | 'll-search'
    | 'll-doubly-insert'
    | 'll-circular-insert'
  >('ll-insert-head');

  const playback = useStepPlayback<LinkedListStepState>(
    [makeIdleStep(initialNodes, 'singly')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestNodes = playback.steps[playback.steps.length - 1]?.state.nodes ?? [];

  function handleModeSwitch(mode: LinkedListMode) {
    setListMode(mode);
    setErrorMsg(null);
    setOpKey(mode === 'doubly' ? 'll-doubly-insert' : mode === 'circular' ? 'll-circular-insert' : 'll-insert-head');
    playback.loadSteps([makeIdleStep(createLinkedList([15, 32, 48, 64], mode), mode)], false);
  }

  function parseVal(): number | null {
    const v = Number(valueInput.trim());
    if (!Number.isInteger(v) || v < -999 || v > 999) {
      setErrorMsg('Value must be an integer between -999 and 999.');
      return null;
    }
    return v;
  }

  function handleInsertHead() {
    if (latestNodes.length >= 9) {
      setErrorMsg('Maximum 9 nodes allowed for clear 3D pointer visibility.');
      return;
    }
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey(listMode === 'doubly' ? 'll-doubly-insert' : listMode === 'circular' ? 'll-circular-insert' : 'll-insert-head');
    playback.loadSteps(buildLLInsertHeadSteps(latestNodes, val, listMode));
    onInspect?.('Insert Head', `Inserted ${val} at head (${listMode})`);
    recordVisualizationOp('linked-list', `${listMode} Linked List Insert Head (${val})`);
  }

  function handleInsertTail() {
    if (latestNodes.length >= 9) {
      setErrorMsg('Maximum 9 nodes allowed for clear 3D pointer visibility.');
      return;
    }
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey(listMode === 'doubly' ? 'll-doubly-insert' : listMode === 'circular' ? 'll-circular-insert' : 'll-insert-tail');
    playback.loadSteps(buildLLInsertTailSteps(latestNodes, val, listMode));
    onInspect?.('Insert Tail', `Inserted ${val} at tail (${listMode})`);
    recordVisualizationOp('linked-list', `${listMode} Linked List Insert Tail (${val})`);
  }

  function handleInsertPos() {
    if (latestNodes.length >= 9) {
      setErrorMsg('Maximum 9 nodes allowed for clear 3D pointer visibility.');
      return;
    }
    const val = parseVal();
    if (val === null) return;
    const pos = Number(posInput.trim());
    if (!Number.isInteger(pos) || pos < 0 || pos > latestNodes.length) {
      setErrorMsg(`Position must be between 0 and ${latestNodes.length}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('ll-insert-pos');
    playback.loadSteps(buildLLInsertAtSteps(latestNodes, pos, val, listMode));
    onInspect?.('Insert Position', `Inserted ${val} at position ${pos} (${listMode})`);
    recordVisualizationOp('linked-list', `${listMode} Linked List Insert ${val} at pos ${pos}`);
  }

  function handleDelete() {
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey('ll-delete');
    playback.loadSteps(buildLLDeleteSteps(latestNodes, val, listMode));
    onInspect?.('Delete Node', `Deleted node with value ${val} (${listMode})`);
    recordVisualizationOp('linked-list', `${listMode} Linked List Delete (${val})`);
  }

  function handleSearch() {
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey('ll-search');
    playback.loadSteps(buildLLSearchSteps(latestNodes, val, listMode));
    onInspect?.('Search Node', `Searched linked list for ${val} (${listMode})`);
    recordVisualizationOp('linked-list', `${listMode} Linked List Search (${val})`);
  }

  function handleResetList() {
    setErrorMsg(null);
    playback.loadSteps([makeIdleStep(createLinkedList([15, 32, 48, 64], listMode), listMode)], false);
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
                {(['singly', 'doubly', 'circular'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeSwitch(m)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      listMode === m
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-cyan-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Val</span>
                <input
                  type="number"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  aria-label="Node value"
                  className="w-16 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Pos</span>
                <input
                  type="number"
                  value={posInput}
                  onChange={(e) => setPosInput(e.target.value)}
                  aria-label="Insert position"
                  className="w-14 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={handleInsertHead}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Head</span>
              </button>
              <button
                type="button"
                onClick={handleInsertTail}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tail</span>
              </button>
              <button
                type="button"
                onClick={handleInsertPos}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>At Pos</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Val</span>
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetList}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Default</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 3.2, 11.8]}
            caption={curr.description}
            isEmpty={curr.state.nodes.length === 0}
            emptyMessage="Linked list is empty (HEAD -> null). Insert a node at Head or Tail."
          >
            <LinkedListScene3D state={curr.state} />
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
        moduleName={`${listMode === 'doubly' ? 'Doubly' : listMode === 'circular' ? 'Circular' : 'Singly'} Linked List`}
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          mode: listMode,
          nodes: curr.state.nodes.length,
          activeNode: curr.state.activeNodeId ?? 'null',
          visitedCount: curr.state.visitedIds.length,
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
