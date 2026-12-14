import React, { useState } from 'react';
import { Plus, Search, Trash2, GitFork, RotateCcw } from 'lucide-react';
import {
  buildTreeDeleteSteps,
  buildTreeInsertSteps,
  buildTreeSearchSteps,
  buildTreeTraversalSteps,
  createInitialTree,
} from '../../dsa/treeEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type {
  AlgorithmStep,
  CodeLanguage,
  TreeMode,
  TreeNodeRecord,
  TreeStepState,
} from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { TreeScene3D } from '../three/TreeScene3D';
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
  nodes: Record<string, TreeNodeRecord>,
  rootId: string | null,
  mode: TreeMode,
): AlgorithmStep<TreeStepState> {
  const count = Object.keys(nodes).length;
  const modeName = mode === 'avl' ? 'AVL Self-Balancing Tree' : mode === 'bst' ? 'Binary Search Tree' : 'Binary Tree';
  return {
    id: 0,
    description:
      count > 0
        ? `${modeName} ready (${count} nodes). Insert, Search, Delete, or run a Traversal.`
        : 'Tree is empty. Insert a root node to start.',
    state: {
      mode,
      nodes,
      rootId,
      activeNodeId: null,
      visitedIds: [],
      foundNodeId: null,
      insertedNodeId: null,
      deletingNodeId: null,
      traversalOrder: [],
    },
    activeLineJava: 1,
    activeLinePython: 1,
    stateSummary:
      rootId && nodes[rootId]
        ? `${mode === 'avl' ? 'AVL' : mode === 'bst' ? 'BST' : 'Binary Tree'} · ${count} nodes · root=${nodes[rootId].value}`
        : 'Empty tree',
    tone: 'idle',
  };
}

export const TreeWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const defaultValues = [50, 30, 70, 20, 40, 60, 80];
  const initialTree = React.useMemo(() => createInitialTree(defaultValues, 'bst'), []);
  const [treeMode, setTreeMode] = useState<TreeMode>('bst');
  const [valueInput, setValueInput] = useState('45');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [opKey, setOpKey] = useState<
    'tree-insert' | 'tree-avl-insert' | 'tree-search' | 'tree-delete' | 'tree-inorder' | 'tree-preorder' | 'tree-postorder'
  >('tree-insert');

  const playback = useStepPlayback<TreeStepState>(
    [makeIdleStep(initialTree.nodes, initialTree.rootId, 'bst')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestState = playback.steps[playback.steps.length - 1]?.state;
  const latestNodes = latestState?.nodes ?? {};
  const latestRootId = latestState?.rootId ?? null;

  function switchMode(nextMode: TreeMode) {
    setTreeMode(nextMode);
    setErrorMsg(null);
    setOpKey(nextMode === 'avl' ? 'tree-avl-insert' : 'tree-insert');
    const fresh = createInitialTree(defaultValues, nextMode);
    playback.loadSteps([makeIdleStep(fresh.nodes, fresh.rootId, nextMode)], false);
  }

  function parseVal(): number | null {
    const v = Number(valueInput.trim());
    if (!Number.isInteger(v) || v < -999 || v > 999) {
      setErrorMsg('Enter an integer between -999 and 999.');
      return null;
    }
    return v;
  }

  function handleInsert() {
    if (Object.keys(latestNodes).length >= 15) {
      setErrorMsg('Maximum 15 tree nodes allowed for clear 3D readability.');
      return;
    }
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey(treeMode === 'avl' ? 'tree-avl-insert' : 'tree-insert');
    playback.loadSteps(buildTreeInsertSteps(latestNodes, latestRootId, val, treeMode));
    onInspect?.('Insert Node', `Inserted ${val} into ${treeMode.toUpperCase()}`);
    recordVisualizationOp('trees', `${treeMode.toUpperCase()} Insert ${val}`);
  }

  function handleSearch() {
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey('tree-search');
    playback.loadSteps(buildTreeSearchSteps(latestNodes, latestRootId, val, treeMode));
    onInspect?.('Search Node', `Searched ${treeMode.toUpperCase()} for ${val}`);
    recordVisualizationOp('trees', `${treeMode.toUpperCase()} Search ${val}`);
  }

  function handleDelete() {
    const val = parseVal();
    if (val === null) return;
    setErrorMsg(null);
    setOpKey('tree-delete');
    playback.loadSteps(buildTreeDeleteSteps(latestNodes, latestRootId, val, treeMode));
    onInspect?.('Delete Node', `Deleted ${val} from ${treeMode.toUpperCase()}`);
    recordVisualizationOp('trees', `${treeMode.toUpperCase()} Delete ${val}`);
  }

  function handleTraversal(order: 'inorder' | 'preorder' | 'postorder') {
    setErrorMsg(null);
    setOpKey(`tree-${order}` as 'tree-inorder' | 'tree-preorder' | 'tree-postorder');
    playback.loadSteps(buildTreeTraversalSteps(latestNodes, latestRootId, order, treeMode));
    onInspect?.('Traversal', `Ran ${order} traversal on ${treeMode.toUpperCase()}`);
    recordVisualizationOp('trees', `Ran ${order} traversal`);
  }

  function handleResetTree() {
    setErrorMsg(null);
    const fresh = createInitialTree(defaultValues, treeMode);
    playback.loadSteps([makeIdleStep(fresh.nodes, fresh.rootId, treeMode)], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Mode toggle */}
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => switchMode('bst')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  treeMode === 'bst'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Binary Search Tree
              </button>
              <button
                type="button"
                onClick={() => switchMode('avl')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  treeMode === 'avl'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                AVL Tree
              </button>
              <button
                type="button"
                onClick={() => switchMode('binary')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  treeMode === 'binary'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Binary Tree
              </button>
            </div>

            {/* Node operations */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                aria-label="Tree node value"
                className="w-16 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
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
                onClick={handleSearch}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Traversals row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <GitFork className="w-3.5 h-3.5 text-cyan-500" />
                Traversals:
              </span>
              <button
                type="button"
                onClick={() => handleTraversal('inorder')}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Inorder
              </button>
              <button
                type="button"
                onClick={() => handleTraversal('preorder')}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Preorder
              </button>
              <button
                type="button"
                onClick={() => handleTraversal('postorder')}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Postorder
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetTree}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Default Tree</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.5, 11.2]}
            cameraTarget={[0, 0.2, 0]}
            caption={curr.description}
            isEmpty={Object.keys(curr.state.nodes).length === 0}
            emptyMessage="Tree is empty. Insert a value to create the root node."
          >
            <TreeScene3D state={curr.state} />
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
        moduleName={treeMode === 'avl' ? 'AVL Self-Balancing Tree' : treeMode === 'bst' ? 'Binary Search Tree' : 'Binary Tree'}
        operationName={curr.state.rotationLabel ? `${snippet.title} (${curr.state.rotationLabel})` : snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables ?? {
          nodes: Object.keys(curr.state.nodes).length,
          visited: curr.state.visitedIds.length,
          traversalCount: curr.state.traversalOrder.length,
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
